import { expect, test } from "vitest";
import type { Cell, Grid } from "@/engine/types";
import { entries } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { Handled, LetterRow, Matter } from "@/product/rows";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { lastMail, type Person, signUp } from "./helpers";
import { confirmBulletin, plain } from "./made-bulletins";
import { newCase } from "./made-cases";

/** One line, F4 India, month after month. The filing table stays far behind unless it is given. */
const line = (cell: Cell, filing: Cell = "2000-01-01"): Grid => { const g = plain(); g.final.F4.IN = cell; g.filing.F4.IN = filing; return g; };
const see = (p: Person, month: string) => { const d = scoped(p.ws), all = confirmed(d); return entries(d.list<Matter>("matter", { order: "client" }), all.find((b) => b.month === month)!, all, d.list<Handled>("handled")); };
const due = (p: Person, month: string) => { const { due: x, decision } = see(p, month)[0]; return decision ? `decided ${decision.month}` : x && `${x.event} ${x.since}${x.late ? " late" : ""}`; };
const decide = (p: Person, month: string, extra = {}) => p.ok("POST", "/api/handled", { matter: see(p, month)[0].matter.id, month, what: "Called", ...extra });
/** F4 India, March 12, 2006, over made-up months from April 2027. */
async function office(cells: (Cell | [Cell, Cell])[], more = {}) {
  const p = await signUp(); await p.ok("POST", "/api/cases", newCase("M.", { priority: "2006-03-12", place: "abroad", ...more }));
  for (const [i, c] of cells.entries()) await confirmBulletin(p, `2027-0${4 + i}`, Array.isArray(c) ? line(...c) : line(c));
  return p;
}

test("a date that was reached stays in every later month until somebody decides", async () => {
  const p = await office(["2006-03-01", "2006-04-15", "2006-05-01", "2006-05-01"]);
  expect(["2027-04", "2027-05", "2027-06", "2027-07"].map((m) => due(p, m))).toEqual([null, "reached 2027-05", "reached 2027-05 late", "reached 2027-05 late"]);
  expect(lastMail(p.email)!.subject).toMatch(/July 2027 bulletin: 1 case needs someone/);
  expect(lastMail(p.email)!.body).toMatch(/- Date reached: 1\n\n1 of them is from an earlier month, and nobody has written down a decision/);
  const list = async (m: string) => (await (await p.get(`/api/report?month=${m}`)).text()).split("\r\n")[1];
  expect(await list("2027-06")).toContain("Date reached (since May 2027, no decision yet)");
  expect(await list("2027-05")).toContain("Date reached,");
  // Written in June. It settles May too, and stays settled afterwards.
  await decide(p, "2027-06");
  expect(["2027-05", "2027-06", "2027-07"].map((m) => due(p, m))).toEqual(["decided 2027-06", "decided 2027-06", null]);
  expect(await list("2027-05")).toMatch(/Called,.*\(June 2027\)/);
  await p.ok("POST", "/api/handled", { matter: see(p, "2027-06")[0].matter.id, month: "2027-06", undo: true });
  expect(due(p, "2027-07")).toBe("reached 2027-05 late");
  await decide(p, "2027-05");
  expect(["2027-05", "2027-06", "2027-07"].map((m) => due(p, m))).toEqual(["decided 2027-05", null, null]);
});

test("a line that went back stays too, and the letter is about the month when it did", async () => {
  const p = await office(["2006-04-15", "2006-03-01", "2006-03-01"]);
  expect(["2027-04", "2027-05", "2027-06"].map((m) => due(p, m))).toEqual(["reached 2027-04", "back 2027-05", "back 2027-05 late"]);
  const { id } = await p.ok("POST", "/api/letters", { matter: see(p, "2027-05")[0].matter.id, month: "2027-05" });
  expect((db().prepare("select kind from letter where id = ?").get(id) as LetterRow).kind).toBe("back");
});

test("a case from the first bulletin, a decision before the change, and a new change after a decision", async () => {
  const p = await office(["2006-04-15", "2006-04-15"]);
  expect(due(p, "2027-05")).toBe("reached 2027-04 late");
  await decide(p, "2027-04"); expect(due(p, "2027-05")).toBeNull();
  await confirmBulletin(p, "2027-06", line("2006-03-01")); await confirmBulletin(p, "2027-07", line("2006-03-01"));
  expect(due(p, "2027-07")).toBe("back 2027-06 late");
});

test("a stop: it is named while it lasts, and afterwards only those who had their turn still need someone", async () => {
  const had = await office(["2006-04-15", "unavailable", "unavailable", "2006-03-01"]);
  expect(["2027-06", "2027-07"].map((m) => due(had, m))).toEqual(["stopped 2027-05 late", "back 2027-05 late"]);
  const never = await office(["2006-03-01", "unavailable", "unavailable", "2006-03-01"]);
  expect(["2027-06", "2027-07"].map((m) => due(never, m))).toEqual(["stopped 2027-05 late", null]);
});

test("the filing table counts as well, except what was open before the first month here", async () => {
  const p = await office([["2006-01-01", "2006-02-01"], ["2006-01-01", "2006-04-15"], ["2006-01-01", "2006-04-15"]]);
  expect(due(p, "2027-06")).toBe("file 2027-05 late");
  await confirmBulletin(p, "2027-07", line("2006-01-01", "2006-02-01")); await confirmBulletin(p, "2027-08", line("2006-01-01", "2006-02-01"));
  expect(due(p, "2027-08")).toBe("fileBack 2027-07 late");
  expect(due(await office([["2006-01-01", "2006-04-15"], ["2006-01-01", "2006-04-15"]]), "2027-05")).toBeNull();
});

test("a closed case is left out, and comes back when it is opened again", async () => {
  const p = await office(["2006-04-15", "2006-04-15"]), id = see(p, "2027-05")[0].matter.id, rows = async () => (await (await p.get("/api/report")).text()).split("\r\n").length;
  const n = await rows();
  await p.ok("PATCH", `/api/cases/${id}`, { closed: true }); expect(await rows()).toBe(n - 1);
  await p.ok("PATCH", `/api/cases/${id}`, { closed: false }); expect(due(p, "2027-05")).toBe("reached 2027-04 late");
});
