import { authorized } from "../../access";
import { midnight } from "../../server";
import { initial, store } from "../../store";
export async function POST(req: Request) {
  if (Date.now() < midnight) return new Response(null, { status: 423 });
  const reverse = req.headers.get("x-gift-from") === "smriti";
  if (reverse && !authorized(req)) return new Response(null, { status: 401 });
  const slot = reverse ? "smriti_answers" : "answers";
  if (
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 4096
  )
    return new Response(null, { status: 400 });
  const choices = await req.json().catch(() => null);
  if (Array.isArray(choices?.wedding)) {
    const plan = choices.wedding;
    if (
      plan.length !== 3 ||
      !plan.every(
        (a: unknown) => typeof a === "string" && a.trim() && a.length <= 160,
      )
    )
      return new Response(null, { status: 400 });
    try {
      const previous = (await store(slot)).value;
      await store(slot, {
        ...(previous ?? { time: new Date().toISOString(), answers: [] }),
        wedding: plan,
        reason: undefined,
      });
      return new Response(null, { status: 201 });
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  if (typeof choices?.reason === "string") {
    const reason = choices.reason.trim();
    if (!reason || reason.length > 500)
      return new Response(null, { status: 400 });
    try {
      const previous = (await store(slot)).value;
      await store(slot, {
        ...(previous ?? { time: new Date().toISOString(), answers: [] }),
        reason,
        wedding: undefined,
      });
      return new Response(null, { status: 201 });
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  if (
    !Array.isArray(choices) ||
    choices.length !== 3 ||
    !choices.every((i) => [0, 1, 2].includes(i))
  )
    return new Response(null, { status: 400 });
  try {
    const story =
      (await store(reverse ? "smriti_story" : "story")).value ?? initial;
    const previous = (await store(slot)).value;
    await store(slot, {
      reason: previous?.reason,
      wedding: previous?.wedding,
      time: new Date().toISOString(),
      answers: story.quiz.map((q, i) => ({
        prompt: q.prompt,
        choice: q.options[choices[i]],
        match: q.correct === choices[i],
      })),
    });
    return new Response(null, { status: 201 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
