import type { Metadata } from "next";
import { tellAction, when } from "@/product/words";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "History" };
export default async function Page() {
  const ws = await pageWorkspace();
  return <><h1>History</h1><p>The last 200 steps in this office. The full record, with every value before and after, is in the export.</p><ul className="log">{history(ws.id, { count: 200 }).map((h) => <li key={h.id}><time dateTime={h.at}>{when(h.at)}</time><span>{tellAction(h.action)}{h.subject && h.subject !== "wording" && `. ${h.subject}`}</span><span>{h.user_name}</span></li>)}</ul></>;
}
