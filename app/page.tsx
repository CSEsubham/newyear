import Gift from "./gift";
import { database, midnight } from "./server";

import { store, initial } from "./store";
export const dynamic = "force-dynamic";
export default async function Page() {
  const remaining = Math.max(0, midnight - Date.now());
  if (remaining) return <Gift remaining={remaining} />;
  try {
    const saved = (await store("story")).value;
    if (saved) return <Gift remaining={0} story={saved} />;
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
  return <Gift remaining={0} story={{ ...initial, memories }} />;
}
