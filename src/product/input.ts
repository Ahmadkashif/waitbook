import { z } from "zod";
import { languages } from "../engine/cases.ts";
import { categories, columns, realDate, tables } from "../engine/types.ts";

const month = z.string().regex(/^(19|20)\d\d-(0[1-9]|1[0-2])$/, "Choose the month");
const cell = z.union([z.literal("current"), z.literal("unavailable"), z.string().refine(realDate, "Not a real date"), z.null()]);
const priority = (today: string) => z.string().refine((s) => realDate(s) && s >= "1970-01-01", "Give the priority date from the notice").refine((s) => s <= today, "This priority date is in the future");
const fields = (today: string) => ({
  client: z.string().trim().min(1, "Give the client's name").max(120), ref: z.string().trim().max(60),
  category: z.enum(categories, "Choose a category"), column_code: z.enum(columns, "Choose the bulletin's column"), priority: priority(today),
  place: z.enum(["inside", "abroad", "unknown"]), language: z.enum(Object.keys(languages) as [keyof typeof languages]),
  child: z.coerce.boolean(), note: z.string().trim().max(2000),
});
/** `today` is the day at the office: a priority date can't be after it. */
export const NewCase = (today: string) => { const f = fields(today); return z.object({ ...f, ref: f.ref.default(""), place: f.place.default("unknown"), language: f.language.default("en"), child: f.child.default(false), note: f.note.default("") }); };
/** Without the usual values, so that a change to one field can't reset the others. */
export const CaseChange = (today: string) => z.object({ ...fields(today), closed: z.boolean() }).partial();
export const CaseList = (today: string) => z.object({ cases: z.array(NewCase(today)).min(1, "There is nothing to add").max(2000) });
export const NewBulletin = z.union([z.object({ text: z.string().min(1, "Paste the bulletin first").max(400_000) }), z.object({ month })]);
export const Cells = z.object({ month: month.optional(), link: z.string().trim().max(500).optional(), cells: z.array(z.object({ table: z.enum(tables), category: z.enum(categories), column: z.enum(columns), cell })).max(50).optional() });
export const Confirm = z.object({ looked: z.array(z.string().max(40)).max(200).default([]) });
export const Uscis = z.object({ uscis: z.enum(tables).nullable(), link: z.string().trim().max(500).default("") });
export const NewLetter = z.object({ matter: z.string().min(1), month, language: z.enum(Object.keys(languages) as [keyof typeof languages]).optional() });
export const LetterChange = z.union([z.object({ sent: z.boolean(), aware: z.boolean().default(false) }), z.object({ subject: z.string().trim().min(1, "Give a subject").max(300), body: z.string().trim().min(1, "The letter is empty").max(10_000) })]);
export const Handle = z.object({ matter: z.string().min(1), month, what: z.string().trim().max(500).default(""), undo: z.boolean().default(false) });
export const Verdict = z.object({ verdict: z.enum(["good", "change"]), checker: z.string().trim().min(2, "Give your name").max(100), remark: z.string().trim().max(3000).default(""), speaks: z.literal(true, "Tick that you speak this language") });
