import Link from "next/link";
import { recordMonths, sayMonths } from "../engine/forecast";
import { replayed } from "../engine/scores";
import { farthest } from "../engine/record";
import { type Category, type Cell, categoryName, type Column, columnName, isDate, sayCell, sayDate, sayMonth } from "../engine/types";
import { type Event, eventName, type Line } from "./board";

export const EventTag = ({ event }: { event: Event }) => <span className={`tag ${event === "back" || event === "stopped" || event === "fileBack" ? "bad" : "good"}`}>{eventName[event]}</span>;
export const place = (c: { category: Category; column_code: Column }) => `${c.category} ${c.column_code === "ROW" ? "all other countries" : columnName[c.column_code].replace(" (mainland born)", "")}`;
export const Source = ({ b }: { b: { sample: number; link: string; month: string } }) => (b.sample ? <span>made-up {sayMonth(b.month)} bulletin</span> : <a href={b.link}>{sayMonth(b.month)} bulletin</a>);

const day = (d: string) => Date.parse(d) / 864e5;
/** Where the two tables and this client stand on one line of dates. */
export function LinePic({ priority, final, dates }: { priority: string; final: Cell; dates: Cell }) {
  const marks = [priority, final, dates].filter(isDate).map(day), lo = Math.min(...marks), hi = Math.max(...marks), pad = Math.max(150, (hi - lo) * .2), at = (d: string) => 4 + ((day(d) - lo + pad) / (hi - lo + 2 * pad)) * 92;
  const end = (c: Cell) => (isDate(c) ? at(c) : c === "current" ? 100 : 0);
  const say = `Final action date: ${sayCell(final)}. Date for filing: ${sayCell(dates)}. Priority date: ${sayDate(priority)}.`;
  return (
    <div className="linepic" role="img" aria-label={say}>
      <div className="names"><p>Priority date</p>{([["Final action", final], ["Filing", dates]] as const).map(([name, c]) => <p key={name}>{name}<b>{sayCell(c)}</b></p>)}</div>
      <div className="tracks"><div className="you" style={{ left: `${at(priority)}%` }} /><span className="pinned" style={{ left: `clamp(0px, calc(${at(priority)}% - 4rem), calc(100% - 8rem))` }}>{sayDate(priority)}</span><i style={{ width: `${end(final)}%` }} /><i style={{ width: `${end(dates)}%` }} /></div>
    </div>
  );
}

/** The estimate, or a plain "too far to say", with everything a reader needs to doubt it. */
export function Estimate({ line }: { line: Line }) {
  const f = line.forecast;
  if (!f) return null;
  const facts = <ul>
    <li>{f.ahead === 1 ? "Up to a month" : sayMonths(f.ahead)} of priority dates between the table and this client.</li>
    {f.facts.pace !== null && <li>Since the line was last Current, or since 2015, it has moved {f.facts.pace.toFixed(1)} months of dates a month.</li>}
    {f.facts.lastYear !== null && <li>By an open copy of the bulletins, it moved {Math.abs(f.facts.lastYear).toFixed(1)} months of dates{f.facts.lastYear < 0 ? ", backwards," : ""} in the year to {sayMonth(replayed.known)}. Nobody has compared that copy with the official pages yet.</li>}
    <li>{f.facts.back ? `It has gone back ${f.facts.back === 1 ? "once" : `${f.facts.back} times`} since 2015.` : "It has not gone back since 2015, which does not mean that it can't."}</li>
  </ul>;
  return (
    <section className="estimate" aria-labelledby="est"><h2 id="est">How long it might take</h2>
      {f.kind === "range" ? <>
        <p className="big">{f.high === null ? <>From {sayMonths(f.low)} to more than {Math.floor(recordMonths / 12)} years</> : <>From {sayMonths(f.low)} to {sayMonths(f.high)}</>}</p>
        <p>{f.high === null ? `That is ${sayMonth(f.from)} at the earliest end. The far end is longer than our whole record, so we give no month for it.` : `That is ${sayMonth(f.from)} to ${sayMonth(f.to!)}, for the final action date.`} This is an estimate. The line can stop or go back.</p>
        <p>We replayed {replayed.first.slice(0, 4)} to {replayed.last.slice(0, 4)} for waits of {f.score.from} to {f.score.to} months of dates. {f.score.inside} times in 100 the truth fell inside the range. Some of those waits are still open, and if every one of them ends late it is {f.score.insideAtWorst}. The middle of the range missed by {f.score.miss} months in the typical case, and the typical range was {sayMonths(Math.round(f.score.width))} wide. <Link href="/method">How we tested it</Link></p>
        <p>In our record this line has covered this distance {f.times} separate times.</p>
      </> : f.kind === "far" ? <>
        <p className="big">Too far to say from {Math.floor(recordMonths / 12)} years of bulletins</p>
        <p>{f.why === "distance" ? `We give a range only up to ${farthest} months of dates ahead. This client is ${sayMonths(f.ahead)} of dates behind the table.` : `This line has covered ${sayMonths(f.ahead)} of dates ${f.times === 0 ? "at no time" : f.times === 1 ? "only once" : "only twice"} in our record. We ask for three times before we give a range.`}</p>
      </> : <><p className="big">Too early to say</p><p>This line was Current not long ago, so there is less than a year of movement to go by.</p></>}
      {facts}
    </section>
  );
}
export { categoryName };
