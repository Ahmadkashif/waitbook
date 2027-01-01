import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { CaseForm } from "@/client/case-form";
import { askOwner, canDelete } from "@/product/finished";
import { CASE } from "@/product/kept";
import type { Matter } from "@/product/rows";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Change a case" };
export default async function Page({ params }: PageProps<"/app/cases/[id]/edit">) {
  const ws = await pageWorkspace(), m = ws.data.find<Matter>("matter", (await params).id);
  if (!m) notFound();
  return <div className="narrowform"><h1>{m.client}</h1><CaseForm matter={m} today={today(ws)} />
    <section className="ends"><h2>Close or delete</h2><p>A closed case keeps its letters and history. It is no longer compared with new bulletins.</p><p className="acts"><Do path={`/api/cases/${m.id}`} method="PATCH" body={{ closed: !m.closed }} then={`/app/cases/${m.id}`}>{m.closed ? "Open again" : "Close case"}</Do>{canDelete(ws, m) && <Do path={`/api/cases/${m.id}`} method="DELETE" confirm={`Delete ${m.client} with every letter and decision? This can't be undone.`} then="/app/cases">Delete case</Do>}</p>{!canDelete(ws, m) && <p>{CASE} {askOwner(ws)}</p>}</section></div>;
}
