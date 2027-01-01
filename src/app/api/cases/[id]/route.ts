import { assertCanDelete } from "@/product/finished";
import { CASE } from "@/product/kept";
import { CaseChange } from "@/product/input";
import type { Matter } from "@/product/rows";
import { api } from "@/server/api";
import { today } from "@/server/zone";

const what = "That case";
export const PATCH = api(async ({ ws, params, body }) => {
  const change = await body(CaseChange(today(ws))), old = ws.data.get<Matter>("matter", params.id, what);
  // Fields that were not sent stay as they are, whatever their usual value is.
  const row = ws.data.update<Matter>("matter", old.id, change, what), pick = (m: Matter) => Object.fromEntries(Object.keys(change).map((k) => [k, m[k as keyof Matter]]));
  ws.record(change.closed === undefined ? "case.changed" : row.closed ? "case.closed" : "case.reopened", row.client, pick(old), pick(row));
  return { case: row };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<Matter>("matter", params.id, what);
  assertCanDelete(ws, old, CASE);
  ws.data.remove("matter", old.id);
  ws.record("case.deleted", old.client);
});
