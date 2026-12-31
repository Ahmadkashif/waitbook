import { type Case, standing } from "./check.ts";
import { figures, type Movement } from "./figures.ts";
import { farthest, monthDays, rangeOf, timesNeeded } from "./record.ts";
import { type Score, scores } from "./scores.ts";
import { type Cell, isDate, monthNo, monthOf, type Table } from "./types.ts";

export type Facts = {
  /** Months of dates a month, over the line's record since it was last current. */
  pace: number | null;
  /** Months of dates covered in the last 12 months of the record. */
  lastYear: number | null;
  back: number;
};
export type Forecast =
  | { kind: "range"; ahead: number; low: number; high: number | null; from: string; to: string | null; times: number; score: Score; facts: Facts }
  | { kind: "far"; ahead: number; why: "distance" | "thin"; times: number; facts: Facts }
  | { kind: "short"; ahead: number; facts: Facts };

const day = (d: string) => Date.parse(d) / 864e5;
export const recordMonths = figures.months;

/**
 * A range for how long the line may take to pass this priority date, or a plain "too far to say".
 * `later` holds this line's cells in the firm's own bulletins, so that a month when it was current restarts its record.
 */
export function forecast(c: Case, table: Table, month: string, cell: Cell, later: { month: string; cell: Cell }[] = []): Forecast | null {
  if (!isDate(cell) || standing(c.priority, cell) !== "waiting") return null;
  const m = figures.lines[`${table} ${c.category} ${c.column}`] as Movement;
  // The table's date has to go past the priority date, so the same day still counts as one step ahead.
  const ahead = Math.max(1, Math.ceil((day(c.priority) - day(cell)) / monthDays));
  let from = m.from;
  for (const b of [...later].filter((x) => x.month > figures.last && x.month <= month).sort((a, b) => a.month.localeCompare(b.month))) {
    if (!isDate(b.cell)) from = null;
    else from ??= [b.month, b.cell];
  }
  const span = from ? monthNo(month) - monthNo(from[0]) : 0;
  const pace = from && span >= 12 ? Math.max(0, (day(cell) - day(from[1])) / span / monthDays) : null;
  const facts: Facts = { pace, lastYear: m.yearAgo && isDate(m.at) ? (day(m.at) - day(m.yearAgo)) / monthDays : null, back: m.back };
  if (pace === null) return { kind: "short", ahead, facts };
  if (ahead > farthest) return { kind: "far", ahead, why: "distance", times: 0, facts };
  const times = m.covered[ahead - 1], [low, , high] = figures.spread[ahead - 1];
  if (times < timesNeeded || low === null || high === null) return { kind: "far", ahead, why: "thin", times, facts };
  const r = rangeOf(pace, ahead, low, high), open = r.high > figures.months;
  return {
    kind: "range", ahead, low: r.low, from: monthOf(monthNo(month) + r.low), times, facts,
    // Nobody has seen a longer wait than the record itself, so past that we only say "longer than the record".
    high: open ? null : r.high, to: open ? null : monthOf(monthNo(month) + r.high),
    score: scores.find((s) => s.table === table && ahead >= s.from && ahead <= s.to)!,
  };
}

/** "2 years 3 months" */
export function sayMonths(n: number): string {
  const y = Math.floor(n / 12), m = n % 12, one = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
  return [y && one(y, "year"), m && one(m, "month")].filter(Boolean).join(" ") || "0 months";
}
