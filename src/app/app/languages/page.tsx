import type { Metadata } from "next";
import Link from "next/link";
import { ShareLink } from "@/client/account-forms";
import { languages } from "@/engine/cases";
import { isChecked, wordings } from "@/product/wording";
import { wordingVersion } from "@/engine/letters";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "Languages" };
export default async function Page() {
  const ws = await pageWorkspace();
  return (
    <><h1>Languages</h1><p>We wrote the letters in four languages besides English. Until a person who speaks one has read it, every letter in it says that nobody has.</p>
      <ul className="langs">{wordings(ws.data).map((w) => <li key={w.id}><h2><Link href={`/app/languages/${w.id}`}>{languages[w.language]}</Link></h2>
        <div><p>{isChecked(w) ? <b className="ok">Checked by {w.checker}, {onDay(dayOf(ws, w.checked_at!))}</b> : w.verdict === "good" && w.version !== wordingVersion ? <b>Our wording changed after {w.checker} checked it. It needs a new look.</b> : w.verdict === "change" ? <><b>{w.checker} says something should change.</b>{w.remark && <> {w.remark}</>}</> : <b>Nobody has checked it.</b>}</p>
          <p>Send this link to someone who speaks it. They read the letters and answer. They need no account and see no client.</p><ShareLink kind="wording" id={w.id} link={getShare(ws, "wording", w.id)} /></div></li>)}</ul></>
  );
}
