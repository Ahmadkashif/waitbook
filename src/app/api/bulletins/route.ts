import { readBulletin } from "@/engine/read";
import { emptyGrid, sayMonth } from "@/engine/types";
import { officialLink, thisMonth } from "@/product/bulletins";
import { NewBulletin } from "@/product/input";
import type { BulletinRow } from "@/product/rows";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(({ ws }) => ({ bulletins: ws.data.list<BulletinRow>("bulletin", { order: "month", desc: true }) }));

/** Starts a month from pasted text, or empty to be typed in. Nothing is compared until a person confirms it. */
export const POST = api(async ({ ws, body }) => {
  const given = await body(NewBulletin), read = "text" in given ? readBulletin(given.text) : { month: given.month, grid: emptyGrid(), problems: [] };
  if ("text" in given && read.problems.filter((p) => /was not found/.test(p)).length === 2) throw new Oops(400, "We found no family tables in that text. Open the bulletin, select the whole page, copy it and paste it here.");
  const have = new Set(ws.data.list<BulletinRow>("bulletin").map((b) => b.month));
  // Without a month in the text the person sets it on the next page. Start from one that is free.
  let month = read.month ?? thisMonth(ws);
  if (read.month && have.has(month)) throw new Oops(409, `${sayMonth(month)} is already here. Open it to correct a cell, or remove it first.`);
  while (have.has(month)) month = `${+month.slice(0, 4) + 1}${month.slice(4)}`;
  const row = ws.data.insert<BulletinRow>("bulletin", { month, grid: read.grid, link: officialLink(month), created_at: new Date().toISOString() });
  ws.record("bulletin.read", sayMonth(month));
  return { id: row.id, month: read.month, problems: read.problems };
});
