import { strFromU8, unzipSync } from "fflate";
import { describe, expect, test } from "vitest";
import { figures } from "@/engine/figures";
import type { Cell, Grid } from "@/engine/types";
import { lineFor } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { LetterRow, Matter } from "@/product/rows";
import { sampleGrid } from "@/product/seed";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { Browser, lastMail, type Person, signUp } from "./helpers";
import { newCase } from "./made-cases";
import { addBulletin, confirmBulletin, plain } from "./made-bulletins";
import { bulletinText } from "../unit/made";

const with_ = (change: (g: Grid) => void) => { const g = plain(); change(g); return g; };
const board = (p: Person, month: string) => { const d = scoped(p.ws), all = confirmed(d); return d.list<Matter>("matter", { order: "client" }).map((m) => lineFor(m, all.find((b) => b.month === month)!, all)); };

test("F4 India, March 15, 2006, over six made-up months: each alert in its month and no other", async () => {
  const p = await signUp("Seven Months Law");
  await p.ok("POST", "/api/cases", newCase("M.", { priority: "2006-03-15", place: "abroad" }));
  const months: [string, Cell, string | null][] = [["2027-05", "2006-03-01", null], ["2027-06", "2006-03-15", null], ["2027-07", "2006-03-22", "reached"], ["2027-08", "2006-03-01", "back"], ["2027-09", "unavailable", "stopped"], ["2027-10", "current", "opened"]];
  for (const [month, cell, event] of months) {
    // The filing table stays behind, so that only the final table speaks.
    await confirmBulletin(p, month, with_((g) => { g.final.F4.IN = cell; g.filing.F4.IN = "2006-01-01"; }));
    expect([month, board(p, month)[0].event]).toEqual([month, event]);
    expect(lastMail(p.email)!.subject).toMatch(event ? /: 1 case needs someone/ : /: 0 cases need/);
    expect(lastMail(p.email)!.body).not.toContain("M.\n");
  }
});

test("F2B Mexico, January 10, 2005: what the filing table means depends on the place and on what USCIS said", async () => {
  const p = await signUp(), g = with_((x) => { x.final.F2B.MX = "2004-12-01"; x.filing.F2B.MX = "2005-02-01"; });
  const { case: c } = await p.ok("POST", "/api/cases", newCase("L.", { category: "F2B", column_code: "MX", priority: "2005-01-10" }));
  const id = await confirmBulletin(p, "2027-05", g), line = () => board(p, "2027-05")[0], ask = () => p.post("/api/letters", { matter: c.id, month: "2027-05" });
  expect(line()).toMatchObject({ filing: "askPlace", letter: null });
  expect((await ask()).status).toBe(409);
  await p.ok("PATCH", `/api/cases/${c.id}`, { place: "inside" });
  expect(line()).toMatchObject({ filing: "askTable", letter: null });
  expect((await ask()).status).toBe(409);
  // The page on uscis.gov has to be given, and only that site counts.
  for (const link of ["", "https://uscis.gov.example.com/x", "http://www.uscis.gov/x", "https://notuscis.gov/"]) expect((await p.post(`/api/bulletins/${id}/uscis`, { uscis: "filing", link })).status).toBe(400);
  await p.ok("POST", `/api/bulletins/${id}/uscis`, { uscis: "filing", link: "https://www.uscis.gov/charts" });
  expect(line()).toMatchObject({ filing: "canFile", letter: "mayFile", event: "file" });
  const { id: l } = await (await ask()).json() as { id: string };
  expect((db().prepare("select body from letter where id = ?").get(l) as { body: string }).body).toMatch(/table for filing.*can't be approved/s);
  await p.ok("POST", `/api/bulletins/${id}/uscis`, { uscis: "final", link: "https://www.uscis.gov/charts" });
  expect(line()).toMatchObject({ filing: "notByUscis", event: null });
  await p.ok("PATCH", `/api/cases/${c.id}`, { place: "abroad" });
  expect(line()).toMatchObject({ filing: "abroadPapers", letter: "papers" });
  // Next month USCIS names the final table: a person inside the US can no longer file.
  await p.ok("PATCH", `/api/cases/${c.id}`, { place: "inside" });
  await p.ok("POST", `/api/bulletins/${id}/uscis`, { uscis: "filing", link: "https://www.uscis.gov/charts" });
  await confirmBulletin(p, "2027-06", g, "final");
  expect(board(p, "2027-06")[0].event).toBe("fileBack");
});

describe("pasting a bulletin", () => {
  test("a cell that can't be read stops the month until a person fills it in", async () => {
    const p = await signUp(), text = bulletinText("2027-05", plain()).replace("15OCT20", "l5OCT2O");
    const { id, problems } = await p.ok("POST", "/api/bulletins", { text });
    expect(problems.join()).toContain("1 cell could not be read");
    const refused = await p.post(`/api/bulletins/${id}/confirm`, { looked: [] });
    expect([refused.status, (await refused.json()).error]).toEqual([400, expect.stringContaining("1 cell is still empty")]);
    expect((await p.ok("PATCH", `/api/bulletins/${id}`, { cells: [{ table: "final", category: "F1", column: "ROW", cell: "2020-10-15" }] })).left).toBe(0);
    await p.ok("POST", `/api/bulletins/${id}/confirm`, { looked: [] });
    expect((await p.post(`/api/bulletins/${id}/confirm`, { looked: [] })).status).toBe(409);
    // A confirmed month can be corrected, but not emptied.
    expect((await p.call("PATCH", `/api/bulletins/${id}`, { cells: [{ table: "final", category: "F1", column: "ROW", cell: null }] })).status).toBe(400);
    expect((await p.call("PATCH", `/api/bulletins/${id}`, { month: "2027-06" })).status).toBe(409);
    await p.ok("PATCH", `/api/bulletins/${id}`, { cells: [{ table: "final", category: "F1", column: "ROW", cell: "2020-10-22" }] });
    expect((db().prepare("select after from audit where workspace_id = ? and action = 'bulletin.corrected' order by id desc").get(p.ws) as { after: string }).after).toBe("final F1 ROW: 2020-10-15 to 2020-10-22");
  });
  test("unusual cells have to be looked at one by one", async () => {
    const p = await signUp();
    await confirmBulletin(p, "2027-05");
    const id = await addBulletin(p, "2027-06", with_((g) => { g.final.F3.MX = "2001-01-01"; }));
    expect((await (await p.post(`/api/bulletins/${id}/confirm`, { looked: [] })).json()).error).toMatch(/marked as unusual/);
    await p.ok("POST", `/api/bulletins/${id}/confirm`, { looked: ["final F3 MX"] });
  });
  test("other text, a second copy, a wrong link and an unknown month", async () => {
    const p = await signUp();
    expect((await p.post("/api/bulletins", { text: "Good morning" })).status).toBe(400);
    const id = await addBulletin(p, "2027-05");
    expect((await p.post("/api/bulletins", { text: bulletinText("2027-05", plain()) })).status).toBe(409);
    expect((await p.call("PATCH", `/api/bulletins/${id}`, { link: "https://example.com/bulletin" })).status).toBe(400);
    const typed = await p.ok("POST", "/api/bulletins", { month: "2027-07" });
    expect((await p.call("PATCH", `/api/bulletins/${typed.id}`, { month: "2027-05" })).status).toBe(409);
    expect((await p.post("/api/bulletins", { month: "2027-13" })).status).toBe(400);
    const no = await p.ok("POST", "/api/bulletins", { text: bulletinText("2027-08", plain()).replace("Visa Bulletin For August 2027", "") });
    expect(no.month).toBeNull();
    await p.ok("DELETE", `/api/bulletins/${id}`);
  });
});

describe("cases", () => {
  test("a list is added once, whole or not at all, and within the plan", async () => {
    const p = await signUp(), cases = Array.from({ length: 30 }, (_, i) => newCase(`Client ${i}`));
    expect(await p.ok("POST", "/api/cases/list", { cases: [...cases, cases[0]] })).toEqual({ added: 30, already: 1 });
    expect(await p.ok("POST", "/api/cases/list", { cases })).toEqual({ added: 0, already: 30 });
    expect((await p.post("/api/cases/list", { cases: [newCase("Fine"), newCase("Bad", { priority: "2009-02-30" })] })).status).toBe(400);
    expect((await p.post("/api/cases/list", { cases: Array.from({ length: 471 }, (_, i) => newCase(`More ${i}`)) })).status).toBe(402);
    expect((await p.ok("GET", "/api/cases")).cases).toHaveLength(30);
  });
  test("a change to one field leaves the others alone", async () => {
    const p = await signUp(), { case: c } = await p.ok("POST", "/api/cases", newCase("A", { place: "abroad", language: "hi", child: true, note: "Call first" }));
    const { case: d } = await p.ok("PATCH", `/api/cases/${c.id}`, { ref: "7" });
    expect(d).toMatchObject({ place: "abroad", language: "hi", child: 1, note: "Call first", ref: "7" });
  });
  test("bad dates and lines are refused", async () => {
    const p = await signUp();
    for (const bad of [{ priority: "2999-01-01" }, { priority: "" }, { priority: "1950-01-01" }, { category: "EB2" }, { column_code: "FR" }, { client: "  " }]) expect([bad, (await p.post("/api/cases", newCase("A", bad))).status]).toEqual([bad, 400]);
  });
  test("a decision has a name and can be taken back", async () => {
    const p = await signUp(), { case: c } = await p.ok("POST", "/api/cases", newCase("A"));
    expect((await p.post("/api/handled", { matter: c.id, month: "2027-05", what: " " })).status).toBe(400);
    for (const what of ["Called", "Called again"]) await p.ok("POST", "/api/handled", { matter: c.id, month: "2027-05", what });
    expect(db().prepare("select what, by_name from handled where workspace_id = ?").all(p.ws)).toEqual([{ what: "Called again", by_name: p.email.split("@")[0] }]);
    await p.ok("POST", "/api/handled", { matter: c.id, month: "2027-05", undo: true });
    expect(db().prepare("select count(*) n from handled where workspace_id = ?").get(p.ws)).toEqual({ n: 0 });
  });
});

describe("letters", () => {
  const word = async (p: Person, id: string) => strFromU8(unzipSync(new Uint8Array(await (await p.get(`/api/letters/${id}/docx`)).arrayBuffer()))["word/document.xml"]);
  test("a language nobody has checked says so, on the letter and before it is marked as sent", async () => {
    const p = await signUp(`Ortega & "Sons" <Law>`), { case: c } = await p.ok("POST", "/api/cases", newCase("Ana & Luis {month}", { language: "es" }));
    await confirmBulletin(p, "2027-05");
    const { id } = await p.ok("POST", "/api/letters", { matter: c.id, month: "2027-05" });
    const row = () => db().prepare("select * from letter where id = ?").get(id) as LetterRow;
    expect(row().body).toContain("Ana & Luis {month}");
    expect(await word(p, id)).toMatch(/Nobody who speaks Spanish has checked this wording.*Ana &amp; Luis.*Ortega &amp; &quot;Sons&quot; &lt;Law&gt;/s);
    const no = await p.call("PATCH", `/api/letters/${id}`, { sent: true });
    expect([no.status, (await no.json()).error]).toEqual([409, expect.stringContaining("Nobody who speaks Spanish")]);
    const es = (await p.ok("GET", "/api/wording")).wordings.find((w: { language: string }) => w.language === "es");
    // "Something should change" is not a pass.
    await p.ok("POST", `/api/wording/${es.id}`, { verdict: "change", checker: "Elena Ruiz", remark: "Too formal", speaks: true });
    expect((await p.call("PATCH", `/api/letters/${id}`, { sent: true })).status).toBe(409);
    await p.ok("POST", `/api/wording/${es.id}`, { verdict: "good", checker: "Elena Ruiz", speaks: true });
    expect(await word(p, id)).not.toContain("Nobody");
    await p.ok("PATCH", `/api/letters/${id}`, { subject: "Hola", body: "Uno\n\nDos" });
    await p.ok("PATCH", `/api/letters/${id}`, { sent: true });
    expect(row().sent_by).toBe(p.email.split("@")[0]);
    expect((await p.call("PATCH", `/api/letters/${id}`, { subject: "x", body: "y" })).status).toBe(409);
    expect((await p.call("DELETE", `/api/letters/${id}`)).status).toBe(409);
    // When our wording changes, the old check no longer counts.
    db().prepare("update wording set version = 0 where id = ?").run(es.id);
    expect(await word(p, id)).toContain("Nobody who speaks Spanish");
  });
  test("a range in a letter is the range on the page, and a far case gets no numbers", async () => {
    const p = await signUp(), add = async (client: string, priority: string) => (await p.ok("POST", "/api/cases", newCase(client, { category: "F1", column_code: "ROW", priority }))).case.id;
    const near = await add("Near", "2021-06-01"), far = await add("Far", "2025-06-01");
    await confirmBulletin(p, "2027-05", with_((g) => { g.final.F1.ROW = figures.lines["final F1 ROW"].at; g.filing.F1.ROW = figures.lines["final F1 ROW"].at; }));
    const body = async (matter: string) => { const { id } = await p.ok("POST", "/api/letters", { matter, month: "2027-05" }); return (db().prepare("select body from letter where id = ?").get(id) as { body: string }).body; };
    expect(board(p, "2027-05").map((l) => l.forecast?.kind)).toEqual(["far", "range"]);
    expect(await body(near)).toMatch(/between .+ and .+ more\. This is an estimate, not a promise/);
    expect(await body(far)).toMatch(/too far away for an honest estimate/);
  });
});

test("the sample fills every table, and its waiting bulletin can be finished", async () => {
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const ws = (db().prepare("select id from workspace where sample = 1 order by created_at desc").get() as { id: string }).id;
  for (const t of ["matter", "bulletin", "letter", "handled", "wording", "audit"]) expect([t, (db().prepare(`select count(*) n from ${t} where workspace_id = ?`).get(ws) as { n: number }).n > 0]).toEqual([t, true]);
  const all = confirmed(scoped(ws)), events = scoped(ws).list<Matter>("matter").map((m) => lineFor(m, all[0], all).event);
  for (const e of ["reached", "back", "stopped", "file"]) expect(events).toContain(e);
  const report = await (await s.get("/api/report")).text();
  expect(report).toContain("Made-up sample bulletin");
  expect(report.split("\r\n")).toHaveLength(28);
  const draft = (await s.ok("GET", "/api/bulletins")).bulletins.find((b: { confirmed_at: string | null }) => !b.confirmed_at);
  await s.ok("PATCH", `/api/bulletins/${draft.id}`, { cells: [{ table: "final", category: "F3", column: "MX", cell: "2002-07-22" }] });
  const { error } = await (await s.post(`/api/bulletins/${draft.id}/confirm`, {})).json() as { error: string };
  expect(error).toMatch(/unusual/);
  expect((await s.ok("POST", `/api/bulletins/${draft.id}/confirm`, { looked: ["F3", "F1"].flatMap((c) => ["ROW", "CN", "IN", "MX", "PH"].map((k) => `final ${c} ${k}`)) })).hits).toBeGreaterThan(2);
  expect(sampleGrid(3).final.F3.MX).toBeNull();
});
