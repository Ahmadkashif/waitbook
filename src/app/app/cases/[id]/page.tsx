import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Decide, DraftLetter } from "@/client/tools";
import { languages } from "@/engine/cases";
import { sayFiling } from "@/engine/check";
import { kindName } from "@/engine/letters";
import { categoryName, columnName, sayCell, sayDate, sayMonth, tableName } from "@/engine/types";
import { entryFor, letterMonth, lineFor, sayNext } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { Handled, LetterRow, Matter } from "@/product/rows";
import { Estimate, EventTag, LinePic, Source } from "@/product/ui";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export async function generateMetadata({ params }: PageProps<"/app/cases/[id]">): Promise<Metadata> { const ws = await pageWorkspace(); return { title: ws.data.find<Matter>("matter", (await params).id)?.client ?? "Case" }; }
const where = { inside: "Inside the US, with USCIS", abroad: "Abroad, at a consulate", unknown: "Not decided yet" };
export default async function Page({ params }: PageProps<"/app/cases/[id]">) {
  const ws = await pageWorkspace(), m = ws.data.find<Matter>("matter", (await params).id);
  if (!m) notFound();
  const all = confirmed(ws.data), b = all[0], decisions = ws.data.list<Handled>("handled", { where: { matter_id: m.id } }), l = b && entryFor(m, b, all, decisions), letters = ws.data.list<LetterRow>("letter", { where: { matter_id: m.id }, desc: true }), now = decisions.find((d) => d.month === b?.month);
  return (
    <>
      <div className="month-head"><h1>{m.client}</h1><p className="acts"><Link className="button plain" href={`/app/cases/${m.id}/edit`}>Change case</Link></p></div>
      <dl className="facts"><div><dt>Category</dt><dd>{m.category}: {categoryName[m.category]}</dd></div><div><dt>Column</dt><dd>{columnName[m.column_code]}</dd></div><div><dt>Priority date</dt><dd>{sayDate(m.priority)}</dd></div><div><dt>Applies</dt><dd>{where[m.place]}</dd></div><div><dt>Letters in</dt><dd>{languages[m.language]}</dd></div>{m.ref && <div><dt>File</dt><dd>{m.ref}</dd></div>}</dl>
      {m.note && <p>{m.note}</p>}
      {m.closed ? <p className="nudge">This case is closed, so new bulletins leave it out. <Link href={`/app/cases/${m.id}/edit`}>Open it again</Link></p> : null}
      {m.child ? <p className="nudge">A child on this case is near 21. The age limit has its own rules, and Waitbook does not work it out. A lawyer checks it at every change.</p> : null}
      {l ? <>
        <section className="nowbox" aria-labelledby="now"><h2 id="now">{sayMonth(b.month)}: {sayFiling[l.filing].replace(/\.$/, "")}</h2>
          <LinePic priority={m.priority} final={l.final.cell} dates={l.dates.cell} />
          <p>{(l.due?.event ?? l.event) && <><EventTag event={(l.due?.event ?? l.event)!} /> </>}{sayNext(l)}</p>
          {l.due?.late && <p>Since the {sayMonth(l.due.since)} bulletin. Nobody has written down a decision.{letterMonth(l, all) !== b.month && " The letter is about that bulletin."}</p>}
          <p><small>Rule: the priority date has to be earlier than the date in the table. The same day is not enough. Source: the <Source b={b} />{b.uscis && <>. USCIS named the {tableName[b.uscis].toLowerCase()} table (<a href={b.uscis_link}>page</a>, recorded by {b.uscis_by})</>}.</small></p>
          {now && <p>Decided: <b>{now.what}</b> <small>{now.by_name}</small></p>}
          <div className="acts">{l.letter && <DraftLetter matter={m.id} month={letterMonth(l, all)} language={m.language} choose />}<Decide matter={m.id} month={b.month} what={now?.what} name={m.client} /></div></section>
        <Estimate line={l} />
        <section aria-labelledby="past"><h2 id="past">Every bulletin so far</h2><table className="list"><thead><tr><th scope="col">Month</th><th scope="col">Final action date</th><th scope="col">Date for filing</th><th scope="col">Change</th><th scope="col">Decision</th></tr></thead><tbody>{all.map((x) => { const o = lineFor(m, x, all), d = decisions.find((y) => y.month === x.month); return <tr key={x.id}><th scope="row"><Link href={`/app/bulletins/${x.id}`}>{sayMonth(x.month)}</Link></th><td data-name="Final action date">{sayCell(o.final.cell)}</td><td data-name="Date for filing">{sayCell(o.dates.cell)}</td><td data-name="Change">{o.event ? <EventTag event={o.event} /> : "No change"}</td><td data-name="Decision">{d ? `${d.what} (${d.by_name})` : "None"}</td></tr>; })}</tbody></table></section>
      </> : <p className="nudge">No bulletin is confirmed yet, so there is nothing to compare with. <Link className="button" href="/app/bulletins/new">Add a bulletin</Link></p>}
      <section aria-labelledby="let"><h2 id="let">Letters</h2>{letters.length ? <ul className="plainlist">{letters.map((x) => <li key={x.id}><Link href={`/app/letters/${x.id}`}>{sayMonth(x.month)}: {kindName[x.kind]}</Link><span>{languages[x.language]}. {x.sent_at ? `Sent ${onDay(x.sent_on!)} by ${x.sent_by}` : "Draft"}</span></li>)}</ul> : <p>No letters yet.</p>}</section>
    </>
  );
}
