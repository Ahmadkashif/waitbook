import { missing, sayMonth } from "@/engine/types";
import { entries, eventName } from "@/product/board";
import { bulletins, doubtsOf, key, onSite } from "@/product/bulletins";
import { Confirm } from "@/product/input";
import type { Handled, Matter } from "@/product/rows";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { sendMail } from "@/server/email";
import { env } from "@/server/env";
import { notFound, Oops } from "@/server/errors";

/** A named person says these are the bulletin's dates. From here on the cases are compared with them. */
export const POST = api(async ({ ws, params, body }) => {
  const { looked } = await body(Confirm), b = bulletins(ws.data).find((x) => x.id === params.id);
  if (!b) throw notFound("That bulletin");
  if (b.confirmed_at) throw new Oops(409, "This bulletin is already confirmed.");
  const left = missing(b.grid).length;
  if (left) throw new Oops(400, `${left} ${left === 1 ? "cell is" : "cells are"} still empty. Fill ${left === 1 ? "it" : "them"} in from the bulletin.`);
  if (!b.sample && !onSite(b.link, "state.gov")) throw new Oops(400, "Add the bulletin's address on state.gov first.");
  const unseen = doubtsOf(bulletins(ws.data), b).filter((d) => !looked.includes(key(d)));
  if (unseen.length) throw new Oops(400, `Look at ${unseen.length === 1 ? "the cell" : `the ${unseen.length} cells`} marked as unusual and tick ${unseen.length === 1 ? "it" : "each one"} first.`);
  ws.data.update("bulletin", b.id, { confirmed_at: new Date().toISOString(), confirmed_by: ws.userName });
  ws.record("bulletin.confirmed", sayMonth(b.month));
  const all = bulletins(ws.data), now = all.find((x) => x.id === b.id)!;
  const hits = entries(ws.data.list<Matter>("matter", { where: { closed: 0 }, limit: 5000 }), now, all, ws.data.list<Handled>("handled", { limit: 1e6 })).filter((l) => l.due && !l.decision), late = hits.filter((l) => l.due!.late).length;
  if (all[0].id === b.id && !ws.sample) {
    const people = db().prepare("select u.email from member m join user u on u.id = m.userId where m.organizationId = ?").all(ws.id) as { email: string }[];
    // No client names: mail is read in more places than the app.
    const text = `${sayMonth(b.month)} Visa Bulletin, confirmed by ${ws.userName}.\n\n${hits.length ? `${hits.length} ${hits.length === 1 ? "case needs" : "cases need"} someone:\n${Object.entries(eventName).map(([k, name]) => [name, hits.filter((l) => l.due!.event === k).length] as const).filter(([, n]) => n).map(([name, n]) => `- ${name}: ${n}`).join("\n")}${late ? `\n\n${late} of them ${late === 1 ? "is" : "are"} from an earlier month, and nobody has written down a decision.` : ""}` : "Nothing changed for any of your cases."}\n\nSee them: ${env.appUrl}/app?month=${b.month}\nThe bulletin: ${b.link}\n`;
    for (const { email } of people) await sendMail({ to: email, subject: `${sayMonth(b.month)} bulletin: ${hits.length} ${hits.length === 1 ? "case needs" : "cases need"} someone`, text });
  }
  return { month: b.month, hits: hits.length };
});
