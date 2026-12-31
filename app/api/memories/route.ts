import sharp from "sharp";
import { authorized, photoSession } from "../../access";
import { database } from "../../server";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
function error(status: number) {
  return new Response(null, { status, headers });
}
function editor(req: Request) {
  const role = req.headers.get("x-editor");
  if (role !== "smriti" && authorized(req)) return "subham";
  if (role !== "subham" && (authorized(req, true) || photoSession(req)))
    return "smriti";
  return null;
}
function validId(id: string) {
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
}
async function query(action: string, payload: Record<string, string> = {}) {
  const { data, error } = await database().rpc("newyear_photos", {
    access_token: process.env.GIFT_DB_TOKEN,
    action,
    payload,
  });
  if (error) throw error;
  return data;
}
export async function GET(req: Request) {
  if (!editor(req)) return error(401);
  const params = new URL(req.url).searchParams;
  const id = params.get("id");
  try {
    if (!id) return Response.json(await query("list"), { headers });
    if (!validId(id)) return error(400);
    const bytes = await query(params.has("thumb") ? "thumb" : "photo", { id });
    if (!bytes) return error(404);
    return new Response(new Uint8Array(Buffer.from(bytes, "base64")), {
      headers: { ...headers, "Content-Type": "image/jpeg" },
    });
  } catch {
    return error(503);
  }
}
export async function POST(req: Request) {
  const author = editor(req);
  if (!author) return error(401);
  if (req.headers.get("x-editor") !== author) return error(403);
  if (Number(req.headers.get("content-length")) > 4100000) return error(413);
  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  const day = form?.get("day");
  const rawCaption = form?.get("caption") ?? "";
  const caption =
    typeof rawCaption === "string"
      ? rawCaption.replace(/\r\n?/g, "\n")
      : rawCaption;
  if (
    !(file instanceof File) ||
    file.type !== "image/jpeg" ||
    !file.size ||
    file.size > 4000000 ||
    typeof caption !== "string" ||
    caption.length > 240 ||
    typeof day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    Number.isNaN(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return error(400);
  let photo, thumb;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 16000000,
    }).rotate();
    if ((await image.metadata()).format !== "jpeg") return error(400);
    photo = await image
      .clone()
      .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 86 })
      .toBuffer();
    thumb = await image
      .clone()
      .resize(320, 320)
      .jpeg({ quality: 78 })
      .toBuffer();
  } catch {
    return error(400);
  }
  try {
    const result = await query("add", {
      day,
      author,
      caption: caption.trim(),
      photo: photo.toString("base64"),
      thumb: thumb.toString("base64"),
    });
    return Response.json(result, { status: 201, headers });
  } catch {
    return error(503);
  }
}
export async function DELETE(req: Request) {
  const author = editor(req);
  if (!author) return error(401);
  if (req.headers.get("x-editor") !== author) return error(403);
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!validId(id)) return error(400);
  try {
    return error((await query("remove", { id, author })) ? 204 : 404);
  } catch {
    return error(503);
  }
}
