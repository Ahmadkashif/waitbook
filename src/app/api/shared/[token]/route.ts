import { languages } from "@/engine/cases";
import { wordingVersion } from "@/engine/letters";
import { Verdict } from "@/product/input";
import type { Wording } from "@/product/rows";
import { sayCheck } from "@/product/wording";
import { visitor } from "@/server/api";

/** A speaker of the language, without an account, says what they found. */
export const POST = visitor<Wording>("wording", async ({ visit, body }) => {
  const { verdict, checker, remark } = await body(Verdict);
  const was = sayCheck(visit.row);
  visit.update({ verdict, checker, remark, version: wordingVersion, checked_at: new Date().toISOString() });
  visit.record(checker, "wording.checked", languages[visit.row.language], was, `${checker}: ${verdict}`);
});
