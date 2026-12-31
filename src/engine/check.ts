import type { Category, Cell, Column, Grid, Table } from "./types.ts";
import { isDate } from "./types.ts";

export type Case = { category: Category; column: Column; priority: string };
/** reached: the priority date is earlier than the date in the table. open: the table says Current. */
export type Standing = "reached" | "open" | "waiting" | "none";
export const yes = (s: Standing) => s === "reached" || s === "open";

/**
 * The bulletin's rule, and nothing else: a number is authorized only when the priority date is EARLIER than the
 * date in the table. The same day is not earlier. There is no forecast here.
 */
export function standing(priority: string, cell: Cell): Standing {
  if (cell === "current") return "open";
  if (cell === "unavailable") return "none";
  if (!isDate(cell) || !isDate(priority)) throw new Error("A date is missing");
  return priority < cell ? "reached" : "waiting";
}

export const cellOf = (g: Grid, t: Table, c: Case) => {
  const cell = g[t][c.category][c.column];
  if (cell === null) throw new Error("This bulletin has a cell nobody has read yet");
  return cell;
};

export type Change = "first" | "reached" | "opened" | "back" | "stopped" | "still" | "waiting" | "noneStill";
/** What this month's table means for a case, given where it stood the month before. */
export function change(before: Standing | null, now: Standing): Change {
  if (before === null) return "first";
  if (yes(now)) return yes(before) ? "still" : now === "open" ? "opened" : "reached";
  if (now === "none") return before === "none" ? "noneStill" : "stopped";
  return yes(before) ? "back" : "waiting";
}
/** Someone has to do something about these. */
export const needsWork = (c: Change) => c === "reached" || c === "opened" || c === "back" || c === "stopped";

export type Place = "inside" | "abroad" | "unknown";
export type Filing = "canFinish" | "canFile" | "askTable" | "notByUscis" | "askPlace" | "abroadPapers" | "no";
/**
 * Whether the second table helps this month. For someone inside the US it counts only in months when USCIS says so,
 * and a lawyer has to record which table USCIS named. We never guess it.
 */
export function filing(final: Standing, dates: Standing, place: Place, uscis: Table | null): Filing {
  if (yes(final)) return "canFinish";
  if (!yes(dates)) return "no";
  if (place === "unknown") return "askPlace";
  if (place === "abroad") return "abroadPapers";
  if (uscis === null) return "askTable";
  return uscis === "filing" ? "canFile" : "notByUscis";
}
export const sayFiling: Record<Filing, string> = {
  canFinish: "The final action date has been reached.",
  canFile: "May be able to file. Can't be approved yet.",
  abroadPapers: "The consular case may be able to go ahead with papers. A visa can't be issued yet.",
  askTable: "The filing date has been reached. Record which table USCIS named for this month before anyone files.",
  notByUscis: "The filing date has been reached, but USCIS named the final action table for this month.",
  askPlace: "The filing date has been reached. Record whether this person is in the US or abroad.",
  no: "Not reached in either table.",
};
