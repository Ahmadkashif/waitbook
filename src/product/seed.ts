import type { Language } from "../engine/cases.ts";
import type { Place } from "../engine/check.ts";
import { letter, wordingVersion } from "../engine/letters.ts";
import { type Category, type Cell, type Column, columns, emptyGrid, type Grid, sayMonth, type Table } from "../engine/types.ts";
import { record } from "../server/audit.ts";
import type { Scoped } from "../server/scoped.ts";
import { lineFor } from "./board.ts";
import { confirmed, uscisPage } from "./bulletins.ts";
import type { Matter } from "./rows.ts";
import { dayOf } from "../server/zone.ts";

export const sampleMonths = ["2026-11", "2026-12", "2027-01", "2027-02"] as const;
type Run = [Cell, Cell, Cell, Cell | null];
const C = "current", U = "unavailable";
/** Made-up dates for four months. "ROW" also fills China and India unless they have their own line. */
const dates: Record<Table, Record<Category, Partial<Record<Column, Run>>>> = {
  final: {
    F1: { ROW: ["2020-09-01", "2020-10-15", "2020-12-08", "2021-02-01"], MX: ["2008-07-01", "2008-08-15", "2008-08-15", "2008-10-01"], PH: ["2013-08-15", "2013-09-22", "2013-07-01", "2013-07-01"] },
    F2A: { ROW: ["2026-06-01", "2026-08-01", "2026-10-01", "2026-11-15"], MX: ["2026-02-01", "2026-04-01", "2026-06-01", "2026-06-01"], PH: ["2026-06-01", "2026-08-01", "2026-10-01", "2026-11-15"] },
    F2B: { ROW: ["2020-03-15", "2020-05-01", "2020-07-01", "2020-08-08"], MX: ["2010-03-01", "2010-03-01", "2010-05-01", "2010-05-15"], PH: ["2013-08-01", "2013-08-01", "2013-09-01", "2013-09-15"] },
    F3: { ROW: ["2015-06-01", "2015-08-01", "2015-09-15", "2015-11-01"], MX: ["2002-05-01", "2002-05-22", "2002-07-01", null], PH: ["2006-05-01", "2006-06-15", U, "2006-06-15"] },
    F4: { ROW: ["2012-07-01", "2012-08-08", "2012-10-01", "2012-11-01"], IN: ["2006-12-01", "2006-12-01", "2007-01-15", "2007-02-08"], MX: ["2001-04-08", "2001-04-08", "2001-04-08", "2001-04-22"], PH: ["2008-12-01", "2009-01-15", "2009-04-01", "2009-05-01"] },
  },
  filing: {
    F1: { ROW: ["2021-01-01", "2021-02-01", "2021-02-01", "2021-03-01"], MX: ["2009-04-01", "2009-05-01", "2009-06-01", "2009-06-01"], PH: ["2015-04-22", "2015-04-22", "2015-04-22", "2015-04-22"] },
    F2A: { ROW: [C, C, C, C], MX: [C, C, C, C], PH: [C, C, C, C] },
    F2B: { ROW: ["2020-07-01", "2020-08-01", "2020-09-01", "2020-10-01"], MX: ["2011-04-01", "2011-05-01", "2011-06-22", "2011-06-22"], PH: ["2014-10-01", "2014-12-01", "2015-01-01", "2015-01-01"] },
    F3: { ROW: ["2015-09-01", "2015-10-01", "2015-11-01", "2016-01-01"], MX: ["2003-05-01", "2003-06-15", "2003-07-15", "2003-07-15"], PH: ["2006-12-01", "2007-01-01", "2007-01-01", "2007-01-01"] },
    F4: { ROW: ["2012-09-15", "2012-10-15", "2012-11-01", "2012-12-01"], IN: ["2007-06-01", "2007-08-15", "2007-08-15", "2007-08-15"], MX: ["2001-04-30", "2001-04-30", "2001-04-30", "2001-04-30"], PH: ["2009-09-01", "2009-10-15", "2009-11-15", "2010-01-01"] },
  },
};
export function sampleGrid(i: number): Grid {
  const g = emptyGrid();
  for (const t of ["final", "filing"] as const) for (const c of Object.keys(dates[t]) as Category[]) for (const k of columns) g[t][c][k] = (dates[t][c][k] ?? dates[t][c].ROW)![i];
  return g;
}

/** Client, file, category, column, priority date, place, language, child near 21, note. */
const people: [string, string, Category, Column, string, Place, Language, boolean?, string?][] = [
  ["Rosa Delgado", "24-0117", "F2B", "MX", "2010-04-12", "inside", "es", false, "Sister of Mateo Delgado. Works nights, call after 3."],
  ["Mateo Delgado", "24-0118", "F2B", "MX", "2011-06-02", "inside", "es"],
  ["Arjun Mehta", "19-0342", "F4", "IN", "2009-03-17", "abroad", "hi", true],
  ["Kavita Rao", "18-0090", "F4", "IN", "2007-01-08", "abroad", "en"],
  ["Sunil Bhatt", "21-0204", "F4", "IN", "2008-10-30", "abroad", "hi"],
  ["Liwayway Cruz", "17-0061", "F1", "PH", "2013-08-30", "abroad", "tl"],
  ["Benigno Reyes", "17-0075", "F3", "PH", "2006-05-20", "abroad", "tl", true, "Daughter turns 21 in the spring."],
  ["Corazon Ilagan", "22-0310", "F4", "PH", "2009-02-11", "abroad", "tl"],
  ["Danilo Ocampo", "22-0311", "F4", "PH", "2010-07-06", "abroad", "tl"],
  ["Chen Meiling", "20-0158", "F4", "CN", "2012-09-04", "abroad", "zh"],
  ["Wu Jianhong", "20-0159", "F4", "CN", "2014-02-19", "abroad", "zh"],
  ["Lin Yating", "23-0027", "F1", "CN", "2020-11-20", "inside", "zh"],
  ["Samuel Okafor", "23-0212", "F1", "ROW", "2021-01-12", "inside", "en"],
  ["Grace Mensah", "23-0240", "F1", "ROW", "2021-01-25", "unknown", "en"],
  ["Ana Lucía Paredes", "24-0009", "F2A", "ROW", "2026-09-09", "inside", "es"],
  ["Joaquín Soto", "24-0310", "F2A", "MX", "2026-07-21", "inside", "es"],
  ["Tadesse Bekele", "19-0275", "F3", "ROW", "2015-10-12", "inside", "en", true],
  ["Hanna Kowalska", "19-0276", "F3", "ROW", "2017-05-03", "abroad", "en"],
  ["Ignacio Fuentes", "12-0044", "F4", "MX", "2002-11-25", "abroad", "es"],
  ["Pilar Ochoa", "12-0051", "F3", "MX", "2002-06-14", "abroad", "es"],
  ["Farid Rahimi", "21-0133", "F2B", "ROW", "2020-08-19", "inside", "en"],
  ["Nadia Haddad", "21-0140", "F2B", "ROW", "2021-09-30", "inside", "en"],
  ["Oluwaseun Adeyemi", "20-0301", "F4", "ROW", "2012-10-20", "inside", "en"],
  ["Milan Petrov", "20-0322", "F4", "ROW", "2013-12-02", "abroad", "en"],
  ["Teresa Villanueva", "16-0018", "F1", "MX", "2009-05-19", "inside", "es"],
  ["Emilio Navarro", "16-0020", "F1", "MX", "2010-08-08", "abroad", "es"],
];

/** Fills a sample workspace. Every name, file number and date is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString(), who = "Dana Whitfield (sample)", log = (...a: [string, string, unknown?, unknown?]) => record({ workspaceId: id, userId: null, userName: who }, ...a);
  for (const [client, ref, category, column_code, priority, place, language, child = false, note = ""] of people) data.insert("matter", { client, ref, category, column_code, priority, place, language, child, note, created_at: day(120) });
  log("case.list", `${people.length} added`);
  const uscis: (Table | null)[] = ["filing", "final", "filing", null];
  sampleMonths.forEach((month, i) => {
    const done = i < 3, at = day([75, 45, 14, 1][i]);
    data.insert("bulletin", { month, grid: sampleGrid(i), link: "", sample: true, confirmed_at: done ? at : null, confirmed_by: done ? who : null, uscis: uscis[i], uscis_link: uscis[i] ? uscisPage : "", uscis_by: uscis[i] ? who : null, created_at: at });
    log(done ? "bulletin.confirmed" : "bulletin.read", sayMonth(month));
  });
  for (const [language, verdict, checker, remark] of [["es", "good", "Elena Ruiz (sample)", ""], ["tl", "change", "Jun Santiago (sample)", "“Pila” is fine for a line of people. For the bulletin I would say “kategorya” in the second paragraph."]] as const)
    { data.insert("wording", { language, version: wordingVersion, verdict, checker, remark, checked_at: day(40) }); log("wording.checked", language === "es" ? "Spanish" : "Tagalog", undefined, `${checker}: ${verdict}`); }
  const all = confirmed(data), cases = data.list<Matter>("matter", { limit: 100 }), find = (name: string) => cases.find((c) => c.client === name)!;
  const write = (name: string, month: string, sent: number | null) => {
    const m = find(name), l = lineFor(m, all.find((b) => b.month === month)!, all), f = l.forecast, filing = l.letter === "mayFile" || l.letter === "papers";
    const text = letter(l.letter!, m.language, { client: m.client, firm: "Sample office", signer: who, category: m.category, priority: m.priority, month, cell: filing ? l.dates.cell : l.final.cell, ...(f?.kind === "range" ? { low: f.low, high: f.high } : {}) });
    data.insert("letter", { matter_id: m.id, month, kind: l.letter, language: m.language, version: wordingVersion, ...text, written_by: who, sent_at: sent === null ? null : day(sent), sent_on: sent === null ? null : dayOf({ id }, day(sent)), sent_by: sent === null ? null : who, created_at: day(sent ?? 2) });
    log(sent === null ? "letter.drafted" : "letter.sent", m.client);
  };
  write("Kavita Rao", "2027-01", 12);
  write("Rosa Delgado", "2027-01", 11);
  write("Liwayway Cruz", "2027-01", null);
  write("Arjun Mehta", "2027-01", null);
  write("Lin Yating", "2027-01", null);
  write("Wu Jianhong", "2026-12", 40);
  for (const [name, what, month, ago] of [["Grace Mensah", "Wrote to ask whether she is in the US.", "2026-12", 43], ["Kavita Rao", "Called. Papers go to the consulate this week.", "2027-01", 11], ["Rosa Delgado", "Meeting booked. Medical exam first, then file.", "2027-01", 11]] as const) {
    data.insert("handled", { matter_id: find(name).id, month, what, by_name: who, created_at: day(ago) });
    log("case.handled", name, undefined, what);
  }
}
