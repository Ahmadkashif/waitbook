export const categories = ["F1", "F2A", "F2B", "F3", "F4"] as const;
export type Category = (typeof categories)[number];
export const columns = ["ROW", "CN", "IN", "MX", "PH"] as const;
export type Column = (typeof columns)[number];
export const tables = ["final", "filing"] as const;
export type Table = (typeof tables)[number];

/** A date as YYYY-MM-DD, or one of the two words the bulletin uses. */
export type Cell = string | "current" | "unavailable";
/** null: nobody has been able to read it yet. */
export type Grid = Record<Table, Record<Category, Record<Column, Cell | null>>>;

export const categoryName: Record<Category, string> = {
  F1: "Unmarried sons and daughters of US citizens",
  F2A: "Spouses and children of permanent residents",
  F2B: "Unmarried sons and daughters, 21 or older, of permanent residents",
  F3: "Married sons and daughters of US citizens",
  F4: "Brothers and sisters of adult US citizens",
};
export const columnName: Record<Column, string> = { ROW: "All other countries", CN: "China (mainland born)", IN: "India", MX: "Mexico", PH: "Philippines" };
export const tableName: Record<Table, string> = { final: "Final action dates", filing: "Dates for filing" };

export const isDate = (c: unknown): c is string => typeof c === "string" && /^\d{4}-\d\d-\d\d$/.test(c);
export const realDate = (s: string) => isDate(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const sayMonth = (m: string) => `${names[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
export const sayDate = (d: string) => `${names[+d.slice(5, 7) - 1].slice(0, 3)} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`;
export const sayCell = (c: Cell | null) => (c === null ? "not read" : c === "current" ? "Current" : c === "unavailable" ? "Unavailable" : sayDate(c));
/** Months since year 0, so that two bulletin months can be subtracted. */
export const monthNo = (m: string) => +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1;
export const monthOf = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
export const emptyGrid = (): Grid => Object.fromEntries(tables.map((t) => [t, Object.fromEntries(categories.map((c) => [c, Object.fromEntries(columns.map((k) => [k, null]))]))])) as Grid;
export const missing = (g: Grid) => tables.flatMap((t) => categories.flatMap((c) => columns.filter((k) => g[t][c][k] === null).map((k) => ({ table: t, category: c, column: k }))));
const mons = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** The cell as the bulletin prints it, so that a person can compare the two side by side: 15JAN07, C or U. */
export const rawCell = (c: Cell | null) => (c === null ? "" : c === "current" ? "C" : c === "unavailable" ? "U" : `${c.slice(8)}${mons[+c.slice(5, 7) - 1]}${c.slice(2, 4)}`);
