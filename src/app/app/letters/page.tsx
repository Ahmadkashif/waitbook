import type { Metadata } from "next";
import Link from "next/link";
import { languages } from "@/engine/cases";
import { kindName } from "@/engine/letters";
import { sayMonth } from "@/engine/types";
import type { LetterRow, Matter } from "@/product/rows";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Letters" };
export default async function Page() {
  const ws = await pageWorkspace(), all = ws.data.list<LetterRow>("letter", { desc: true, limit: 2000 }), who = new Map(ws.data.list<Matter>("matter", { limit: 5000 }).map((m) => [m.id, m.client]));
  const table = (rows: LetterRow[]) => <table className="list"><thead><tr><th scope="col">Client</th><th scope="col">What it says</th><th scope="col">Bulletin</th><th scope="col">Language</th><th scope="col">State</th></tr></thead><tbody>{rows.map((l) => <tr key={l.id}><th scope="row"><Link href={`/app/letters/${l.id}`}>{who.get(l.matter_id)}</Link></th><td data-name="What it says">{kindName[l.kind]}</td><td data-name="Bulletin">{sayMonth(l.month)}</td><td data-name="Language">{languages[l.language]}</td><td data-name="State">{l.sent_at ? `Sent ${onDay(l.sent_on!)} by ${l.sent_by}` : `Drafted by ${l.written_by}`}</td></tr>)}</tbody></table>;
  const drafts = all.filter((l) => !l.sent_at), sent = all.filter((l) => l.sent_at);
  return <><h1>Letters</h1><p>Waitbook drafts them. A lawyer reads, changes and sends them.</p><section aria-labelledby="dr"><h2 id="dr">Drafts</h2>{drafts.length ? table(drafts) : <p>No drafts. Start one from a case.</p>}</section><section aria-labelledby="se"><h2 id="se">Sent</h2>{sent.length ? table(sent) : <p>Nothing is marked as sent yet.</p>}</section></>;
}
