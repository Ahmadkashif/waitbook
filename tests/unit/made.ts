import { categories, type Category, type Cell, type Column, columns, emptyGrid, type Grid, sayMonth, type Table, tables } from "@/engine/types";

export function gridOf(f: (t: Table, c: Category, k: Column) => Cell): Grid {
  const g = emptyGrid();
  for (const t of tables) for (const c of categories) for (const k of columns) g[t][c][k] = f(t, c, k);
  return g;
}
const mon = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const raw = (c: Cell | null) => (c === "current" ? "C" : c === "unavailable" ? "U" : `${c!.slice(8)}${mon[+c!.slice(5, 7) - 1]}${c!.slice(2, 4)}`);
const head: Record<Column, string> = { ROW: "All Chargeability Areas Except Those Listed", CN: "CHINA-mainland born", IN: "INDIA", MX: "MEXICO", PH: "PHILIPPINES" };

/** A made-up bulletin laid out the way a browser or a PDF reader copies one. */
export function bulletinText(month: string, g: Grid, how: "tabs" | "lines" | "spaces" = "tabs", order: readonly Column[] = columns) {
  const sep = how === "tabs" ? "\t" : how === "lines" ? "\n" : "   ";
  const table = (t: Table) => [["Family-Sponsored", ...order.map((k) => head[k])].join(sep), ...categories.map((c) => [c, ...order.map((k) => raw(g[t][c][k]))].join(sep))].join("\n");
  const work = ["Employment-based", ...columns.map((k) => head[k])].join(sep) + "\n" + ["1st", "C", "01FEB23", "01FEB22", "C", "C"].join(sep);
  return `Visa Bulletin For ${sayMonth(month)}
A. STATUTORY NUMBERS
FAMILY-SPONSORED PREFERENCES
First: (F1) Unmarried Sons and Daughters of U.S. Citizens: 23,400.
A.  FINAL ACTION DATES FOR FAMILY-SPONSORED PREFERENCE CASES
On the chart below, the listing of a date for any class indicates that the class is oversubscribed.
${table("final")}
FINAL ACTION DATES FOR EMPLOYMENT-BASED PREFERENCE CASES
${work}
B.  DATES FOR FILING FAMILY-SPONSORED VISA APPLICATIONS
The chart below reflects dates for filing visa applications.
${table("filing")}
DATES FOR FILING OF EMPLOYMENT-BASED VISA APPLICATIONS
${work}
C. DIVERSITY IMMIGRANT (DV) CATEGORY FOR THE MONTH
`;
}
