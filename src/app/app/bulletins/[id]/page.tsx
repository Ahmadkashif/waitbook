import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { BulletinDesk } from "@/client/bulletin";
import { UsRecord } from "@/client/tools";
import { columnName, sayCell, sayMonth, tableName } from "@/engine/types";
import { before, bulletins, doubtsOf, key, uscisPage } from "@/product/bulletins";
import { askOwner, canDelete } from "@/product/finished";
import { BULLETIN } from "@/product/kept";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "Bulletin" };
export default async function Page({ params }: PageProps<"/app/bulletins/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, all = bulletins(ws.data), b = all.find((x) => x.id === id);
  if (!b) notFound();
  const old = before(all, b.month);
  return (
    <>
      <h1>{sayMonth(b.month)} bulletin</h1>
      {b.confirmed_at ? <p>Confirmed by {b.confirmed_by} on {onDay(dayOf(ws, b.confirmed_at))}. {b.sample ? "Made up for this sample." : <a href={b.link}>Open the bulletin&apos;s own page</a>}</p> : <p>{b.sample ? "This made-up bulletin has just been pasted. One cell could not be read." : "Compare each cell with the bulletin's own page. C is Current and U is Unavailable."}{old && ` Unusual changes are measured against ${sayMonth(old.month)}.`}</p>}
      <BulletinDesk id={b.id} grid={b.grid} month={b.month} link={b.link} confirmed={!!b.confirmed_at} sample={!!b.sample} doubts={b.confirmed_at ? [] : doubtsOf(all, b).map((d) => ({ key: key(d), where: `${tableName[d.table]}, ${d.category} ${columnName[d.column]}`, now: sayCell(b.grid[d.table][d.category][d.column]), was: old ? sayCell(old.grid[d.table][d.category][d.column]) : "", why: d.why }))} />
      <section id="uscis" className="uscisbox" aria-labelledby="us"><h2 id="us">For people inside the US</h2><p>The table for filing counts inside the US only in months when USCIS says so. Read it on <a href={uscisPage} target="_blank" rel="noreferrer">their page</a> and record it here.{b.uscis && ` ${b.uscis_by} recorded: ${tableName[b.uscis].toLowerCase()}.`}</p><UsRecord id={b.id} now={b.uscis} link={b.uscis_link} page={uscisPage} /></section>
      <section className="ends"><h2>Remove this bulletin</h2><p>Cases are no longer compared with it. Letters and decisions stay.</p>{canDelete(ws, b) ? <Do path={`/api/bulletins/${b.id}`} method="DELETE" confirm={`Remove ${sayMonth(b.month)}?`} then="/app/bulletins">Remove</Do> : <p>{BULLETIN} You can still correct a cell. {askOwner(ws, "remove it")}</p>}</section>
    </>
  );
}
