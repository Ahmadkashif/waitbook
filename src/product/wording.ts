import { type Language, languages } from "../engine/cases.ts";
import { wordingVersion } from "../engine/letters.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Wording } from "./rows.ts";

/** One row for each language but English. Made the first time it is asked for. */
export function wordings(data: Scoped): Wording[] {
  const have = data.list<Wording>("wording");
  return (Object.keys(languages) as Language[]).filter((l) => l !== "en").map((language) => have.find((w) => w.language === language) ?? data.insert<Wording>("wording", { language, version: wordingVersion }));
}
/** A check counts only for the wording that was read, and only when the speaker found it good. */
export const isChecked = (w: Wording | undefined) => w?.verdict === "good" && w.version === wordingVersion;
export function checkedBy(data: Scoped, language: Language): string | null {
  if (language === "en") return "";
  const w = data.list<Wording>("wording", { where: { language } })[0];
  return isChecked(w) ? w.checker : null;
}
/** A check as the history keeps it, so that the next one or a cleared one doesn't lose the remark. */
export const sayCheck = (w: Wording) => (w.verdict ? { checker: w.checker, verdict: w.verdict, remark: w.remark, checked_at: w.checked_at } : undefined);
