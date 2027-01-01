import type { Doubt } from "../engine/read.ts";
import { doubts } from "../engine/read.ts";
import { type Grid, monthNo, monthOf } from "../engine/types.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";
import type { Bulletin, BulletinRow } from "./rows.ts";

export const open = (r: BulletinRow): Bulletin => ({ ...r, grid: JSON.parse(r.grid) as Grid });
export const bulletins = (data: Scoped) => data.list<BulletinRow>("bulletin", { order: "month", desc: true, limit: 1000 }).map(open);
export const confirmed = (data: Scoped) => bulletins(data).filter((b) => b.confirmed_at);
/** The last confirmed month before this one, which may be older than the month before. */
export const before = (all: Bulletin[], month: string) => all.find((b) => b.confirmed_at && b.month < month) ?? null;
export const key = (d: { table: string; category: string; column: string }) => `${d.table} ${d.category} ${d.column}`;
export const doubtsOf = (all: Bulletin[], b: Bulletin): Doubt[] => doubts(b.grid, before(all, b.month)?.grid ?? null);

const names = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** Where the State Department has put each month's bulletin. The person opens it before confirming: we can't. */
export function officialLink(month: string) {
  const m = +month.slice(5, 7), y = +month.slice(0, 4);
  return `https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/${m >= 10 ? y + 1 : y}/visa-bulletin-for-${names[m - 1]}-${y}.html`;
}
export const officialIndex = "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html";
export const uscisPage = "https://www.uscis.gov/green-card/green-card-processes-and-procedures/visa-availability-priority-dates/adjustment-of-status-filing-charts-from-the-visa-bulletin";
/** Only an https page on the agency's own site counts as the source. */
export function onSite(link: string, site: string) {
  try { const u = new URL(link); return u.protocol === "https:" && !u.username && (u.hostname === site || u.hostname.endsWith(`.${site}`)); } catch { return false; }
}
export const nextMonth = (m: string) => monthOf(monthNo(m) + 1);
/** The month it is now for this office. */
export const thisMonth = (ws: { id: string }) => today(ws).slice(0, 7);
