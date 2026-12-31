// Reads the open table. It is not in this repository: DATA_LICENSES.md says where it comes from.
import { readFileSync } from "node:fs";
import { categories, columns, type Table, tables } from "../src/engine/types.ts";
import type { Line } from "../src/engine/record.ts";

export type Named = { table: Table; category: string; column: string; v: Line };
export function load(path: string) {
  const by = new Map<string, Map<string, number>>(), seen = new Set<string>();
  for (const row of readFileSync(path, "utf8").trim().split(/\r?\n/).slice(1)) {
    const [month, chart, kind, category, column, status, date] = row.split(",");
    if (kind !== "family") continue;
    if (status !== "date" && status !== "current") throw new Error(`Not expected in a family table: ${row}`);
    seen.add(month);
    const key = `${chart === "final_action" ? "final" : "filing"} ${category} ${column}`;
    (by.get(key) ?? by.set(key, new Map()).get(key)!).set(month, status === "current" ? Infinity : Date.parse(date) / 864e5);
  }
  const months = [...seen].sort(), all: Named[] = [];
  for (const table of tables) for (const category of categories) for (const column of columns) all.push({ table, category, column, v: months.map((m) => by.get(`${table} ${category} ${column}`)!.get(m)!) });
  return { months, all };
}
/** China, India and the rest of the world often share one line. Count each different line once. */
export function distinct(all: Named[]) {
  const seen = new Set<string>();
  return all.filter((l) => { const k = `${l.table}${l.category}${l.v.join()}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
