import { notChecked } from "@/engine/letters";
import { assertCanDelete } from "@/product/finished";
import { LETTER } from "@/product/kept";
import { LetterChange } from "@/product/input";
import type { LetterRow, Matter } from "@/product/rows";
import { checkedBy } from "@/product/wording";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { today } from "@/server/zone";

const what = "That letter";
export const PATCH = api(async ({ ws, params, body }) => {
  const given = await body(LetterChange), old = ws.data.get<LetterRow>("letter", params.id, what), who = ws.data.find<Matter>("matter", old.matter_id)?.client ?? "";
  if ("sent" in given) {
    if (given.sent && checkedBy(ws.data, old.language) === null && !given.aware) throw new Oops(409, `${notChecked(old.language)} Tick the box to say you know.`);
    if (given.sent === !!old.sent_at) return;
    db().transaction(() => {
      if (!given.sent) ws.data.insert("sent_letter", { letter_id: old.id, subject: old.subject, body: old.body, sent_at: old.sent_at, sent_on: old.sent_on, sent_by: old.sent_by ?? "", off_by: ws.userName });
      ws.data.update("letter", old.id, given.sent ? { sent_at: new Date().toISOString(), sent_on: today(ws), sent_by: ws.userName } : { sent_at: null, sent_on: null, sent_by: null });
      ws.record(given.sent ? "letter.sent" : "letter.unsent", who, given.sent ? undefined : { sent_on: old.sent_on, sent_by: old.sent_by });
    })();
    return;
  }
  if (old.sent_at) throw new Oops(409, "This letter is marked as sent. Take the mark off before you change it.");
  ws.data.update("letter", old.id, given);
  ws.record("letter.changed", who, { subject: old.subject, body: old.body }, given);
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<LetterRow>("letter", params.id, what);
  if (old.sent_at) throw new Oops(409, "This letter is marked as sent, so it stays in the record.");
  assertCanDelete(ws, old, LETTER);
  ws.data.remove("letter", old.id);
  ws.record("letter.deleted", ws.data.find<Matter>("matter", old.matter_id)?.client);
});
