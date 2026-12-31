import { database, midnight } from "../../server";
export async function POST(request: Request) {
  if (Date.now() < midnight) return new Response(null, { status: 423 });
  if (
    request.headers.get("content-type") !== "image/jpeg" ||
    Number(request.headers.get("content-length")) > 3000000
  )
    return new Response(null, { status: 400 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > 3000000 || bytes[0] !== 255 || bytes[1] !== 216)
    return new Response(null, { status: 400 });
  try {
    const { error } = await database()
      .storage.from("newyear-strips")
      .upload(crypto.randomUUID() + ".jpg", bytes, {
        contentType: "image/jpeg",
      });
    if (!error) return new Response(null, { status: 201 });
  } catch {}
  return new Response(null, { status: 503 });
}
