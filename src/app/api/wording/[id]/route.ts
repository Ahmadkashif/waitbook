import { languages } from "@/engine/cases";
import { wordingVersion } from "@/engine/letters";
import { Verdict } from "@/product/input";
import type { Wording } from "@/product/rows";
import { sayCheck } from "@/product/wording";
import { api } from "@/server/api";

/** Someone at the firm who speaks the language records what they found. */
export const POST = api(async ({ ws, params, body }) => {
  const { verdict, checker, remark } = await body(Verdict), old = ws.data.get<Wording>("wording", params.id, "That language");
  ws.data.update("wording", old.id, { verdict, checker, remark, version: wordingVersion, checked_at: new Date().toISOString() });
  ws.record("wording.checked", languages[old.language], sayCheck(old), `${checker}: ${verdict}`);
});
/** Takes the check back. */
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<Wording>("wording", params.id, "That language");
  ws.data.update("wording", old.id, { verdict: null, checker: null, remark: "", checked_at: null });
  ws.record("wording.cleared", languages[old.language], sayCheck(old));
});
