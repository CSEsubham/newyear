import { database, midnight } from "../../server";
import { store, initial } from "../../store";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (Date.now() < midnight)
    return new Response(null, { status: 423, headers });
  return Response.json(await readStory(), { headers });
}
async function readStory() {
  try {
    const saved = (await store("story")).value;
    if (saved) return saved;
  } catch {}
  let memories = initial.memories;
  try {
    const db = database();
    const { data } = await db
      .from("newyear_album")
      .select("id,caption,photo")
      .order("id");
    if (data?.length)
      memories = await Promise.all(
        data.map(async ({ id, caption, photo }) => ({
          id,
          caption,
          url: photo
            ? (
                await db.storage
                  .from("newyear-album")
                  .createSignedUrl(photo, 3600)
              ).data?.signedUrl || ""
            : "",
        })),
      );
  } catch {
    /* The gift also works without a database. */
  }
  return { ...initial, memories };
}
