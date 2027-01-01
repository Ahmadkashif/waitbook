import { notChecked } from "@/engine/letters";
import { LetterChange } from "@/product/input";
import type { LetterRow, Matter } from "@/product/rows";
import { checkedBy } from "@/product/wording";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { today } from "@/server/zone";

const what = "That letter";
export const PATCH = api(async ({ ws, params, body }) => {
  const given = await body(LetterChange), old = ws.data.get<LetterRow>("letter", params.id, what), who = ws.data.find<Matter>("matter", old.matter_id)?.client ?? "";
  if ("sent" in given) {
    if (given.sent && checkedBy(ws.data, old.language) === null && !given.aware) throw new Oops(409, `${notChecked(old.language)} Tick the box to say you know.`);
    ws.data.update("letter", old.id, given.sent ? { sent_at: new Date().toISOString(), sent_on: today(ws), sent_by: ws.userName } : { sent_at: null, sent_on: null, sent_by: null });
    ws.record(given.sent ? "letter.sent" : "letter.unsent", who);
    return;
  }
  if (old.sent_at) throw new Oops(409, "This letter is marked as sent. Take the mark off before you change it.");
  ws.data.update("letter", old.id, given);
  ws.record("letter.changed", who, { subject: old.subject, body: old.body }, given);
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<LetterRow>("letter", params.id, what);
  if (old.sent_at) throw new Oops(409, "This letter is marked as sent, so it stays in the record.");
  ws.data.remove("letter", old.id);
  ws.record("letter.deleted", ws.data.find<Matter>("matter", old.matter_id)?.client);
});
