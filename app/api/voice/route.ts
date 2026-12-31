import { authorized } from "../../access";
import { midnight } from "../../server";
import { store } from "../../store";
import { validVoice } from "../../story";
export async function POST(request: Request) {
  if (Date.now() < midnight) return new Response(null, { status: 423 });
  const reverse = request.headers.get("x-gift-from") === "smriti";
  if (reverse && !authorized(request))
    return new Response(null, { status: 401 });
  const slot = reverse ? "smriti_voice" : "voice";
  if (request.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 415 });
  const size = Number(request.headers.get("content-length"));
  if (size > 2400100) return new Response(null, { status: 413 });
  const voice = await request.json().catch(() => null);
  if (!validVoice(voice)) return new Response(null, { status: 400 });
  try {
    const { local } = await store(slot, {
      url: voice,
      time: new Date().toISOString(),
    });
    return Response.json({ local }, { status: 201 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
