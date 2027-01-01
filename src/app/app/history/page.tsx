import type { Metadata } from "next";
import { timeOf } from "@/product/clock";
import { onDay, tellAction } from "@/product/words";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "History" };
export default async function Page() {
  const ws = await pageWorkspace();
  return <><h1>History</h1><p>The last 200 steps in this office. The full record, with every value before and after, is in the export.</p><ul className="log">{history(ws.id, { count: 200 }).map((h) => <li key={h.id}><time dateTime={h.at}>{onDay(dayOf(ws, h.at))}, {timeOf(ws, h.at)}</time><span>{tellAction(h.action)}{h.subject && h.subject !== "wording" && `. ${h.subject}`}</span><span>{h.user_name}</span></li>)}</ul></>;
}
