import type { Metadata } from "next";
import Link from "next/link";
import { Decide, DraftLetter, MonthPick, Print } from "@/client/tools";
import { sayMonths } from "@/engine/forecast";
import { sayCell, sayDate, sayMonth, tableName } from "@/engine/types";
import { type Event, eventName, entries, type Entry, gap, letterMonth, sayNext } from "@/product/board";
import { bulletins, nextMonth, officialIndex } from "@/product/bulletins";
import type { Handled, Matter } from "@/product/rows";
import { place, Source } from "@/product/ui";
import { n } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "This month" };
const order: Event[] = ["back", "stopped", "fileBack", "reached", "opened", "file"];

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), { month } = await searchParams, all = bulletins(ws.data), ok = all.filter((b) => b.confirmed_at), b = ok.find((x) => x.month === month) ?? ok[0];
  const cases = ws.data.list<Matter>("matter", { where: { closed: 0 }, order: "client", limit: 5000 }), draft = all.find((x) => !x.confirmed_at);
  if (!b) return (
    <><h1>Two things to put in</h1>
      <ol className="start">
        <li data-done={cases.length > 0 || undefined}><h2>Your waiting cases</h2><p>{cases.length ? `${n(cases.length, "case")} here.` : "Category, country and priority date for each client."}</p><p className="acts"><Link className="button" href="/app/import">Add a list</Link><Link className="button plain" href="/app/cases/new">Add one case</Link></p></li>
        <li><h2>This month&apos;s bulletin</h2>{draft ? <><p>{sayMonth(draft.month)} is waiting for you to check it.</p><p><Link className="button" href={`/app/bulletins/${draft.id}`}>Check {sayMonth(draft.month)}</Link></p></> : <><p>Copy it from <a href={officialIndex}>the State Department&apos;s page</a> and paste it here. If you paste last month&apos;s first, you also see what changed.</p><p><Link className="button" href="/app/bulletins/new">Add a bulletin</Link></p></>}</li>
      </ol></>
  );
  const lines = entries(cases, b, ok, ws.data.list<Handled>("handled", { limit: 1e6 }));
  const open = lines.filter((l) => l.due && !l.decision), handled = lines.filter((l) => l.decision), asks = lines.filter((l) => l.ask && !l.due && !l.decision), quiet = lines.filter((l) => !l.due && !l.ask && !l.decision);
  const missed = gap(ok, b.month), row = (l: Entry) => {
    const h = l.decision, event = l.due?.event ?? l.event, t = event === "file" || event === "fileBack" ? "filing" : "final";
    return (
      <li key={l.matter.id} className="caseline">
        <div className="who"><h3><Link href={`/app/cases/${l.matter.id}`}>{l.matter.client}</Link></h3><p>{l.matter.ref && <>{l.matter.ref}<br /></>}{place(l.matter)}</p></div>
        <p className="dates"><span>{sayDate(l.matter.priority)}</span><small>{tableName[t]}: {sayCell(t === "filing" ? l.dates.cell : l.final.cell)}</small></p>
        <div className="next"><p>{h ? <><b>{h.what}</b> <small>{h.by_name}{h.month !== b.month && `, in ${sayMonth(h.month)}`}</small></> : sayNext(l)}{l.matter.child ? <strong className="child"> A child on this case is near 21. A lawyer checks the age today.</strong> : null}</p>
          {l.due?.late && !h && <p><small>Here since the {sayMonth(l.due.since)} bulletin. Nobody has written down a decision.{letterMonth(l, ok) !== b.month && " The letter is about that bulletin."}</small></p>}
          <div className="acts">{l.letter && !h && <DraftLetter matter={l.matter.id} month={letterMonth(l, ok)} language={l.matter.language} />}<Decide matter={l.matter.id} month={h?.month ?? b.month} what={h?.what} name={l.matter.client} /></div></div>
      </li>);
  };
  return (
    <>
      <div className="month-head"><h1>{open.length ? `${n(open.length, "case")} ${open.length === 1 ? "needs" : "need"} someone` : "Nothing is waiting for you"}</h1>
        <div className="acts"><MonthPick now={b.month} months={ok.map((x) => ({ month: x.month, name: sayMonth(x.month) }))} /><a className="button plain" href={`/api/report?month=${b.month}`} download>Download list</a><Print /></div></div>
      <p>Compared with the <Source b={b} />, confirmed by {b.confirmed_by}. <Link href={`/app/bulletins/${b.id}`}>See both tables</Link></p>
      {draft && draft.month > b.month ? <p className="nudge">The {sayMonth(draft.month)} bulletin is waiting for a person to check it. <Link className="button" href={`/app/bulletins/${draft.id}`}>Check {sayMonth(draft.month)}</Link></p>
        : b === ok[0] && <p className="nudge quiet-nudge">Is the {sayMonth(nextMonth(b.month))} bulletin out? <Link href="/app/bulletins/new">Add it</Link></p>}
      {missed && <p className="nudge quiet-nudge">There is no bulletin here between {sayMonth(missed)} and {sayMonth(b.month)}, so changes are counted from {sayMonth(missed)}. <Link href="/app/bulletins/new">Add a month</Link></p>}
      {b.uscis === null && lines.some((l) => l.ask === "table") && <p className="nudge">Nobody has recorded which table USCIS named for {sayMonth(b.month)}. {n(lines.filter((l) => l.ask === "table").length, "case")} inside the US {lines.filter((l) => l.ask === "table").length === 1 ? "depends" : "depend"} on it. <Link className="button" href={`/app/bulletins/${b.id}#uscis`}>Record it</Link></p>}
      {order.map((e) => { const here = open.filter((l) => l.due!.event === e); return here.length > 0 && <section key={e} className={`event ${e}`} aria-labelledby={`e-${e}`}><h2 id={`e-${e}`}>{eventName[e]} <span>{here.length}</span></h2><ul>{here.map(row)}</ul></section>; })}
      {asks.length > 0 && <section className="event ask" aria-labelledby="e-ask"><h2 id="e-ask">Something to look up first <span>{asks.length}</span></h2><ul>{asks.map(row)}</ul></section>}
      {handled.length > 0 && <section className="event done" aria-labelledby="e-done"><h2 id="e-done">Decided <span>{handled.length}</span></h2><ul>{handled.map(row)}</ul></section>}
      <section aria-labelledby="e-quiet"><h2 id="e-quiet">No change <span>{quiet.length}</span></h2>
        {quiet.length ? <table className="list"><thead><tr><th scope="col">Client</th><th scope="col">Line</th><th scope="col">Priority date</th><th scope="col">Final action date</th><th scope="col">Estimate only</th></tr></thead><tbody>{quiet.map((l) => <tr key={l.matter.id}><th scope="row"><Link href={`/app/cases/${l.matter.id}`}>{l.matter.client}</Link></th><td data-name="Line">{place(l.matter)}</td><td data-name="Priority date">{sayDate(l.matter.priority)}</td><td data-name="Final action date">{sayCell(l.final.cell)}</td><td data-name="Estimate only">{l.forecast?.kind === "range" ? `${sayMonths(l.forecast.low)} to ${l.forecast.high ? sayMonths(l.forecast.high) : "more than 11 years"}` : l.forecast?.kind === "far" ? "Too far to say" : l.forecast ? "Too early to say" : "Date reached"}</td></tr>)}</tbody></table> : <p>{cases.length ? "Every case is in a list above." : <>You have no cases yet. <Link href="/app/import">Add a list</Link></>}</p>}</section>
    </>
  );
}
