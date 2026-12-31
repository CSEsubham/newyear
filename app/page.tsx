import { headers } from "next/headers";
import Gift from "./gift";
import { midnight } from "./server";
import { homepageMetadata } from "./metadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return homepageMetadata((await headers()).get("host"));
}
export default function Page() {
  return <Gift remaining={Math.max(0, midnight - Date.now())} />;
}
