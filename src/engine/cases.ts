import type { Place } from "./check.ts";
import { type Category, type Column, realDate } from "./types.ts";

export const languages = { en: "English", es: "Spanish", tl: "Tagalog", zh: "Chinese (simplified)", hi: "Hindi" } as const;
export type Language = keyof typeof languages;

/** Rows and cells of a CSV, tab or semicolon file, quotes included. */
export function readCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ""), first = t.split(/\r?\n/, 1)[0];
  const sep = ["\t", ";", ","].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; }
    else if (ch === '"' && !cell) quoted = true;
    else if (ch === sep) { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows.filter((r) => r.some(Boolean));
}

export const fields = ["client", "ref", "category", "country", "priority", "place", "language", "child"] as const;
export type FieldName = (typeof fields)[number];
export const fieldName: Record<FieldName, string> = { client: "Client", ref: "File number", category: "Category", country: "Country", priority: "Priority date", place: "In the US or abroad", language: "Language", child: "Child near 21" };
export const required: FieldName[] = ["client", "category", "country", "priority"];
const guesses: [FieldName, RegExp][] = [
  ["priority", /priority|\bpd\b/i], ["category", /categor|preference|class/i], ["country", /country|charge|birth|nationality/i], ["ref", /file|matter|case|ref|number|\bno\b|\bid\b/i],
  ["language", /language|lang/i], ["place", /place|where|location|inside|abroad|process/i], ["child", /child|minor|cspa|21/i], ["client", /client|name|beneficiary|petitioner/i],
];
/** Which column holds what, from the names in the first row. The person can change it. */
export function guessColumns(head: string[]): Partial<Record<FieldName, number>> {
  const out: Partial<Record<FieldName, number>> = {}, used = new Set<number>();
  for (const [f, re] of guesses) { const i = head.findIndex((h, x) => !used.has(x) && re.test(h)); if (i >= 0) { out[f] = i; used.add(i); } }
  return out;
}

export type Got<T> = { value: T } | { ask: string };
export function readCategory(s: string): Got<Category> {
  const x = s.toUpperCase().replace(/[\s._()-]/g, "").replace(/^(FAMILY|FB|FS)/, "F").replace(/PREFERENCE$/, "");
  const m = /^F?(1|2A|2B|3|4)$/.exec(x);
  if (m) return { value: `F${m[1]}` as Category };
  if (/^F?2$/.test(x)) return { ask: "F2 has two lines. Is it F2A or F2B?" };
  if (/^(IR|CR|IMMEDIATE)/.test(x)) return { ask: "Immediate relatives don't wait in this line, so they don't belong in this list." };
  if (/^(EB|E)\d/.test(x)) return { ask: "Employment cases are not covered." };
  return { ask: s ? `"${s}" is not a family category. Use F1, F2A, F2B, F3 or F4.` : "The category is missing." };
}

const known: [Column, string[]][] = [
  ["IN", ["india", "in", "ind"]], ["MX", ["mexico", "méxico", "mx", "mex"]], ["PH", ["philippines", "the philippines", "ph", "phl", "pilipinas"]],
  ["CN", ["china", "cn", "chn", "mainland china", "china (mainland born)", "china mainland born", "china-mainland born", "people's republic of china", "prc"]],
  ["ROW", ["all other countries", "all other", "other", "row", "rest of world", "worldwide", "all chargeability areas", "all chargeability areas except those listed"]],
];
const unsure: Record<string, string> = {
  "hong kong": "Hong Kong", taiwan: "Taiwan", macau: "Macau", macao: "Macau",
};
let world: Set<string> | null = null;
/** Every country name the machine knows, in English. */
function countries(): Set<string> {
  if (world) return world;
  world = new Set(["usa", "ivory coast", "burma", "trinidad", "congo", "czech republic", "turkey", "bosnia", "england", "scotland", "wales", "northern ireland", "cape verde", "swaziland", "macedonia", "myanmar", "trinidad and tobago", "antigua and barbuda", "saint lucia", "st. lucia", "dominican republic", "south korea", "korea", "vietnam", "viet nam"]);
  const names = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
    const code = String.fromCharCode(a, b), n = names.of(code);
    if (n && !["EU", "EZ", "UN", "XA", "XB", "ZZ", "QO"].includes(code)) world.add(n.toLowerCase().replace(/&/g, "and"));
  }
  return world;
}
/** The column a case is charged to. The lawyer picks it: it is not always where the person lives. */
export function readCountry(s: string): Got<Column> {
  const x = s.toLowerCase().trim().replace(/\s+/g, " ").replace(/&/g, "and");
  if (!x) return { ask: "The country is missing." };
  for (const [c, names] of known) if (names.includes(x)) return { value: c };
  if (unsure[x]) return { ask: `Pick the column for ${unsure[x]} yourself. We don't decide which one it is charged to.` };
  if (countries().has(x)) return { value: "ROW" };
  return { ask: `"${s}" is not a country name we know. Pick the column.` };
}

const mon = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export type Order = "month" | "day";
/** A date someone typed. Two-number dates follow the order the person chose for the whole file. */
export function readDate(s: string, order: Order, today: string): Got<string> {
  const x = s.trim(), pad = (n: number | string) => String(n).padStart(2, "0");
  if (!x) return { ask: "The priority date is missing." };
  let d = "", m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(x);
  const century = (y: string) => (y.length === 4 ? y : +y > 60 ? `19${y}` : `20${y}`);
  if (m) d = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  else if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(x))) d = order === "month" ? `${century(m[3])}-${pad(m[1])}-${pad(m[2])}` : `${century(m[3])}-${pad(m[2])}-${pad(m[1])}`;
  else if ((m = /^(\d{1,2})[-\s]?([a-z]{3})[a-z]*\.?[-\s,]*(\d{4}|\d{2})$/i.exec(x))) d = `${century(m[3])}-${pad(mon.indexOf(m[2].toLowerCase()) + 1)}-${pad(m[1])}`;
  else if ((m = /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(x))) d = `${m[3]}-${pad(mon.indexOf(m[1].toLowerCase()) + 1)}-${pad(m[2])}`;
  if (!realDate(d)) return { ask: `"${s}" is not a date we can read.` };
  if (d > today) return { ask: "This priority date is in the future." };
  if (d < "1970-01-01") return { ask: "This priority date is before 1970. Check it." };
  return { value: d };
}
export const readPlace = (s: string): Place => (/abroad|consul|nvc|outside|overseas|\bnot\b|\bnon\b/i.test(s) ? "abroad" : /inside|\bus\b|u\.s|usa|united states|aos|adjust|i-?485/i.test(s) ? "inside" : "unknown");
export function readLanguage(s: string): Got<Language> {
  const x = s.toLowerCase().trim();
  if (!x) return { value: "en" };
  const m = ([["en", /^(en|english)/], ["es", /^(es|spanish|español|espanol)/], ["tl", /^(tl|fil|tagalog|filipino)/], ["zh", /^(zh|chinese|mandarin|simplified)/], ["hi", /^(hi|hindi)/]] as const).find(([, re]) => re.test(x));
  return m ? { value: m[0] } : { ask: `We have no letters in ${s}. Pick another language, or English.` };
}
export const readYes = (s: string) => /^(y|yes|true|1|x|near)/i.test(s.trim());

export type CaseRow = { client: string; ref: string; category: Category | null; column: Column | null; priority: string | null; place: Place; language: Language; child: boolean; asks: string[]; raw: Partial<Record<FieldName, string>> };
export function readCases(rows: string[][], at: Partial<Record<FieldName, number>>, order: Order, today: string): CaseRow[] {
  return rows.map((r) => {
    const raw = Object.fromEntries(fields.map((f) => [f, at[f] === undefined ? "" : (r[at[f]!] ?? "").slice(0, 200)])) as Record<FieldName, string>, asks: string[] = [];
    const take = <T,>(g: Got<T>) => { if ("ask" in g) { asks.push(g.ask); return null; } return g.value; };
    if (!raw.client) asks.push("The client's name is missing.");
    return { client: raw.client, ref: raw.ref, category: take(readCategory(raw.category)), column: take(readCountry(raw.country)), priority: take(readDate(raw.priority, order, today)), place: readPlace(raw.place), language: take(readLanguage(raw.language)) ?? "en", child: readYes(raw.child), asks, raw };
  });
}
/** True when some date in the file could be read either way round. */
export const twoWays = (dates: string[]) => dates.some((s) => { const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}$/.exec(s.trim()); return !!m && +m[1] <= 12 && +m[2] <= 12 && m[1] !== m[2]; });
