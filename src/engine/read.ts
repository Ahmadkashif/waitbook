import { type Category, type Cell, categories, type Column, columns, emptyGrid, type Grid, isDate, missing, realDate, type Table, tables } from "./types.ts";

const mon: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
const full = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** One cell as the bulletin writes it: 01JAN08, C or U. Anything else is null, never a guess. */
export function readCell(raw: string): Cell | null {
  const s = raw.trim().toUpperCase().replace(/[.*]+$/, "");
  if (s === "C" || s === "CURRENT") return "current";
  if (s === "U" || s === "UNAVAILABLE" || s === "UNAUTHORIZED") return "unavailable";
  if (isDate(s)) return realDate(s) ? s : null;
  const m = /^(\d{1,2})[- ]?([A-Z]{3})[- ]?(\d{2}|\d{4})$/.exec(s);
  if (!m || !mon[m[2]]) return null;
  const y = m[3].length === 4 ? +m[3] : +m[3] > 60 ? 1900 + +m[3] : 2000 + +m[3];
  const d = `${y}-${String(mon[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return realDate(d) ? d : null;
}

export type Read = { month: string | null; grid: Grid; problems: string[] };

const heads: [Column | "?", RegExp][] = [
  ["ROW", /all\s+charge?ability\s+areas(\s+except\s+(those|as)\s+listed)?/gi], ["CN", /china([\s-]*mainland)?(\s*-?\s*born)?/gi], ["IN", /\bindia\b/gi], ["MX", /\bmexico\b/gi], ["PH", /\bphilippines\b/gi],
  // Columns the family tables have not had. If one turns up, no row can be trusted.
  ["?", /el\s+salvador|guatemala|honduras|vietnam|bangladesh|dominican/gi],
];

/** Reads the family tables out of a whole bulletin, pasted from the web page or from the PDF. */
export function readBulletin(text: string): Read {
  const t = text.replace(/\u00a0|\u200b/g, " ").replace(/[\u2010-\u2015]/g, "-"), grid = emptyGrid(), problems: string[] = [];
  const m = /visa\s+bulletin\s+for\s+([a-z]+)\s+(\d{4})/i.exec(t), at = m ? full.indexOf(m[1].toLowerCase()) : -1;
  const month = at >= 0 ? `${m![2]}-${String(at + 1).padStart(2, "0")}` : null;
  if (!month) problems.push("The month was not in the text. Choose it below.");
  // Every heading that starts a table, so that one table never runs into the next.
  const marks: { at: number; end: number; what: Table | "other" }[] = [];
  const mark = (re: RegExp, what: Table | "other") => { for (const x of t.matchAll(re)) marks.push({ at: x.index, end: x.index + x[0].length, what }); };
  mark(/final\s+action\s+dates\s+for\s+family[\s-]*sponsored\s+preference\s+cases/gi, "final");
  mark(/dates\s+for\s+filing\s+(for\s+)?family[\s-]*sponsored\s+(visa\s+applications|preference\s+cases|applications)/gi, "filing");
  mark(/(final\s+action\s+dates|dates\s+for\s+filing)\s+(for\s+|of\s+)?employment[\s-]*based/gi, "other");
  mark(/diversity\s+immigrant/gi, "other");
  marks.sort((a, b) => a.at - b.at);
  for (const table of tables) {
    const name = table === "final" ? "final action dates" : "dates for filing";
    let got = false;
    marks.forEach((k, i) => {
      if (k.what !== table) return;
      const part = t.slice(k.end, marks.slice(i + 1).find((n) => n.what !== table)?.at ?? t.length);
      const rows = rowsIn(part);
      if (!rows) return;
      if (got) {
        // The heading is also used in running text, but two tables with different dates need a person.
        for (const c of categories) for (const col of columns) if (rows.cells[c]?.[col] !== undefined && rows.cells[c]![col] !== grid[table][c][col]) grid[table][c][col] = null;
        return;
      }
      got = true;
      if (rows.why) problems.push(`${name}: ${rows.why}`);
      for (const c of categories) for (const col of columns) grid[table][c][col] = rows.cells[c]?.[col] ?? null;
    });
    if (!got) problems.push(`The family table of ${name} was not found in the text.`);
  }
  const n = missing(grid).length;
  if (n) problems.push(`${n} ${n === 1 ? "cell" : "cells"} could not be read. Fill ${n === 1 ? "it" : "them"} in from the bulletin.`);
  return { month, grid, problems };
}

function rowsIn(part: string): { cells: Partial<Record<Category, Partial<Record<Column, Cell | null>>>>; why?: string } | null {
  const first = part.search(/(^|\s)F-?1(\s|$)/m);
  if (first < 0 || first > 4000) return null;
  const head = part.slice(0, first), seen: { c: Column | "?"; at: number }[] = [];
  for (const [c, re] of heads) { const all = [...head.matchAll(re)]; if (all.length) seen.push({ c, at: all[all.length - 1].index }); }
  seen.sort((a, b) => a.at - b.at);
  const order = seen.map((s) => s.c);
  if (order.includes("?") || order.length !== columns.length) return { cells: {}, why: order.length ? "the table's columns are not the five we know, so no cell was read." : "the table's column names were not found, so no cell was read." };
  const cells: Partial<Record<Category, Partial<Record<Column, Cell | null>>>> = {};
  const words = part.slice(first).trim().split(/[\s|]+/).slice(0, 80);
  const label = (w: string) => { const x = w.toUpperCase().replace(/^F-/, "F").replace(/^(\d)(ST|ND|RD|TH)$/, ""); return (categories as readonly string[]).includes(x) ? (x as Category) : null; };
  for (let i = 0; i < words.length; i++) {
    const c = label(words[i]);
    if (!c || cells[c]) continue;
    const mine: string[] = [];
    let j = i + 1;
    while (j < words.length && !label(words[j]) && mine.length < 5) mine.push(words[j++]);
    const row: Partial<Record<Column, Cell | null>> = {};
    // A row with too few or too many cells has shifted somewhere: which one is right can't be known.
    const extra = c !== "F4" && j < words.length && !label(words[j]);
    order.forEach((col, x) => { row[col as Column] = mine.length === 5 && !extra ? readCell(mine[x]) : null; });
    cells[c] = row;
  }
  return { cells };
}

export type Doubt = { table: Table; category: Category; column: Column; why: string };
/** Cells that were read but look unusual beside the month before. A person looks at each of them. */
export function doubts(now: Grid, before: Grid | null): Doubt[] {
  const out: Doubt[] = [];
  for (const table of tables) for (const category of categories) for (const column of columns) {
    const a = before?.[table][category][column], b = now[table][category][column];
    const say = (why: string) => out.push({ table, category, column, why });
    if (b === null) continue;
    if (table === "filing") {
      const f = now.final[category][column];
      if (isDate(b) && isDate(f) && b < f) say("This filing date is earlier than the final action date.");
    }
    if (a === null || a === undefined || a === b) continue;
    if (isDate(a) && isDate(b)) {
      const months = (Date.parse(b) - Date.parse(a)) / 864e5 / 30.44;
      if (months < 0) say("This date went back.");
      else if (months > 12) say(`This date moved ${Math.round(months)} months in one bulletin.`);
    } else if (b === "current") say("This became Current.");
    else if (b === "unavailable") say("This became Unavailable.");
    else say(a === "current" ? "This is no longer Current." : "This has a date again.");
  }
  return out;
}
