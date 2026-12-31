import { describe, expect, test } from "vitest";
import { type Case, cellOf, change, filing, standing } from "@/engine/check";
import { doubts, readBulletin, readCell } from "@/engine/read";
import { categories, type Cell, columns, emptyGrid, type Grid, missing, sayMonth, tables } from "@/engine/types";
import { bulletinText, gridOf } from "./made";

describe("the rule", () => {
  test("F4 India, March 15, 2006: seven made-up months", () => {
    const months: Cell[] = ["2006-03-01", "2006-03-15", "2006-03-22", "2006-03-01", "unavailable", "current"];
    let before = null as ReturnType<typeof standing> | null;
    const got = months.map((c) => { const now = standing("2006-03-15", c), ch = change(before, now); before = now; return [now, ch]; });
    expect(got).toEqual([["waiting", "first"], ["waiting", "waiting"], ["reached", "reached"], ["waiting", "back"], ["none", "noneStill"].map((x, i) => (i ? "stopped" : x)), ["open", "opened"]]);
  });
  test("the same day is not earlier, one day earlier is", () => {
    expect(standing("2010-01-01", "2010-01-01")).toBe("waiting");
    expect(standing("2009-12-31", "2010-01-01")).toBe("reached");
    expect(standing("2010-01-02", "2010-01-01")).toBe("waiting");
  });
  test("every change from every standing", () => {
    const s = ["reached", "open", "waiting", "none"] as const;
    expect(Object.fromEntries(s.map((a) => [a, s.map((b) => change(a, b))]))).toEqual({
      reached: ["still", "still", "back", "stopped"], open: ["still", "still", "back", "stopped"], waiting: ["reached", "opened", "waiting", "stopped"], none: ["reached", "opened", "waiting", "noneStill"],
    });
  });
  test("a cell nobody has read stops the check", () => {
    expect(() => cellOf(emptyGrid(), "final", { category: "F1", column: "MX", priority: "2000-01-01" })).toThrow(/nobody has read/);
    expect(() => standing("", "2010-01-01")).toThrow();
  });
  test("F2B Mexico, January 10, 2005: may file, can't be approved, and only if USCIS said so", () => {
    const f = standing("2005-01-10", "2004-12-01"), d = standing("2005-01-10", "2005-02-01");
    expect([f, d]).toEqual(["waiting", "reached"]);
    expect(filing(f, d, "inside", "filing")).toBe("canFile");
    expect(filing(f, d, "inside", "final")).toBe("notByUscis");
    expect(filing(f, d, "inside", null)).toBe("askTable");
    expect(filing(f, d, "abroad", null)).toBe("abroadPapers");
    expect(filing(f, d, "unknown", "filing")).toBe("askPlace");
    expect(filing("reached", "none", "inside", null)).toBe("canFinish");
    expect(filing("none", "waiting", "inside", "filing")).toBe("no");
  });
  test("every category and column uses its own cell in both tables", () => {
    const g = gridOf((t, c, k) => `20${tables.indexOf(t) + 1}${categories.indexOf(c)}-0${columns.indexOf(k) + 1}-10`);
    for (const t of tables) for (const category of categories) for (const column of columns) {
      const c: Case = { category, column, priority: "2000-01-01" };
      expect(cellOf(g, t, c)).toBe(`20${tables.indexOf(t) + 1}${categories.indexOf(category)}-0${columns.indexOf(column) + 1}-10`);
    }
  });
});

describe("reading a bulletin", () => {
  test("one cell", () => {
    expect(["01JAN08", "1JAN08", "22SEP99", "C", "u", "15 MAR 2001", "29FEB20", "2015-02-03"].map(readCell)).toEqual(["2008-01-01", "2008-01-01", "1999-09-22", "current", "unavailable", "2001-03-15", "2020-02-29", "2015-02-03"]);
    expect(["", "O1JAN08", "31FEB08", "29FEB21", "01JAM08", "CC", "-", "2015-02-30"].map(readCell)).toEqual(Array(8).fill(null));
  });
  const g = gridOf((t, c, k) => (c === "F2A" && t === "filing" ? "current" : k === "MX" && c === "F3" ? "unavailable" : `20${10 + categories.indexOf(c)}-0${columns.indexOf(k) + 1}-${t === "final" ? "01" : "22"}`));
  test.each(["tabs", "lines", "spaces"] as const)("a whole bulletin with %s between cells", (how) => {
    const r = readBulletin(bulletinText("2027-02", g, how));
    expect(r.problems).toEqual([]);
    expect(r.month).toBe("2027-02");
    expect(r.grid).toEqual(g);
  });
  test("columns in another order are followed", () => {
    expect(readBulletin(bulletinText("2027-02", g, "tabs", ["ROW", "MX", "CN", "PH", "IN"])).grid).toEqual(g);
  });
  test("a cell it can't read stays empty and is counted", () => {
    const r = readBulletin(bulletinText("2027-02", g, "tabs").replace("01JAN10", "O1JAN10"));
    expect(missing(r.grid)).toEqual([{ table: "final", category: "F1", column: "ROW" }]);
    expect(r.problems.join()).toMatch(/1 cell could not/);
  });
  test("a row with a lost cell is not shifted: the whole row is left for a person", () => {
    const r = readBulletin(bulletinText("2027-02", g, "tabs").replace("01MAR11\t", ""));
    expect(missing(r.grid).filter((m) => m.table === "final").map((m) => m.category)).toEqual(Array(5).fill("F2A"));
  });
  test("a sixth column stops the table", () => {
    const r = readBulletin(bulletinText("2027-02", g, "tabs").replace(/INDIA/, "VIETNAM\tINDIA"));
    expect(missing(r.grid).filter((m) => m.table === "final")).toHaveLength(25);
  });
  test("employment tables are never taken for family ones, and other text gives nothing", () => {
    const text = bulletinText("2027-02", g, "tabs"), only = text.slice(text.indexOf("FINAL ACTION DATES FOR EMPLOYMENT"), text.indexOf("B.  DATES FOR FILING FAMILY"));
    expect(missing(readBulletin(only).grid)).toHaveLength(50);
    const none = readBulletin("Dear counsel, here is the bulletin.");
    expect(none.month).toBeNull();
    expect(none.problems.length).toBeGreaterThan(2);
  });
  test("unusual cells are pointed out", () => {
    const b: Grid = structuredClone(g), n: Grid = structuredClone(g);
    n.final.F1.ROW = "2009-01-01"; n.final.F4.IN = "2016-05-01"; n.final.F3.MX = "2011-01-01"; n.filing.F2A.CN = "2020-01-01"; n.final.F2B.PH = "current";
    expect(doubts(n, b).map((d) => `${d.category} ${d.column}: ${d.why}`)).toEqual([
      "F1 ROW: This date went back.", "F2B PH: This became Current.", "F3 MX: This has a date again.", "F4 IN: This date moved 26 months in one bulletin.",
      "F2A CN: This is no longer Current.", "F4 IN: This filing date is earlier than the final action date.",
    ]);
    expect(doubts(g, g)).toEqual([]);
  });
  test("months are said in words", () => expect(sayMonth("2027-02")).toBe("February 2027"));
});
