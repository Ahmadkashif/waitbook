import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { VerdictForm } from "@/client/tools";
import { languages } from "@/engine/cases";
import type { Wording } from "@/product/rows";
import { WordingView } from "@/product/wording-view";
import { isChecked } from "@/product/wording";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "Check a language" };
export default async function Page({ params }: PageProps<"/app/languages/[id]">) {
  const ws = await pageWorkspace(), w = ws.data.find<Wording>("wording", (await params).id);
  if (!w) notFound();
  const name = languages[w.language].replace(/ \(.*/, "");
  return <><h1>{languages[w.language]}</h1><p>{isChecked(w) ? `Checked by ${w.checker} on ${onDay(dayOf(ws, w.checked_at!))}.` : w.verdict === "change" ? `${w.checker} says something should change. ${w.remark}` : "Nobody has checked it."} The client and the dates below are made up.</p><WordingView language={w.language} name={name} />
    <section className="narrowform"><h2>Do you speak {name}?</h2><VerdictForm path={`/api/wording/${w.id}`} language={name} name={w.checker ?? ""} remark={w.remark} then="/app/languages" />{w.verdict && <Do path={`/api/wording/${w.id}`} method="DELETE" confirm="Take this check back?" then="/app/languages">Clear check</Do>}</section></>;
}
