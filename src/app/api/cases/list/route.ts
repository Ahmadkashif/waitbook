import { CaseList } from "@/product/input";
import type { Matter } from "@/product/rows";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { assertRoom } from "@/server/plans";
import { today } from "@/server/zone";

/** Adds a whole list, or none of it. A case that is already there with the same name, line and date is left alone. */
export const POST = api(async ({ ws, body }) => {
  const { cases } = await body(CaseList(today(ws))), same = (c: { client: string; ref: string; category: string; column_code: string; priority: string }) => [c.client.toLowerCase(), c.ref, c.category, c.column_code, c.priority].join("|");
  const have = new Set(ws.data.list<Matter>("matter", { limit: 5000 }).map(same)), fresh = cases.filter((c) => { const k = same(c); if (have.has(k)) return false; have.add(k); return true; });
  if (fresh.length) assertRoom(ws.id, "cases", { adding: fresh.length });
  db().transaction(() => { for (const c of fresh) ws.data.insert("matter", c); if (fresh.length) ws.record("case.list", `${fresh.length} added`); })();
  return { added: fresh.length, already: cases.length - fresh.length };
});
