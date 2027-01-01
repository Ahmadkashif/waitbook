import { NewCase } from "@/product/input";
import type { Matter } from "@/product/rows";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";
import { today } from "@/server/zone";

export const GET = api(({ ws }) => ({ cases: ws.data.list<Matter>("matter", { order: "client", limit: 5000 }) }));

export const POST = api(async ({ ws, body }) => {
  const given = await body(NewCase(today(ws)));
  assertRoom(ws.id, "cases");
  const row = ws.data.insert<Matter>("matter", given);
  ws.record("case.added", row.client);
  return { case: row };
});
