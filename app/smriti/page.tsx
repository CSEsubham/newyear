import Editor from "../editor";
import Gift from "../gift";
import { midnight } from "../server";
export const dynamic = "force-dynamic";
export default function Page() {
  const remaining = midnight - Date.now();
  return remaining > 0 ? <Gift remaining={remaining} /> : <Editor reverse />;
}
