"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { type CaseRow, type FieldName, fieldName, fields, guessColumns, type Order, readCases, readCsv, required, twoWays } from "@/engine/cases";
import { categories, columnName, columns, sayDate } from "@/engine/types";
import { send } from "./send";

const example = "Client,File number,Category,Country of birth,Priority date,In the US or abroad,Language\nR. Dela Cruz,25-001,F3,Philippines,05/20/2006,Abroad,Tagalog\nS. Rao,25-002,F4,India,01/08/2007,Abroad,English\n";
/** The file is read here, in the browser. Only the rows a person has looked at are sent. */
export function ImportCases({ today }: { today: string }) {
  const [text, setText] = useState(""), [at, setAt] = useState<Partial<Record<FieldName, number>>>({}), [order, setOrder] = useState<Order | "">(""), [fix, setFix] = useState<Record<number, Partial<CaseRow>>>({}), [skip, setSkip] = useState<number[]>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState("");
  const all = useMemo(() => readCsv(text), [text]), head = all[0] ?? [], body = useMemo(() => all.slice(1), [all]);
  const load = (t: string) => { setText(t); setAt(guessColumns(readCsv(t)[0] ?? [])); setOrder(""); setFix({}); setSkip([]); setError(""); setDone(""); };
  const lacking = required.filter((f) => at[f] === undefined), unclear = at.priority !== undefined && twoWays(body.map((r) => r[at.priority!] ?? ""));
  const ready = body.length > 0 && !lacking.length && (!unclear || order !== "");
  const rows = useMemo(() => (ready ? readCases(body, at, order || "month", today).map((r, i) => ({ ...r, ...fix[i] })) : []), [ready, body, at, order, today, fix]);
  const bad = (r: CaseRow) => !r.client || !r.category || !r.column || !r.priority, keep = rows.map((r, i) => ({ r, i })).filter(({ i }) => !skip.includes(i)), left = keep.filter(({ r }) => bad(r)).length;
  const change = (i: number, v: Partial<CaseRow>) => setFix({ ...fix, [i]: { ...fix[i], ...v } });
  const add = async () => {
    setBusy(true); setError("");
    try {
      const out = await send<{ added: number; already: number }>("/api/cases/list", { cases: keep.map(({ r }) => ({ client: r.client, ref: r.ref, category: r.category, column_code: r.column, priority: r.priority, place: r.place, language: r.language, child: r.child })) });
      setDone(`${out.added} added.${out.already ? ` ${out.already} already here and left alone.` : ""}`); setText("");
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="import">
      {done && <p role="status" className="done"><b>{done}</b> <Link href="/app">See this month</Link></p>}
      <section><h2>1. Choose your list</h2>
        <p data-part="field"><label htmlFor="file">A CSV file</label><input id="file" type="file" accept=".csv,.txt,.tsv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(await f.text()); }} /><small>From Excel or your case system, use Save as CSV. The first row holds the column names.</small></p>
        <p data-part="field"><label htmlFor="paste">Or paste the rows</label><textarea id="paste" rows={4} value={text} onChange={(e) => load(e.target.value)} /></p>
        <p><button type="button" className="quiet" onClick={() => load(example)}>Fill in an example</button></p></section>
      {head.length > 0 && <section><h2>2. Match the columns</h2>
        <div className="cols three">{fields.map((f) => <p data-part="field" key={f}><label htmlFor={`f-${f}`}>{fieldName[f]}{!required.includes(f) && " (optional)"}</label><select id={`f-${f}`} value={at[f] ?? ""} onChange={(e) => setAt({ ...at, [f]: e.target.value === "" ? undefined : Number(e.target.value) })}><option value="">Not in my list</option>{head.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}</select></p>)}</div>
        {unclear && <fieldset><legend>Your list has dates like {body.map((r) => r[at.priority!]).find((d) => twoWays([d ?? ""]))}. What comes first?</legend>{(["month", "day"] as const).map((o) => <p className="check" key={o}><label><input type="radio" name="order" checked={order === o} onChange={() => setOrder(o)} /> The {o}</label></p>)}</fieldset>}
        {body.length === 0 ? <p role="alert">There are no rows under the column names.</p> : lacking.length > 0 && <p role="alert">Choose a column for: {lacking.map((f) => fieldName[f].toLowerCase()).join(", ")}.</p>}</section>}
      {rows.length > 0 && <section><h2>3. Look them over</h2>
        <p>{left ? `${left} of ${keep.length} rows need an answer. We ask instead of guessing.` : `All ${keep.length} rows are complete.`}</p>
        <ul className="rows">{rows.map((r, i) => { const off = skip.includes(i), need = bad(r); return (
          <li key={i} data-off={off || undefined} data-need={(need && !off) || undefined}>
            <div><b>{r.client || "No name"}</b> {[r.ref, r.category, r.column && columnName[r.column], r.priority && sayDate(r.priority)].filter(Boolean).join(", ")}{r.asks.length > 0 && need && <small>{r.asks.join(" ")}</small>}</div>
            {need && !off && <div className="fixes">
              {!r.client && <p data-part="field"><label htmlFor={`c${i}`}>Client</label><input id={`c${i}`} type="text" maxLength={120} onBlur={(e) => change(i, { client: e.target.value.trim() })} /></p>}
              {!r.category && <p data-part="field"><label htmlFor={`k${i}`}>Category</label><select id={`k${i}`} value="" onChange={(e) => change(i, { category: e.target.value as CaseRow["category"] })}><option value="" disabled>{r.raw.category || "Choose"}</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></p>}
              {!r.column && <p data-part="field"><label htmlFor={`o${i}`}>Column</label><select id={`o${i}`} value="" onChange={(e) => change(i, { column: e.target.value as CaseRow["column"] })}><option value="" disabled>{r.raw.country || "Choose"}</option>{columns.map((c) => <option key={c} value={c}>{columnName[c]}</option>)}</select></p>}
              {!r.priority && <p data-part="field"><label htmlFor={`p${i}`}>Priority date</label><input id={`p${i}`} type="date" min="1970-01-01" max={today} onBlur={(e) => e.target.value && change(i, { priority: e.target.value })} /></p>}</div>}
            <button type="button" className="quiet" onClick={() => setSkip(off ? skip.filter((x) => x !== i) : [...skip, i])}>{off ? "Put back" : "Leave out"}<span className="sr"> {r.client}</span></button>
          </li>); })}</ul>
        <p role="alert">{error}</p>
        <button type="button" disabled={busy || left > 0 || keep.length === 0} onClick={add}>{left ? `Answer ${left} first` : `Add ${keep.length} ${keep.length === 1 ? "case" : "cases"}`}</button></section>}
    </div>
  );
}
