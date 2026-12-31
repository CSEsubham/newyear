import {
  authorized,
  invitation,
  localOwner,
  photoCookie,
  sessionCookie,
  smritiLogin,
} from "../../access";
import { midnight } from "../../server";
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 2048 ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 400 });
  const input = await req.json().catch(() => null);
  if (!input || typeof input !== "object")
    return new Response(null, { status: 400 });
  const her = input.role === "smriti";
  const reply = (status: string, code = 200, cookie?: string) =>
    Response.json(
      { status, ...(status === "ok" && !her ? { invite: invitation() } : {}) },
      {
        status: code,
        headers: {
          "Cache-Control": "private, no-store",
          ...(cookie ? { "Set-Cookie": cookie } : {}),
        },
      },
    );
  if (input.logout) {
    const response = reply("logout", 200, sessionCookie(her, true));
    if (her) response.headers.append("Set-Cookie", photoCookie(true));
    return response;
  }
  if (her && Date.now() < midnight) return reply("locked", 423);
  try {
    if (her) {
      if (!authorized(req, true)) {
        const result = await smritiLogin(
          typeof input.password === "string" ? input.password : "",
          input.setup === true,
          typeof input.invite === "string" ? input.invite : "",
        );
        if (result !== "ok") return reply(result, 401);
      }
    } else if (!authorized(req) && !(input.auto && localOwner(req))) {
      return reply("wrong", 401);
    }
    return reply("ok", 200, sessionCookie(her));
  } catch {
    return reply("unavailable", 503);
  }
}
