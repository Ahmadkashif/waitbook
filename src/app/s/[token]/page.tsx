import type { Metadata } from "next";
import { VerdictForm } from "@/client/tools";
import { languages } from "@/engine/cases";
import type { Wording } from "@/product/rows";
import { Site } from "@/product/shell";
import { WordingView } from "@/product/wording-view";
import { pageShare } from "@/server/page";
export const metadata: Metadata = { title: "Check our wording", robots: "noindex" };
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceName } = await pageShare<Wording>("wording", token), name = languages[row.language].replace(/ \(.*/, "");
  return (
    <Site quiet><h1>Would a client understand this {name}?</h1>
      <p className="lead">{workspaceName} writes to families who are waiting for a visa. Please read these {name} letters beside the English. The client and the dates are made up.</p>
      {row.checked_at && <p className="nudge quiet-nudge" role="status">Thank you, {row.checker}. Your answer is saved: {row.verdict === "good" ? "the wording is right." : "something should change."} You can send a new one below.</p>}
      <WordingView language={row.language} name={name} />
      <section className="narrowform"><h2>Your answer</h2><VerdictForm path={`/api/shared/${token}`} language={name} name={row.checker ?? ""} remark={row.remark} /></section></Site>
  );
}
