import { letter, wordingVersion } from "@/engine/letters";
import { sayMonth } from "@/engine/types";
import { lineFor } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import { NewLetter } from "@/product/input";
import type { LetterRow, Matter } from "@/product/rows";
import { api } from "@/server/api";
import { notFound, Oops } from "@/server/errors";

export const GET = api(({ ws }) => ({ letters: ws.data.list<LetterRow>("letter", { desc: true, limit: 5000 }) }));

/** Drafts one letter from the bulletin. The firm reads it, changes it and sends it: this app never writes to a client. */
export const POST = api(async ({ ws, body }) => {
  const given = await body(NewLetter), m = ws.data.get<Matter>("matter", given.matter, "That case"), all = confirmed(ws.data), b = all.find((x) => x.month === given.month);
  if (!b) throw notFound("That month's bulletin");
  const line = lineFor(m, b, all), language = given.language ?? m.language;
  if (!line.letter) throw new Oops(409, line.ask === "table" ? "First record which table USCIS named for this month." : "First record whether this person is in the US or abroad.");
  const filing = line.letter === "mayFile" || line.letter === "papers", f = line.forecast;
  const text = letter(line.letter, language, { client: m.client, firm: ws.sample ? "Sample office" : ws.name, signer: ws.userName, category: m.category, priority: m.priority, month: b.month, cell: filing ? line.dates.cell : line.final.cell, ...(f?.kind === "range" ? { low: f.low, high: f.high } : {}) });
  const row = ws.data.insert<LetterRow>("letter", { matter_id: m.id, month: b.month, kind: line.letter, language, version: wordingVersion, ...text, written_by: ws.userName, created_at: new Date().toISOString() });
  ws.record("letter.drafted", m.client, undefined, sayMonth(b.month));
  return { id: row.id };
});
