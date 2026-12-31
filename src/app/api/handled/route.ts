import { sayMonth } from "@/engine/types";
import { Handle } from "@/product/input";
import type { Handled, Matter } from "@/product/rows";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

/** A named person says what they decided for a case this month, or takes it back. */
export const POST = api(async ({ ws, body }) => {
  const { matter, month, what, undo } = await body(Handle), m = ws.data.get<Matter>("matter", matter, "That case"), old = ws.data.list<Handled>("handled", { where: { matter_id: m.id, month } })[0];
  if (undo) { if (old) { ws.data.remove("handled", old.id); ws.record("case.unhandled", m.client, old.what, sayMonth(month)); } return; }
  if (!what) throw new Oops(400, "Write what you decided, in a few words.");
  if (old) ws.data.update("handled", old.id, { what, by_name: ws.userName });
  else ws.data.insert("handled", { matter_id: m.id, month, what, by_name: ws.userName });
  ws.record("case.handled", m.client, old?.what, `${sayMonth(month)}: ${what}`);
});
