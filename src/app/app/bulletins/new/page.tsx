import type { Metadata } from "next";
import { PasteBulletin } from "@/client/bulletin";
import { bulletins, nextMonth, officialIndex, thisMonth } from "@/product/bulletins";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a bulletin" };
export default async function Page() {
  const ws = await pageWorkspace(), last = bulletins(ws.data)[0];
  return <div className="narrowform"><h1>Add a bulletin</h1><p>Open the bulletin on <a href={officialIndex} target="_blank" rel="noreferrer">the State Department&apos;s page</a>. We read both family tables out of what you paste. You check them before any case is compared.</p><PasteBulletin month={last ? nextMonth(last.month) : thisMonth(ws)} /></div>;
}
