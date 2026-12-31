// node measure/replay.ts <visa_bulletin.csv> [first start] [last start] [last month known]
// Replays the past: at each month only the bulletins known then are used.
import { writeFileSync } from "node:fs";
import { covered, farthest, guess, type Line, pace, rangeOf, ratios, timesNeeded, took } from "../src/engine/record.ts";
import { tables } from "../src/engine/types.ts";
import { distinct, load } from "./table.ts";

const [path, first = "2022-01", last = "2026-07", cut = "2027-01"] = process.argv.slice(2).filter((a) => a !== "--save");
const data = load(path), n = data.months.indexOf(cut) + 1;
const all = distinct(data.all.map((l) => ({ ...l, v: l.v.slice(0, n) }))), lines = all.map((l) => l.v);
const memo = new Map<string, (number | null)[]>();
const known = (t: number, d: number) => memo.get(`${t}/${d}`) ?? memo.set(`${t}/${d}`, ratios(lines, t, d)).get(`${t}/${d}`)!;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length ? (s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2) : null; };
const bands = [[1, 6], [7, 12], [13, 18], [19, 24]] as const;
const from = data.months.indexOf(first), to = data.months.indexOf(last), end = n - 1;
if (from < 0 || to < from || end < to) throw new Error("Those months are not in the table");

export type Score = { table: string; from: number; to: number; tooFar: number; noRange: number; decided: number; inside: number; sooner: number; later: number; notYet: number; width: number; miss: number; missYearPace: number; yearPaceNever: number; missWhereBoth: number; compared: number };
const out: Score[] = [];
for (const table of ["both", ...tables]) for (const [a, b] of bands) {
  const s = { table, from: a, to: b, tooFar: 0, noRange: 0, decided: 0, inside: 0, sooner: 0, later: 0, notYet: 0, yearPaceNever: 0 }, width: number[] = [], ours: number[] = [], theirs: number[] = [], same: number[] = [];
  for (const l of all) if (table === "both" || l.table === table) for (let t = from; t <= to; t++) {
    const v: Line = l.v;
    if (v[t] === Infinity) continue;
    const rate = pace(v, t);
    for (let d: number = a; d <= Math.min(b, farthest); d++) {
      if (rate === null || covered(v, t, d) < timesNeeded) { s.tooFar++; continue; }
      const [lo, mid, hi] = known(t, d);
      if (lo === null || hi === null) { s.noRange++; continue; }
      const r = rangeOf(rate, d, lo, hi), k = took(v, t, d, end);
      width.push(r.high - r.low);
      if (k === null) { if (end - t >= r.high) { s.later++; s.decided++; } else s.notYet++; continue; }
      s.decided++;
      if (k < r.low) s.sooner++; else if (k > r.high) s.later++; else s.inside++;
      const year = pace(v, t, 12)!;
      ours.push(Math.abs(guess(rate, d) * mid! - k));
      if (year > 0) { theirs.push(Math.abs(d / year - k)); same.push(ours.at(-1)!); } else s.yearPaceNever++; // It stood still, so the simple sum has no answer.
    }
  }
  out.push({ ...s, width: median(width)!, compared: theirs.length, miss: +median(ours)!.toFixed(1), missWhereBoth: +median(same)!.toFixed(1), missYearPace: +median(theirs)!.toFixed(1) });
}
console.table(out.map((o) => ({ ...o, inside: `${((100 * o.inside) / o.decided).toFixed(0)}%` })));
if (process.argv.includes("--save")) {
  writeFileSync(new URL("result.json", import.meta.url), JSON.stringify({ starts: [first, last], known: cut, lines: all.length, scores: out }, null, 1) + "\n");
  const rows = out.map((o) => JSON.stringify({ table: o.table, from: o.from, to: o.to, forecasts: o.decided, inside: Math.floor((100 * o.inside) / o.decided), width: Math.round(o.width), insideAtWorst: Math.floor((100 * o.inside) / (o.decided + o.notYet)), miss: o.miss, missWhereBoth: o.missWhereBoth, missYearPace: o.missYearPace, yearPaceSilent: Math.round((100 * o.yearPaceNever) / (o.yearPaceNever + o.compared)) })).join(",\n  ");
  writeFileSync(new URL("../src/engine/scores.ts", import.meta.url), `// Written by measure/replay.ts --save. How the ranges did when the past was replayed.
export type Score = { table: string; from: number; to: number; forecasts: number; inside: number; width: number; insideAtWorst: number; miss: number; missWhereBoth: number; missYearPace: number; yearPaceSilent: number };
export const replayed = { first: "${first}", last: "${last}", known: "${cut}" };
export const scores: Score[] = [
  ${rows},
];
`);
}
