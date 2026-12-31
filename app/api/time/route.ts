import { midnight } from "../../server";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(
    { remaining: Math.max(0, midnight - Date.now()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
