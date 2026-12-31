import { describe, expect, test } from "vitest";
import { figures } from "@/engine/figures";
import { forecast, sayMonths } from "@/engine/forecast";
import { covered, guess, monthDays, pace, spread, took } from "@/engine/record";
import { scores } from "@/engine/scores";
import { categories, type Column, columns, isDate, monthNo, tables } from "@/engine/types";

const ahead = (d: string, months: number) => new Date(Date.parse(d) + months * monthDays * 864e5).toISOString().slice(0, 10);

describe("the arithmetic", () => {
  const line = Array.from({ length: 40 }, (_, i) => i * monthDays); // one month a month
  test("how long a stretch took", () => {
    expect(took(line, 0, 5, 39)).toBe(6); // must go past, not only reach
    expect(took(line, 30, 20, 39)).toBeNull();
    expect(took([0, 100, 50, Infinity], 1, 3, 3)).toBe(2);
  });
  test("pace never crosses a current month and needs a year", () => {
    expect(pace(line, 39)).toBeCloseTo(1);
    const v = [...line]; v[30] = Infinity;
    expect(pace(v, 39)).toBeNull();
    expect(pace([...v, ...line], 42)).toBeNull();
    expect(guess(0, 6)).toBe(24);
  });
  test("separate stretches do not overlap", () => {
    expect(covered(line, 39, 5)).toBe(6);
    expect(covered(line, 39, 30)).toBe(1);
    expect(covered(line, 39, 50)).toBe(0);
  });
  test("unfinished stretches pull the far end out and are not dropped", () => {
    const done = [1, 2, 3, 4, 5].map((x) => ({ x, ended: true }));
    expect(spread(done)).toEqual([1, 3, 5]);
    expect(spread([...done, ...[4.5, 4.5, 4.5, 6, 6].map((x) => ({ x, ended: false }))])).toEqual([1, 5, null]);
  });
});

describe("the forecast", () => {
  const all = tables.flatMap((t) => categories.flatMap((category) => columns.map((column) => ({ t, category, column, m: figures.lines[`${t} ${category} ${column}`] }))));
  test("every line and distance gives a range, or says why not, and never one date", () => {
    let ranges = 0, far = 0;
    for (const { t, category, column, m } of all) {
      if (!isDate(m.at)) continue;
      for (let n = 1; n <= 40; n++) {
        const f = forecast({ category, column, priority: ahead(m.at, n - 0.5) }, t, figures.last, m.at)!;
        expect(f.ahead).toBe(n);
        if (n > 24) expect(f).toMatchObject({ kind: "far", why: "distance" });
        if (f.kind === "range") {
          ranges++;
          expect(f.times).toBeGreaterThanOrEqual(3);
          expect(f.low).toBeGreaterThanOrEqual(1);
          if (f.high !== null) { expect(f.high).toBeGreaterThan(f.low); expect(f.high).toBeLessThanOrEqual(figures.months); expect(monthNo(f.to!) - monthNo(figures.last)).toBe(f.high); }
          expect(f.score.table).toBe(t);
          expect(f.score.from <= n && f.score.to >= n).toBe(true);
        } else if (f.kind === "far" && f.why === "thin") { far++; expect(f.times).toBeLessThan(3); }
      }
    }
    expect(ranges).toBeGreaterThan(800);
    expect(far).toBeGreaterThan(10);
  });
  const f4in = figures.lines["final F4 IN"].at;
  const ask = (priority: string, column: Column = "IN") => forecast({ category: "F4", column, priority }, "final", figures.last, figures.lines[`final F4 ${column}`].at);
  test("no forecast once reached, open or unavailable", () => {
    expect(ask(ahead(f4in, -1))).toBeNull();
    for (const cell of ["current", "unavailable"]) expect(forecast({ category: "F1", column: "MX", priority: "2020-01-01" }, "final", "2027-02", cell)).toBeNull();
  });
  test("the same day still waits", () => expect(ask(f4in)?.ahead).toBe(1));
  test("F4 India, eight years away: too far to say", () => expect(ask(ahead(f4in, 96))).toMatchObject({ kind: "far", why: "distance" }));
  test("a wait past the length of the record is left open", () => {
    const f = ask(ahead(f4in, 23.5));
    expect(f).toMatchObject({ kind: "range", high: null, to: null });
  });
  test("a line that has moved less keeps its range nearer", () => expect(ask(ahead(figures.lines["final F4 MX"].at, 20), "MX")).toMatchObject({ kind: "far", why: "thin" }));
  test("a new month of the firm's own changes the pace, and a current month restarts it", () => {
    const c = { category: "F1", column: "ROW", priority: "2022-01-01" } as const;
    expect(forecast(c, "final", "2027-03", "2021-04-01")).toMatchObject({ kind: "range" });
    const later = [{ month: "2027-02", cell: "current" }, { month: "2027-03", cell: "2021-04-01" }];
    expect(forecast(c, "final", "2027-03", "2021-04-01", later)?.kind).toBe("short");
    expect(forecast(c, "final", "2028-04", "2021-09-01", later)?.kind).toBe("range");
  });
  test("the saved scores passed the rule set before scoring", () => {
    expect(scores).toHaveLength(12);
    for (const s of scores) { expect(s.inside).toBeGreaterThanOrEqual(75); expect(s.missWhereBoth).toBeLessThanOrEqual(s.missYearPace); }
  });
  test("months in words", () => expect([1, 12, 27, 25].map(sayMonths)).toEqual(["1 month", "1 year", "2 years 3 months", "2 years 1 month"]));
});
