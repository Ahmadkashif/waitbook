import { strFromU8, unzipSync } from "fflate";
import { afterEach, expect, test, vi } from "vitest";
import { onDay } from "@/product/words";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { type Person, signUp } from "./helpers";
import { confirmBulletin, plain } from "./made-bulletins";
import { newCase } from "./made-cases";
import { bulletinText } from "../unit/made";

afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const word = async (p: Person, id: string) => strFromU8(unzipSync(new Uint8Array(await (await p.get(`/api/letters/${id}/docx`)).arrayBuffer()))["word/document.xml"]);
const long = (day: string) => `January ${+day.slice(8)}, 2027`;
const letterFor = async (p: Person) => {
  const { case: c } = await p.ok("POST", "/api/cases", newCase("Ana"));
  await confirmBulletin(p, "2027-05");
  return (await p.ok("POST", "/api/letters", { matter: c.id, month: "2027-05" })).id as string;
};

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-01-16"]])("%s: cases and letters go by the day there", async (zone, now, day, tomorrow) => {
  at(now);
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone });
  expect((await p.post("/api/cases", newCase("B", { priority: tomorrow }))).status).toBe(400);
  expect((await p.post("/api/cases/list", { cases: [newCase("B", { priority: tomorrow })] })).status).toBe(400);
  const { case: c } = await p.ok("POST", "/api/cases", newCase("B", { priority: day }));
  expect((await p.call("PATCH", `/api/cases/${c.id}`, { priority: tomorrow })).status).toBe(400);
  const id = await letterFor(p);
  expect(await word(p, id)).toContain(long(day));
  await p.ok("PATCH", `/api/letters/${id}`, { sent: true });
  expect(scoped(p.ws).get<{ sent_on: string }>("letter", id).sent_on).toBe(day);
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(day);
});

test("a month starts when it starts at the office", async () => {
  const typed = async (zone: string, now: string) => {
    at(now); const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone });
    const { id } = await p.ok("POST", "/api/bulletins", { text: bulletinText("2027-08", plain()).replace("Visa Bulletin For August 2027", "") });
    return scoped(p.ws).get<{ month: string }>("bulletin", id).month;
  };
  expect(await typed("America/New_York", "2027-02-01T01:00:00Z")).toBe("2027-01");
  expect(await typed("Asia/Tokyo", "2027-01-31T20:00:00Z")).toBe("2027-02");
});

test("a new zone doesn't move the day a letter was sent", async () => {
  at("2027-01-15T01:00:00Z");
  const p = await signUp(), id = await letterFor(p); await p.ok("PATCH", `/api/letters/${id}`, { sent: true });
  const saved = () => ["letter", "matter", "bulletin"].map((t) => db().prepare(`select * from "${t}" where workspace_id = ?`).all(p.ws)), before = saved();
  for (const zone of ["Pacific/Honolulu", "Pacific/Auckland"]) {
    await p.ok("PUT", "/api/workspace/zone", { zone });
    expect(saved()).toEqual(before); expect(await word(p, id)).toContain("January 14, 2027");
  }
  await p.ok("PATCH", `/api/letters/${id}`, { sent: false });
  expect(scoped(p.ws).get<{ sent_on: string | null }>("letter", id).sent_on).toBeNull();
  expect(onDay("2027-01-04")).toBe("Jan 4, 2027");
});
