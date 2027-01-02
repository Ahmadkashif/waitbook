import { type Case, cellOf, type Change, change, type Filing, filing, needsWork, type Standing, standing, yes } from "../engine/check.ts";
import { type Forecast, forecast } from "../engine/forecast.ts";
import type { Kind } from "../engine/letters.ts";
import { type Cell, monthNo } from "../engine/types.ts";
import { before } from "./bulletins.ts";
import type { Bulletin, Handled, Matter } from "./rows.ts";

export type Event = "reached" | "opened" | "back" | "stopped" | "file" | "fileBack";
export const eventName: Record<Event, string> = {
  reached: "Date reached", opened: "Open to everyone", back: "The line went back", stopped: "No visas this month", file: "Filing date reached", fileBack: "Can no longer file",
};
export type Side = { cell: Cell; standing: Standing; change: Change };
export type Line = {
  matter: Matter; case: Case; month: string; final: Side; dates: Side; filing: Filing; event: Event | null;
  /** There was no earlier month to compare with. */
  first: boolean; forecast: Forecast | null; letter: Kind | null; ask: "table" | "place" | null;
};
export const caseOf = (m: Matter): Case => ({ category: m.category, column: m.column_code, priority: m.priority });
const mayMove = (f: Filing) => f === "canFile" || f === "abroadPapers";
const open = (f: Filing) => mayMove(f) || f === "askTable" || f === "askPlace";

/** What one bulletin changed for one case. In the first bulletin there is nothing to compare with, so what is already open counts. */
function eventIn(m: Matter, b: Bulletin, old: Bulletin | null): Event | null {
  const c = caseOf(m), at = (x: Bulletin) => { const final = standing(c.priority, cellOf(x.grid, "final", c)); return { final, filing: filing(final, standing(c.priority, cellOf(x.grid, "filing", c)), m.place, x.uscis) }; };
  const now = at(b), was = old && at(old), moved = change(was && was.final, now.final);
  if (needsWork(moved)) return moved as Event;
  if (yes(now.final)) return was ? null : now.final === "open" ? "opened" : "reached";
  if (open(now.filing) && !(was && open(was.filing) && (was.filing === now.filing || mayMove(was.filing)))) return "file";
  // What was open to them last month closing in both tables is one event, and the final table names it.
  return was && mayMove(was.filing) && !mayMove(now.filing) ? "fileBack" : null;
}

/** Everything one bulletin means for one case. The dates are compared exactly; only `forecast` is an estimate. */
export function lineFor(m: Matter, b: Bulletin, all: Bulletin[]): Line {
  const c = caseOf(m), old = before(all, b.month);
  const side = (t: "final" | "filing"): Side => {
    const cell = cellOf(b.grid, t, c), now = standing(c.priority, cell);
    return { cell, standing: now, change: change(old ? standing(c.priority, cellOf(old.grid, t, c)) : null, now) };
  };
  const final = side("final"), dates = side("filing"), f = filing(final.standing, dates.standing, m.place, b.uscis), event = eventIn(m, b, old);
  const later = all.filter((x) => x.confirmed_at).map((x) => ({ month: x.month, cell: cellOf(x.grid, "final", c) }));
  const guess = forecast(c, "final", b.month, final.cell, later);
  const waiting: Kind = guess?.kind === "range" ? "waiting" : "tooFar";
  const ask = f === "askTable" ? "table" : f === "askPlace" ? "place" : null;
  const letter: Kind | null = yes(final.standing) ? "reached" : event === "back" ? "back" : f === "canFile" ? "mayFile" : f === "abroadPapers" ? "papers" : final.standing === "none" ? "stopped" : ask ? null : waiting;
  return { matter: m, case: c, month: b.month, final, dates, filing: f, event, first: !old, forecast: guess, letter, ask };
}
/** What still needs someone: `since` is the bulletin that brought it, and `late` says that it was an earlier one. */
export type Due = { event: Event; since: string; late: boolean };
/**
 * A change stays with the case in every later month until a person writes down a decision, in that month or after it.
 * `decided` holds the months with a decision for this case.
 */
export function dueFor(m: Matter, b: Bulletin, all: Bulletin[], decided: string[]): Due | null {
  const c = caseOf(m), at = (x: Bulletin) => standing(c.priority, cellOf(x.grid, "final", c)), now = at(b);
  const say = (event: Event, x: Bulletin): Due => ({ event, since: x.month, late: x.month !== b.month });
  for (const x of all.filter((y) => y.confirmed_at && y.month <= b.month).sort((p, q) => q.month.localeCompare(p.month))) {
    if (decided.some((d) => d >= x.month)) return null;
    const old = before(all, x.month), e = eventIn(m, x, old);
    if (!e) continue;
    if (x.month === b.month) return say(e, x);
    if (e === "reached" || e === "opened") return say(now === "open" ? "opened" : "reached", x);
    if (e === "stopped" && now !== "none") {
      // Visas are back. For someone whose date had been reached, the line went back. For the others nothing was lost.
      if (old && yes(at(old))) return say("back", x);
      continue;
    }
    // In the very first bulletin a filing table that was open already is a starting point, not a change.
    if (e === "file" && !old) continue;
    return say(e, x);
  }
  return null;
}
/** The decision that settles this month's entry for a case: the month's own, or the first one written after what was open then. */
export const decisionFor = (m: Matter, b: Bulletin, all: Bulletin[], mine: Handled[]) =>
  mine.find((h) => h.month === b.month) ?? (dueFor(m, b, all, mine.map((h) => h.month).filter((d) => d < b.month)) ? [...mine].sort((x, y) => x.month.localeCompare(y.month)).find((h) => h.month > b.month) : undefined);
export type Entry = Line & { due: Due | null; decision: Handled | undefined };
/** The line with what people wrote down about it. */
export const entryFor = (m: Matter, b: Bulletin, all: Bulletin[], mine: Handled[]): Entry => ({ ...lineFor(m, b, all), due: dueFor(m, b, all, mine.map((h) => h.month)), decision: decisionFor(m, b, all, mine) });
/** Every open case in one month. */
export function entries(cases: Matter[], b: Bulletin, all: Bulletin[], handled: Handled[]): Entry[] {
  const by = new Map<string, Handled[]>();
  for (const h of handled) by.set(h.matter_id, [...(by.get(h.matter_id) ?? []), h]);
  return cases.map((m) => entryFor(m, b, all, by.get(m.id) ?? []));
}
/** The month whose bulletin the letter should be about. "The line went back" is true of the month when it did. */
export const letterMonth = (l: Entry, all: Bulletin[]) => (l.due?.event === "back" && l.due.late && lineFor(l.matter, all.find((b) => b.month === l.due!.since)!, all).letter === "back" ? l.due.since : l.month);
export const gap = (all: Bulletin[], month: string) => { const o = before(all, month); return o && monthNo(month) - monthNo(o.month) > 1 ? o.month : null; };
/** What to do about it, in the office's words. */
export function sayNext(l: Entry): string {
  const event = l.due?.event;
  if (event === "file" && l.due!.late && !open(l.filing)) return "The filing date was reached then, and it doesn't help this month. A lawyer checks what was done about it.";
  if (event === "back") return "Tell the client before they make plans. If anything was filed or booked, a lawyer looks at it today.";
  if (event === "stopped") return "Nothing can be issued this month. Look again when the next bulletin comes.";
  if (event === "fileBack") return "A lawyer checks whether anything half finished has to stop.";
  if (l.ask === "table") return "Record which table USCIS named for this month, then come back here.";
  if (l.ask === "place") return "Record whether this person is in the US or abroad.";
  if (l.filing === "canFile") return "A lawyer decides whether to file now. It can't be approved until the final action date is reached too.";
  if (l.filing === "abroadPapers") return "A lawyer checks whether the consular case can go ahead with fees and papers.";
  if (yes(l.final.standing)) return "A lawyer decides the next step for this case.";
  return "Nothing to do this month.";
}
