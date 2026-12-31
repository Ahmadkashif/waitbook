// node measure/figures.ts <visa_bulletin.csv>   writes src/engine/figures.ts
import { writeFileSync } from "node:fs";
import { covered, farthest, ratios } from "../src/engine/record.ts";
import { distinct, load } from "./table.ts";

const { months, all } = load(process.argv[2]), end = months.length - 1, day = (d: number) => new Date(d * 864e5).toISOString().slice(0, 10);
const lines: Record<string, unknown> = {};
for (const { table, category, column, v } of all) {
  let s = end;
  while (s > 0 && v[s - 1] !== Infinity) s--;
  const now = v[end] === Infinity;
  lines[`${table} ${category} ${column}`] = {
    // Where the line stood when its dates last began, a year ago, and in the last month.
    from: now ? null : [months[s], day(v[s])], yearAgo: now || end - 12 < s ? null : day(v[end - 12]), at: now ? "current" : day(v[end]),
    back: v.filter((x, i) => i > 0 && x < v[i - 1] ).length,
    // For 1, 2, ... months of dates: how many separate times the line covered them.
    covered: Array.from({ length: farthest }, (_, i) => covered(v, end, i + 1)),
  };
}
const each = distinct(all).map((l) => l.v);
const spread = Array.from({ length: farthest }, (_, i) => ratios(each, end, i + 1).map((x) => (x === null ? null : +x.toFixed(4))));
const text = Object.entries(lines).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
writeFileSync(new URL("../src/engine/figures.ts", import.meta.url), `// Written by measure/figures.ts. Movement figures only, worked out from an open copy of the bulletin's family tables. See DATA_LICENSES.md.
export type Movement = { from: [string, string] | null; yearAgo: string | null; at: string; back: number; covered: number[] };
export const figures: { first: string; last: string; months: number; spread: (number | null)[][]; lines: Record<string, Movement> } = {
  first: "${months[0]}", last: "${months[end]}", months: ${months.length},
  // For 1, 2, ... ${farthest} months of dates: the 10%, 50% and 90% points of (how long it took / the guess).
  spread: ${JSON.stringify(spread)},
  lines: {\n${text}\n  },
};
`);
