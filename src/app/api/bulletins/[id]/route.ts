import { type Grid, missing, sayMonth } from "@/engine/types";
import { onSite, officialLink, open } from "@/product/bulletins";
import { assertCanDelete } from "@/product/finished";
import { BULLETIN } from "@/product/kept";
import { Cells } from "@/product/input";
import type { BulletinRow } from "@/product/rows";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

const what = "That bulletin";
/** Corrects cells, the month or the link. */
export const PATCH = api(async ({ ws, params, body }) => {
  const given = await body(Cells), old = open(ws.data.get<BulletinRow>("bulletin", params.id, what)), grid: Grid = structuredClone(old.grid), changed: string[] = [];
  for (const c of given.cells ?? []) {
    const was = grid[c.table][c.category][c.column];
    if (was === c.cell) continue;
    changed.push(`${c.table} ${c.category} ${c.column}: ${was ?? "not read"} to ${c.cell ?? "not read"}`);
    grid[c.table][c.category][c.column] = c.cell;
  }
  if (old.confirmed_at && missing(grid).length) throw new Oops(400, "A confirmed bulletin can't have an empty cell.");
  const month = given.month ?? old.month;
  if (month !== old.month) {
    if (old.confirmed_at) throw new Oops(409, "The month of a confirmed bulletin can't be changed. Remove it and paste the right one.");
    if (ws.data.list("bulletin", { where: { month } }).length) throw new Oops(409, `${sayMonth(month)} is already here.`);
  }
  const link = given.link ?? (month !== old.month && old.link === officialLink(old.month) ? officialLink(month) : old.link);
  if (given.link !== undefined && !onSite(link, "state.gov")) throw new Oops(400, "Give the address of the bulletin on state.gov, starting with https.");
  ws.data.update("bulletin", old.id, { grid, month, link });
  if (changed.length || month !== old.month || link !== old.link) ws.record("bulletin.corrected", sayMonth(month), undefined, [...changed, ...(month !== old.month ? [`month was ${sayMonth(old.month)}`] : []), ...(link !== old.link ? ["link changed"] : [])].join("; "));
  return { left: missing(grid).length };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<BulletinRow>("bulletin", params.id, what);
  assertCanDelete(ws, old, `${BULLETIN} You can still correct a cell.`, "remove it");
  ws.data.remove("bulletin", old.id);
  ws.record("bulletin.removed", sayMonth(old.month));
});
