import { dateIn, notChecked } from "@/engine/letters";
import { docx } from "@/product/docx";
import type { LetterRow, Matter } from "@/product/rows";
import { checkedBy } from "@/product/wording";
import { api, download } from "@/server/api";
import { today } from "@/server/zone";

export const GET = api(({ ws, params }) => {
  const l = ws.data.get<LetterRow>("letter", params.id, "That letter"), m = ws.data.get<Matter>("matter", l.matter_id);
  const notice = [ws.sample ? "Sample letter. The client and the dates are made up." : "", checkedBy(ws.data, l.language) === null ? `${notChecked(l.language)} Take this note out before you send the letter.` : ""].filter(Boolean).join(" ");
  return download(docx({ ...l, notice: notice || undefined, date: dateIn(l.sent_on ?? today(ws), l.language) }), `Letter ${m.client} ${l.month}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
});
