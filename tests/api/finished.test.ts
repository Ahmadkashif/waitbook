import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import type { Wording } from "@/product/rows";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { join, type Person, signUp } from "./helpers";
import { addBulletin, confirmBulletin } from "./made-bulletins";
import { newCase } from "./made-cases";

let reader: Person;
vi.mock("@/server/page", () => ({ pageWorkspace: async () => ({ id: reader.ws, name: "Workshop", role: "owner", userId: reader.userId, userName: "Lee", sample: false, data: scoped(reader.ws) }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }), notFound() { throw new Error("not found"); } }));
afterEach(() => { vi.useRealTimers(); });
const team = async () => { const o = await signUp(); return { o, m: await join(o) }; };
const aCase = async (p: Person, name = "Rao") => (await p.ok("POST", "/api/cases", newCase(name, { place: "abroad" }))).case.id as string;
/** A case with one drafted letter from a confirmed bulletin. */
async function drafted(p: Person, month = "2027-05") { const bulletin = await confirmBulletin(p, month), matter = await aCase(p), letter = (await p.ok("POST", "/api/letters", { matter, month })).id as string; return { bulletin, matter, letter }; }
const mark = (p: Person, letter: string, sent: boolean) => p.ok("PATCH", `/api/letters/${letter}`, sent ? { sent, aware: true } : { sent });
const log = (p: Person, action: string) => db().prepare("select before, after, user_name from audit where workspace_id = ? and action = ? order by id desc").get(p.ws, action) as { before: string; after: string | null; user_name: string };
async function refused(m: Person, path: string, why: RegExp) { const r = await m.call("DELETE", path), { error } = await r.json(); expect([path, r.status]).toEqual([path, 403]); expect(error).toMatch(why); expect(error).toMatch(/Only an owner can (delete|remove) it\. Ask person\d+\.$/); }

test("a member can delete an open case with a draft, a draft, and a bulletin nobody confirmed", async () => {
  const { m } = await team(), d = await drafted(m), other = await aCase(m, "Lim"); await m.ok("DELETE", `/api/letters/${d.letter}`); await m.ok("DELETE", `/api/cases/${d.matter}`); await m.ok("DELETE", `/api/cases/${other}`); await m.ok("DELETE", `/api/bulletins/${await addBulletin(m, "2027-06")}`);
});
test("a letter that was marked as sent, and its case, can only be deleted by an owner, also after the mark is taken off", async () => {
  const { o, m } = await team(), d = await drafted(m); await mark(m, d.letter, true); expect((await m.call("DELETE", `/api/letters/${d.letter}`)).status).toBe(409); await refused(m, `/api/cases/${d.matter}`, /^This case was closed, or a letter in it was marked as sent\./);
  await mark(m, d.letter, false); await refused(m, `/api/letters/${d.letter}`, /^This letter was marked as sent\./); await refused(m, `/api/cases/${d.matter}`, /^This case was closed/);
  await o.ok("DELETE", `/api/letters/${d.letter}`); await refused(m, `/api/cases/${d.matter}`, /^This case was closed/); await o.ok("DELETE", `/api/cases/${d.matter}`);
});
test("the words that were marked as sent stay, with who and when, when the letter is changed afterwards", async () => {
  const { o, m } = await team(), d = await drafted(m); await m.ok("PATCH", `/api/letters/${d.letter}`, { subject: "First", body: "The first words" }); await mark(m, d.letter, true); const at = db().prepare("select sent_at, sent_on from letter where id = ?").get(d.letter) as { sent_at: string; sent_on: string };
  await mark(o, d.letter, true); await mark(o, d.letter, false); await m.ok("PATCH", `/api/letters/${d.letter}`, { subject: "Second", body: "Other words" });
  const kept = db().prepare("select subject, body, sent_at, sent_on, sent_by, off_by from sent_letter where letter_id = ?").all(d.letter); expect(kept).toEqual([{ subject: "First", body: "The first words", ...at, sent_by: m.email.split("@")[0], off_by: o.email.split("@")[0] }]);
  await mark(m, d.letter, true); await mark(m, d.letter, false); expect(db().prepare("select body from sent_letter where letter_id = ? order by created_at").all(d.letter)).toEqual([{ body: "The first words" }, { body: "Other words" }]);
});
test("a closed case can only be deleted by an owner, also after it is opened again", async () => {
  const { o, m } = await team(), id = await aCase(m); await m.ok("PATCH", `/api/cases/${id}`, { closed: true }); await refused(m, `/api/cases/${id}`, /^This case was closed/); await m.ok("PATCH", `/api/cases/${id}`, { closed: false }); await refused(m, `/api/cases/${id}`, /^This case was closed/); await o.ok("DELETE", `/api/cases/${id}`);
});
test("a confirmed bulletin can be corrected by a member and removed by an owner", async () => {
  const { o, m } = await team(), id = await confirmBulletin(m, "2027-05"); await refused(m, `/api/bulletins/${id}`, /^This bulletin was confirmed\. You can still correct a cell\./); await m.ok("PATCH", `/api/bulletins/${id}`, { cells: [{ table: "final", category: "F4", column: "IN", cell: "2001-01-01" }] }); await o.ok("DELETE", `/api/bulletins/${id}`);
});
test("the history keeps a language check that is cleared or replaced, with its remark, also when the next one comes by link", async () => {
  const { m } = await team(), w = ((await m.ok("GET", "/api/wording")).wordings as Wording[])[0], path = `/api/wording/${w.id}`, first = { checker: "Asha", verdict: "change", remark: "Line two is too formal" }, speaks = { speaks: true }; await m.ok("POST", path, { ...first, ...speaks });
  await m.ok("POST", path, { checker: "Ravi", verdict: "good", remark: "", ...speaks }); expect(JSON.parse(log(m, "wording.checked").before)).toMatchObject(first); await m.ok("POST", path, { ...first, ...speaks }); await m.ok("DELETE", path); expect(JSON.parse(log(m, "wording.cleared").before)).toMatchObject({ ...first, checked_at: expect.any(String) });
  await m.ok("POST", path, { ...first, ...speaks }); const { link } = await m.ok("POST", "/api/shares", { kind: "wording", id: w.id, do: "make" }), token = (link.url as string).split("/").pop(); expect((await m.post(`/api/shared/${token}`, { checker: "Mina", verdict: "good", remark: "", ...speaks })).status).toBe(200); expect(log(m, "wording.checked").user_name).toBe("Mina (by link)"); expect(JSON.parse(log(m, "wording.checked").before)).toMatchObject(first);
});
test("the history keeps the USCIS page that was recorded before", async () => {
  const { m } = await team(), id = await confirmBulletin(m, "2027-05", undefined, "final"); await m.ok("POST", `/api/bulletins/${id}/uscis`, { uscis: null, link: "" }); expect(log(m, "bulletin.uscis").before).toMatch(/recorded by person\d+ from https:\/\/www\.uscis\.gov\/visa-bulletin-charts$/);
});
test("records from before this change get the mark too", async () => {
  const { m } = await team(), d = await drafted(m), closed = await aCase(m, "Old"), free = await aCase(m, "Free"); await mark(m, d.letter, true); await m.ok("PATCH", `/api/cases/${closed}`, { closed: true });
  const q = db(); for (const t of ["letter_sent", "letter_added", "matter_closed", "bulletin_confirmed", "bulletin_added"]) q.exec(`drop trigger ${t}`); q.exec("drop table sent_letter"); for (const t of ["matter", "letter", "bulletin"]) q.exec(`alter table ${t} drop column finished_at`); q.exec(readFileSync("migrations/0102_finished.sql", "utf8"));
  for (const id of [d.matter, closed]) await refused(m, `/api/cases/${id}`, /^This case was closed/); await refused(m, `/api/bulletins/${d.bulletin}`, /^This bulletin was confirmed/); await m.ok("DELETE", `/api/cases/${free}`);
});
test("the page gives the days of an earlier sent mark in the office's own time zone", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-05-15T01:00:00Z") }); const { o } = await team(); reader = o; await o.ok("PUT", "/api/workspace/zone", { zone: "America/New_York" }); const d = await drafted(o); await mark(o, d.letter, true); await mark(o, d.letter, false);
  // The database stamps this row with the real clock, so give it the same evening.
  db().prepare("update sent_letter set created_at = '2027-05-15T01:05:00.000Z' where letter_id = ?").run(d.letter);
  const html = renderToStaticMarkup(await ((await import("@/app/app/letters/[id]/page")).default as unknown as (x: object) => Promise<ReactElement>)({ params: Promise.resolve({ id: d.letter }) })), part = html.slice(html.indexOf("Marked as sent before"));
  expect(part).toMatch(/May 14, 2027, by person\d+/); expect(part).toContain("took the mark off on May 14, 2027."); expect(part).not.toContain("May 15");
});
