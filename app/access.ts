import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database } from "./server";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const derive = promisify(scrypt);
function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}
function sign(message: string) {
  const secret = process.env.GIFT_DB_TOKEN;
  if (!secret) throw Error("Missing session key");
  return createHmac("sha256", secret).update(message).digest("base64url");
}
export function invitation() {
  return sign("smriti:setup");
}
export function cookieName(her: boolean) {
  return her ? "ny_smriti" : "ny_subham";
}
function token(her: boolean, expires: string) {
  const id = her ? "smriti" : "subham:" + process.env.SUBHAM_PASSWORD;
  return expires + "." + sign("editor:" + id + ":" + expires);
}
export function validSession(value: string | undefined, her: boolean) {
  if (!value || !process.env.GIFT_DB_TOKEN) return false;
  const expires = value.split(".")[0];
  return Number(expires) > Date.now() && equal(value, token(her, expires));
}
export function authorized(req: Request, her = false) {
  const cookie = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((v) => v.startsWith(cookieName(her) + "="))
    ?.split("=")[1];
  return (
    validSession(cookie, her) ||
    (!her &&
      equal(
        process.env.SUBHAM_PASSWORD || "",
        req.headers.get("x-editor-password") || "",
      ))
  );
}
export function sessionCookie(her: boolean, logout = false) {
  const seconds = logout ? 0 : 60 * 60 * 24 * 90;
  const value = logout ? "" : token(her, String(Date.now() + seconds * 1000));
  return (
    cookieName(her) +
    "=" +
    value +
    "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
    seconds +
    (process.env.NODE_ENV === "production" ? "; Secure" : "")
  );
}
export function localOwner(req: Request) {
  const host = req.headers.get("host");
  return (
    process.env.NODE_ENV === "development" &&
    !!process.env.SUBHAM_PASSWORD &&
    !!host &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) &&
    req.headers.get("origin") === "http://" + host &&
    req.headers.get("sec-fetch-site") === "same-origin" &&
    !req.headers.has("forwarded") &&
    (!req.headers.has("x-forwarded-host") ||
      req.headers.get("x-forwarded-host") === host)
  );
}

type Login = { salt: string; hash: string };
async function credential(payload?: Login): Promise<Login | boolean | null> {
  if (process.env.NODE_ENV === "test") {
    const path = ".gift-local/login.json";
    if (payload) {
      await mkdir(".gift-local", { recursive: true });
      try {
        await writeFile(path, JSON.stringify(payload), {
          flag: "wx",
          mode: 0o600,
        });
        return true;
      } catch {
        return false;
      }
    }
    try {
      return JSON.parse(await readFile(path, "utf8"));
    } catch {
      return null;
    }
  }
  const { data, error } = await database().rpc("newyear_gift", {
    access_token: process.env.GIFT_DB_TOKEN,
    item: "smriti_login",
    payload: payload ?? null,
  });
  if (error) throw error;
  return data;
}
export async function smritiLogin(
  password: string,
  setup: boolean,
  invite: string,
) {
  const saved = await credential();
  if (!saved && !setup) return "create";
  if (!password || password.length > 128) return "wrong";
  if (setup) {
    if (saved) return "exists";
    if (!equal(invite, invitation())) return "invite";
    if (password.length < 8) return "short";
    const salt = randomBytes(16).toString("hex");
    const hash = ((await derive(password, salt, 64)) as Buffer).toString("hex");
    return (await credential({ salt, hash })) === true ? "ok" : "exists";
  }
  if (!saved || typeof saved === "boolean") return "wrong";
  const hash = ((await derive(password, saved.salt, 64)) as Buffer).toString(
    "hex",
  );
  return equal(hash, saved.hash) ? "ok" : "wrong";
}

// Before Smriti creates her editor password, the private invitation can
// grant a short session for photos only. It never authorizes editor APIs.
export async function albumInvitation(invite: string) {
  return !!invite && equal(invite, invitation()) && !(await credential());
}
export function photoCookie(clear = false) {
  const seconds = clear ? 0 : 3600;
  const expires = String(Date.now() + seconds * 1000);
  const value = clear ? "" : expires + "." + sign("album:" + expires);
  return (
    "ny_album=" +
    value +
    "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=" +
    seconds +
    (process.env.NODE_ENV === "production" ? "; Secure" : "")
  );
}
export function photoSession(req: Request) {
  const value = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((v) => v.startsWith("ny_album="))
    ?.slice(9);
  if (!value || !process.env.GIFT_DB_TOKEN) return false;
  const expires = value.split(".")[0];
  return (
    Number(expires) > Date.now() &&
    equal(value, expires + "." + sign("album:" + expires))
  );
}
