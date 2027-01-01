import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { LetterDesk } from "@/client/tools";
import { languages } from "@/engine/cases";
import { kindName, notChecked } from "@/engine/letters";
import { sayMonth } from "@/engine/types";
import { askOwner, canDelete } from "@/product/finished";
import { LETTER } from "@/product/kept";
import type { LetterRow, Matter, SentLetter } from "@/product/rows";
import { checkedBy } from "@/product/wording";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "Letter" };
export default async function Page({ params }: PageProps<"/app/letters/[id]">) {
  const ws = await pageWorkspace(), l = ws.data.find<LetterRow>("letter", (await params).id);
  if (!l) notFound();
  const m = ws.data.get<Matter>("matter", l.matter_id), who = checkedBy(ws.data, l.language), sent = ws.data.list<SentLetter>("sent_letter", { where: { letter_id: l.id }, desc: true });
  return (
    <div className="letterpage"><div>
      <h1>Letter to {m.client}</h1><p>{kindName[l.kind]}. {sayMonth(l.month)} bulletin. {languages[l.language]}. Drafted by {l.written_by}.</p>
      {l.sent_at && <p className="nudge quiet-nudge">Marked as sent on {onDay(l.sent_on!)} by {l.sent_by}.</p>}
      <LetterDesk key={`${l.id}${l.sent_at}`} id={l.id} subject={l.subject} body={l.body} sent={!!l.sent_at} locale={l.language} warn={who === null ? notChecked(l.language) : ""} />
      {!l.sent_at && (canDelete(ws, l) ? <Do path={`/api/letters/${l.id}`} method="DELETE" confirm={l.finished_at ? "Delete this letter and the words that were marked as sent?" : "Delete this draft?"} then="/app/letters">{l.finished_at ? "Delete letter" : "Delete draft"}</Do> : <p>{LETTER} {askOwner(ws)}</p>)}
      {sent.length > 0 && <section><h2>Marked as sent before</h2>{sent.map((s) => <details key={s.id}><summary>{onDay(s.sent_on)}, by {s.sent_by}</summary><p>{s.off_by} took the mark off on {onDay(dayOf(ws, s.created_at))}. The letter said:</p><div lang={l.language} dir="auto"><p><b>{s.subject}</b></p><p style={{ whiteSpace: "pre-wrap" }}>{s.body}</p></div></details>)}</section>}
    </div><aside>
      {who === null ? <><h2>{notChecked(l.language)}</h2><p>We wrote it, and it can be wrong. The Word file says so at the top until someone has read it.</p><p><Link href="/app/languages">Ask a speaker to check it</Link></p></> : l.language === "en" ? <><h2>Read it before you send it</h2><p>The dates and the line come from the bulletin your office confirmed. The advice is yours.</p></> : <><h2>{who} checked the {languages[l.language]} wording</h2><p>Changes you make here are not part of that check.</p></>}
      <p><Link href={`/app/cases/${m.id}`}>Open {m.client}&apos;s case</Link></p>
    </aside></div>
  );
}
