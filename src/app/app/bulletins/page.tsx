import type { Metadata } from "next";
import Link from "next/link";
import { missing, sayMonth, tableName } from "@/engine/types";
import { bulletins } from "@/product/bulletins";
import { onDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
export const metadata: Metadata = { title: "Bulletins" };
export default async function Page() {
  const ws = await pageWorkspace(), all = bulletins(ws.data);
  return (
    <>
      <div className="month-head"><h1>Bulletins</h1><p className="acts"><Link className="button" href="/app/bulletins/new">Add a bulletin</Link></p></div>
      <p>Cases are compared only with a bulletin that a person here has confirmed.</p>
      {all.length ? <table className="list"><thead><tr><th scope="col">Month</th><th scope="col">State</th><th scope="col">Table USCIS named</th><th scope="col">Source</th></tr></thead><tbody>{all.map((b) => { const left = missing(b.grid).length; return <tr key={b.id}><th scope="row"><Link href={`/app/bulletins/${b.id}`}>{sayMonth(b.month)}</Link></th><td data-name="State">{b.confirmed_at ? `Confirmed ${onDay(dayOf(ws, b.confirmed_at))} by ${b.confirmed_by}` : <b>{left ? `${left} of 50 cells to fill in` : "Waiting for a person to confirm"}</b>}</td><td data-name="Table USCIS named">{b.uscis ? <a href={b.uscis_link}>{tableName[b.uscis]}</a> : "Not recorded"}</td><td data-name="Source">{b.sample ? "Made up for this sample" : b.link ? <a href={b.link}>state.gov</a> : "None yet"}</td></tr>; })}</tbody></table> : <p>No bulletins yet. Start with last month&apos;s, then add this month&apos;s, and you see what changed.</p>}
    </>
  );
}
