import { authorized } from "../../access";
import { midnight } from "../../server";
import { initial, smritiTemplate, store } from "../../store";
import { valid } from "../../story";
export async function POST(req: Request) {
  const her = req.headers.get("x-editor") === "smriti";
  if (her && Date.now() < midnight) return new Response(null, { status: 423 });
  if (!authorized(req, her)) return new Response(null, { status: 401 });
  if (Number(req.headers.get("content-length")) > 4000000)
    return new Response(null, { status: 413 });
  const input = await req.json().catch(() => null);
  if (!input || ("story" in Object(input) && !valid(input.story)))
    return new Response(null, { status: 400 });
  const slot = her ? "smriti_story" : "story";
  try {
    if (input.story) {
      const { local } = await store(slot, input.story);
      return Response.json({ local });
    }
    const options = { headers: { "Cache-Control": "private, no-store" } };
    if (input.openGift) {
      if (her || Date.now() < midnight)
        return new Response(null, { status: 403 });
      return Response.json(
        { gift: (await store("smriti_story")).value },
        options,
      );
    }
    const [story, replies, voice] = await Promise.all([
      store(slot),
      store(her ? "smriti_answers" : "answers"),
      store(her ? "smriti_voice" : "voice"),
    ]);
    return Response.json(
      {
        story: story.value ?? (her ? smritiTemplate : initial),
        local: story.local,
        answers: replies.value,
        voice: voice.value,
      },
      options,
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
