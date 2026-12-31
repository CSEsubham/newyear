import {
  authorized,
  localOwner,
  albumInvitation,
  photoCookie,
  photoSession,
  sessionCookie,
} from "../../access";
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    Number(req.headers.get("content-length")) > 1024
  )
    return new Response(null, { status: 400 });
  const body = await req.json().catch(() => null);
  if (!body) return new Response(null, { status: 400 });
  const result = (role: string | null, cookie?: string) =>
    Response.json(
      { role },
      {
        headers: {
          "Cache-Control": "private, no-store",
          ...(cookie ? { "Set-Cookie": cookie } : {}),
        },
      },
    );
  try {
    if (authorized(req, true)) return result("smriti");
    if (typeof body.invite === "string" && body.invite) {
      if (await albumInvitation(body.invite))
        return result("smriti", photoCookie());
      return result(null);
    }
    if (authorized(req)) return result("subham");
    if (photoSession(req)) return result("smriti");
    if (localOwner(req)) return result("subham", sessionCookie(false));
    return result(null);
  } catch {
    return new Response(null, { status: 503 });
  }
}
