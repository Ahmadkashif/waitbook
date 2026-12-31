// The arithmetic behind the ranges. measure/replay.ts scores it and measure/figures.ts writes its results to figures.ts.
export const monthDays = 365.25 / 12;
/** The pace is never taken as slower than this many months of dates a month. */
export const slowest = 0.25;
export const farthest = 24;
export const timesNeeded = 3;
export const marks = [0.1, 0.5, 0.9];

/** One line of the bulletin: a day number for each month, or Infinity when it was current. */
export type Line = number[];

/** Months until the line had passed a date n months ahead of where it stood at s. null: not by `end`. */
export function took(v: Line, s: number, n: number, end: number): number | null {
  const goal = v[s] + n * monthDays;
  for (let m = s + 1; m <= end; m++) if (v[m] > goal) return m - s;
  return null;
}
/** Average months of dates a month, over at most `window` months and never across a month when it was current. */
export function pace(v: Line, t: number, window = Infinity): number | null {
  if (v[t] === Infinity) return null;
  let s = t;
  while (s > 0 && t - s < window && v[s - 1] !== Infinity) s--;
  return t - s < 12 ? null : Math.max(0, (v[t] - v[s]) / (t - s) / monthDays);
}
export const guess = (rate: number, n: number) => n / Math.max(rate, slowest);

/** How many times by month t, with no overlap, the line covered n months of dates. */
export function covered(v: Line, t: number, n: number): number {
  let c = 0, s = 0;
  for (;;) {
    let best = Infinity;
    for (let a = s; a < t; a++) { if (v[a] === Infinity) continue; const k = took(v, a, n, t); if (k !== null) best = Math.min(best, a + k); }
    if (best === Infinity) return c;
    c++; s = best;
  }
}
/** Kaplan-Meier: the points of the spread when some stretches had not ended yet. */
export function spread(o: { x: number; ended: boolean }[], at = marks): (number | null)[] {
  const a = [...o].sort((p, q) => p.x - q.x), out: (number | null)[] = at.map(() => null);
  let left = 1;
  for (let i = 0; i < a.length;) {
    let j = i, e = 0;
    while (j < a.length && a[j].x === a[i].x) { if (a[j].ended) e++; j++; }
    if (e) { left *= 1 - e / (a.length - i); at.forEach((q, k) => { if (out[k] === null && 1 - left >= q - 1e-9) out[k] = a[i].x; }); }
    i = j;
  }
  return out;
}
/** What was known by month t: how long each stretch took, divided by the guess made at its start. */
export function ratios(lines: Line[], t: number, n: number): (number | null)[] {
  const o: { x: number; ended: boolean }[] = [];
  for (const v of lines) for (let s = 12; s < t; s++) {
    const r = pace(v, s);
    if (r === null) continue;
    const k = took(v, s, n, t);
    o.push({ x: (k ?? t - s) / guess(r, n), ended: k !== null });
  }
  return spread(o);
}
export const rangeOf = (rate: number, n: number, low: number, high: number) => ({ low: Math.max(1, Math.floor(guess(rate, n) * low)), high: Math.ceil(guess(rate, n) * high) });
