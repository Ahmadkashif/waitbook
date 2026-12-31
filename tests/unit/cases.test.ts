import { describe, expect, test } from "vitest";
import { guessColumns, languages, type Language, readCases, readCategory, readCountry, readCsv, readDate, readLanguage, readPlace, twoWays } from "@/engine/cases";
import { kinds, letter, sample } from "@/engine/letters";
import { categories } from "@/engine/types";

const val = (g: { value: unknown } | { ask: string }) => ("value" in g ? g.value : "ask");
const today = "2027-02-01";

describe("a firm's list", () => {
  test("commas, tabs and semicolons, quotes and line ends", () => {
    expect(readCsv('Client,Note\r\n"Diaz, Ana","said ""yes"""\r\n\r\n')).toEqual([["Client", "Note"], ["Diaz, Ana", 'said "yes"']]);
    expect(readCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(readCsv('\uFEFFa;b\n"x\ny";2')).toEqual([["a", "b"], ["x\ny", "2"]]);
  });
  test("columns are found by name", () => {
    expect(guessColumns(["Beneficiary Name", "Matter #", "Preference Category", "Country of Chargeability", "Priority Date", "AOS or consular process", "Language"])).toEqual({ client: 0, ref: 1, category: 2, country: 3, priority: 4, place: 5, language: 6 });
  });
  test("categories, however they are written", () => {
    expect(["F1", "f2a", "F-2B", "FB4", "2B", "Family 3", "F2-A"].map((s) => val(readCategory(s)))).toEqual(["F1", "F2A", "F2B", "F4", "F2B", "F3", "F2A"]);
    expect(["F2", "IR1", "EB2", "", "F5"].map((s) => val(readCategory(s)))).toEqual(Array(5).fill("ask"));
    for (const c of categories) expect(val(readCategory(c))).toBe(c);
  });
  test("countries: four have their own column, the rest share one, and the doubtful ones are asked about", () => {
    expect(["India", "MEXICO", "México", "Philippines", "China (mainland born)", "Nigeria", "Viet Nam", "Côte d’Ivoire", "El Salvador", "All other countries"].map((s) => val(readCountry(s)))).toEqual(["IN", "MX", "MX", "PH", "CN", "ROW", "ROW", expect.any(String), "ROW", "ROW"]);
    expect(["Hong Kong", "Taiwan", "Macau", "Inda", "", "New Mexico"].map((s) => val(readCountry(s)))).toEqual(Array(6).fill("ask"));
  });
  test("dates follow the order chosen for the file", () => {
    expect(["03/04/2006", "2006-04-03", "3 Apr 2006", "03APR06", "April 3, 2006"].map((s) => val(readDate(s, "day", today)))).toEqual(Array(5).fill("2006-04-03"));
    expect(val(readDate("03/04/2006", "month", today))).toBe("2006-03-04");
    expect(["13/04/2006", "2006-02-30", "soon", "", "2030-01-01", "1950-01-01", "3 Abc 2006"].map((s) => val(readDate(s, "month", today)))).toEqual(Array(7).fill("ask"));
    expect([twoWays(["03/04/2006"]), twoWays(["13/04/2006", "05/05/2006", "2006-03-04"])]).toEqual([true, false]);
  });
  test("place is never guessed from nothing", () => {
    expect(["AOS", "Adjustment in US", "Consular", "NVC", "", "?"].map(readPlace)).toEqual(["inside", "inside", "abroad", "abroad", "unknown", "unknown"]);
    expect(["", "Spanish", "Filipino", "Hindi", "Urdu"].map((s) => val(readLanguage(s)))).toEqual(["en", "es", "tl", "hi", "ask"]);
  });
  test("a row keeps what was written beside each question", () => {
    const [r] = readCases([["Ana", "F2", "Mexico", "x"]], { client: 0, category: 1, country: 2, priority: 3 }, "month", today);
    expect(r).toMatchObject({ client: "Ana", category: null, column: "MX", priority: null, raw: { category: "F2", priority: "x" } });
    expect(r.asks).toHaveLength(2);
  });
});

describe("letters", () => {
  const all = Object.keys(languages) as Language[];
  test.each(all)("every kind in %s is filled in, with nothing left over", (l) => {
    for (const s of sample(l)) {
      expect(s.body, s.kind).not.toMatch(/[{}]|undefined|null|NaN/);
      expect(s.body).toContain("M. Santos");
      expect(s.body).toContain("F4");
      expect(s.body).toContain("21");
      if (l !== "en") expect(s.body).not.toMatch(/Your|March|Please/);
      if (s.kind === "waiting") expect(s.body).toMatch(/5.*3/s); // 5 months, 2 years 3 months
    }
    expect(new Set(sample(l).map((s) => s.body)).size).toBe(kinds.length);
  });
  test("a wait with no far end says more than 11 years, and a range is never invented", () => {
    const f = { client: "A", firm: "B", signer: "C", category: "F4", priority: "2008-01-01", month: "2027-02", cell: "2007-01-01" } as const;
    for (const l of all) expect(letter("waiting", l, { ...f, low: 14, high: null }).body).toMatch(/11/);
    expect(() => letter("waiting", "en", f)).toThrow();
  });
});
