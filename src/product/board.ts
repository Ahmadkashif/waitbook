import { type Case, cellOf, type Change, change, type Filing, filing, needsWork, type Standing, standing, yes } from "../engine/check.ts";
import { type Forecast, forecast } from "../engine/forecast.ts";
import type { Kind } from "../engine/letters.ts";
import { type Cell, monthNo } from "../engine/types.ts";
import { before } from "./bulletins.ts";
import type { Bulletin, Matter } from "./rows.ts";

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

/** Everything one bulletin means for one case. The dates are compared exactly; only `forecast` is an estimate. */
export function lineFor(m: Matter, b: Bulletin, all: Bulletin[]): Line {
  const c = caseOf(m), old = before(all, b.month);
  const side = (t: "final" | "filing"): Side => {
    const cell = cellOf(b.grid, t, c), now = standing(c.priority, cell);
    return { cell, standing: now, change: change(old ? standing(c.priority, cellOf(old.grid, t, c)) : null, now) };
  };
  const final = side("final"), dates = side("filing"), f = filing(final.standing, dates.standing, m.place, b.uscis);
  const was = old ? filing(standing(c.priority, cellOf(old.grid, "final", c)), standing(c.priority, cellOf(old.grid, "filing", c)), m.place, old.uscis) : null;
  let event: Event | null = null;
  if (needsWork(final.change)) event = final.change as Event;
  else if (!old && yes(final.standing)) event = final.standing === "open" ? "opened" : "reached";
  else if (!yes(final.standing)) {
    if (open(f) && !(was && open(was) && (was === f || mayMove(was)))) event = "file";
    else if (was && mayMove(was) && !mayMove(f)) event = "fileBack";
  }
  // What was open to them last month closing in both tables is one event, and the final table names it.
  const later = all.filter((x) => x.confirmed_at).map((x) => ({ month: x.month, cell: cellOf(x.grid, "final", c) }));
  const guess = forecast(c, "final", b.month, final.cell, later);
  const waiting: Kind = guess?.kind === "range" ? "waiting" : "tooFar";
  const ask = f === "askTable" ? "table" : f === "askPlace" ? "place" : null;
  const letter: Kind | null = yes(final.standing) ? "reached" : event === "back" ? "back" : f === "canFile" ? "mayFile" : f === "abroadPapers" ? "papers" : final.standing === "none" ? "stopped" : ask ? null : waiting;
  return { matter: m, case: c, month: b.month, final, dates, filing: f, event, first: !old, forecast: guess, letter, ask };
}
export const gap = (all: Bulletin[], month: string) => { const o = before(all, month); return o && monthNo(month) - monthNo(o.month) > 1 ? o.month : null; };
/** What to do about it, in the office's words. */
export function sayNext(l: Line): string {
  if (l.event === "back") return "Tell the client before they make plans. If anything was filed or booked, a lawyer looks at it today.";
  if (l.event === "stopped") return "Nothing can be issued this month. Look again when the next bulletin comes.";
  if (l.event === "fileBack") return "A lawyer checks whether anything half finished has to stop.";
  if (l.ask === "table") return "Record which table USCIS named for this month, then come back here.";
  if (l.ask === "place") return "Record whether this person is in the US or abroad.";
  if (l.filing === "canFile") return "A lawyer decides whether to file now. It can't be approved until the final action date is reached too.";
  if (l.filing === "abroadPapers") return "A lawyer checks whether the consular case can go ahead with fees and papers.";
  if (yes(l.final.standing)) return "A lawyer decides the next step for this case.";
  return "Nothing to do this month.";
}
