import type { Metadata } from "next";
import Link from "next/link";
import { sayFiling, yes } from "@/engine/check";
import { categories, columnName, columns, sayCell, sayDate } from "@/engine/types";
import { lineFor } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { Matter } from "@/product/rows";
import { place } from "@/product/ui";
import { n } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Cases" };
export default async function Page({ searchParams }: PageProps<"/app/cases">) {
  const ws = await pageWorkspace(), q = await searchParams, one = (k: string) => (typeof q[k] === "string" ? (q[k] as string).trim() : ""), text = one("q").toLowerCase(), category = one("category"), column = one("column"), closed = one("closed") === "1";
  const all = confirmed(ws.data), b = all[0], total = ws.data.count("matter");
  const rows = ws.data.list<Matter>("matter", { order: "client", limit: 5000 }).filter((m) => !!m.closed === closed && (!category || m.category === category) && (!column || m.column_code === column) && (!text || `${m.client} ${m.ref} ${m.note}`.toLowerCase().includes(text)));
  return (
    <>
      <div className="month-head"><h1>Cases</h1><p className="acts"><Link className="button" href="/app/cases/new">Add case</Link><Link className="button plain" href="/app/import">Add a list</Link></p></div>
      {total > 0 && <form className="filter" method="get">
        <p data-part="field"><label htmlFor="q">Find</label><input id="q" name="q" type="search" defaultValue={one("q")} /></p>
        <p data-part="field"><label htmlFor="category">Category</label><select id="category" name="category" defaultValue={category}><option value="">All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></p>
        <p data-part="field"><label htmlFor="column">Column</label><select id="column" name="column" defaultValue={column}><option value="">All</option>{columns.map((c) => <option key={c} value={c}>{columnName[c]}</option>)}</select></p>
        <p data-part="field"><label htmlFor="closed">Show</label><select id="closed" name="closed" defaultValue={closed ? "1" : ""}><option value="">Open cases</option><option value="1">Closed cases</option></select></p>
        <button type="submit" className="quiet">Show</button></form>}
      {total === 0 ? <p>No cases yet. Add the clients who are waiting for a family visa number.</p> : <p>{n(rows.length, "case")} shown.</p>}
      {rows.length > 0 && <table className="list"><thead><tr><th scope="col">Client</th><th scope="col">File</th><th scope="col">Line</th><th scope="col">Priority date</th><th scope="col">{b ? "Final action date" : "Bulletin"}</th><th scope="col">What it means</th></tr></thead><tbody>{rows.map((m) => { const l = b && lineFor(m, b, all); return (
        <tr key={m.id}><th scope="row"><Link href={`/app/cases/${m.id}`}>{m.client}</Link></th><td data-name="File">{m.ref || "None"}</td><td data-name="Line">{place(m)}</td><td data-name="Priority date">{sayDate(m.priority)}</td><td data-name="Final action date">{l ? sayCell(l.final.cell) : "None yet"}</td><td data-name="What it means">{l ? (yes(l.final.standing) ? <b>{sayFiling[l.filing]}</b> : sayFiling[l.filing]) : "Add a bulletin first."}</td></tr>); })}</tbody></table>}
    </>
  );
}
