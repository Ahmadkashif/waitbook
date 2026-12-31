"use client";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { readCell } from "@/engine/read";
import { categories, columnName, columns, type Grid, rawCell, sayCell, type Table, tableName, tables } from "@/engine/types";
import { Field, Form } from "./form";
import { send } from "./send";

export function PasteBulletin({ month }: { month: string }) {
  const [how, setHow] = useState<"paste" | "type">("paste");
  const open = (r: { id: string }) => window.location.assign(`/app/bulletins/${r.id}`);
  return (
    <div>
      <fieldset className="picks"><legend className="sr">How</legend>{([["paste", "Paste the page"], ["type", "Type the tables"]] as const).map(([k, n]) => <label key={k}><input type="radio" name="how" checked={how === k} onChange={() => setHow(k)} /><span>{n}</span></label>)}</fieldset>
      {how === "paste"
        ? <Form key="paste" button="Read the tables" action={async (v) => open(await send<{ id: string }>("/api/bulletins", { text: v.text }))}><p data-part="field"><label htmlFor="text">The whole bulletin</label><textarea id="text" name="text" required rows={12} maxLength={400000} placeholder="Visa Bulletin For ..." /><small>Select everything on the bulletin&apos;s page (Ctrl+A or Cmd+A), copy it and paste it here. The text of the PDF works too.</small></p></Form>
        : <Form key="type" button="Start typing" action={async (v) => open(await send<{ id: string }>("/api/bulletins", { month: v.month }))}><Field label="Month of the bulletin" name="month" type="month" defaultValue={month} pattern="\d{4}-\d\d" placeholder="2027-02" /></Form>}
    </div>
  );
}

type Doubt = { key: string; where: string; now: string; was: string; why: string };
export function BulletinDesk({ id, grid, month, link, confirmed, doubts, sample }: { id: string; grid: Grid; month: string; link: string; confirmed: boolean; doubts: Doubt[]; sample: boolean }) {
  const router = useRouter(), [text, setText] = useState<Record<string, string>>({}), [bad, setBad] = useState<Record<string, string>>({}), [say, setSay] = useState(""), [looked, setLooked] = useState<string[]>([]), [opened, setOpened] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false), [edit, setEdit] = useState(!confirmed);
  const left = tables.flatMap((t) => categories.flatMap((c) => columns.filter((k) => grid[t][c][k] === null))).length, unseen = doubts.filter((d) => !looked.includes(d.key)), wrong = Object.values(bad).filter(Boolean).length;
  const save = async (t: Table, c: (typeof categories)[number], k: (typeof columns)[number], raw: string) => {
    const at = `${t} ${c} ${k}`, cell = raw.trim() ? readCell(raw) : null, no = (m: string) => setBad((b) => ({ ...b, [at]: m }));
    if (raw.trim() && cell === null) return no("Write it like 15JAN07, or C, or U.");
    if (cell === grid[t][c][k]) { no(""); return; }
    try { await send(`/api/bulletins/${id}`, { cells: [{ table: t, category: c, column: k, cell }] }, "PATCH"); no(""); setText((x) => ({ ...x, [at]: rawCell(cell) })); setLooked((l) => l.filter((x) => x !== at)); setSay(`${tableName[t]}, ${c} ${columnName[k]}: ${sayCell(cell)} saved.`); router.refresh(); } catch (e) { no((e as Error).message); }
  };
  const confirm = async () => {
    setBusy(true); setError("");
    try { const out = await send<{ month: string }>(`/api/bulletins/${id}/confirm`, { looked }); window.location.assign(`/app?month=${out.month}`); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <>
      {!confirmed && !sample && <Form className="source" button="Save month and address" action={async (v) => { await send(`/api/bulletins/${id}`, { month: v.month, link: v.link }, "PATCH"); router.refresh(); return "Saved."; }}><div className="cols"><Field label="Month of the bulletin" name="month" type="month" defaultValue={month} pattern="\d{4}-\d\d" key={month} /><Field label="Its address on state.gov" name="link" type="url" defaultValue={link} key={link} maxLength={500} /></div></Form>}
      {tables.map((t) => <section key={t} aria-labelledby={`t-${t}`}><h2 id={`t-${t}`}>{tableName[t]}</h2>
        <table className="grid"><thead><tr><th scope="col">Category</th>{columns.map((k) => <th scope="col" key={k}>{columnName[k]}</th>)}</tr></thead>
          <tbody>{categories.map((c) => <tr key={c}><th scope="row">{c}</th>{columns.map((k) => { const at = `${t} ${c} ${k}`, cell = grid[t][c][k], doubt = doubts.find((d) => d.key === at); return (
            <td key={k} data-name={columnName[k]} data-empty={cell === null || undefined} data-doubt={!!doubt || undefined}>{edit
              ? <><input type="text" aria-label={`${tableName[t]}, ${c}, ${columnName[k]}`} aria-invalid={!!bad[at] || cell === null} value={text[at] ?? rawCell(cell)} placeholder="Not read" autoComplete="off" onChange={(e) => setText({ ...text, [at]: e.target.value })} onBlur={(e) => save(t, c, k, e.target.value)} />{bad[at] && <small role="alert">{bad[at]}</small>}</>
              : <span>{sayCell(cell)}</span>}</td>); })}</tr>)}</tbody></table></section>)}
      <p role="status" className="sr">{say}</p>
      {confirmed ? <p><button type="button" className="quiet" onClick={() => setEdit(!edit)}>{edit ? "Stop correcting" : "Correct a cell"}</button></p> : <section className="confirm" aria-labelledby="ok"><h2 id="ok">Confirm it</h2>
        {left > 0 && <p><b>{left} {left === 1 ? "cell is" : "cells are"} still empty.</b> Fill {left === 1 ? "it" : "them"} in from the bulletin. We don&apos;t guess.</p>}
        {wrong > 0 && <p><b>{wrong} {wrong === 1 ? "cell is" : "cells are"} written in a way we can't read.</b></p>}
        {doubts.length > 0 && <><p>These cells changed in an unusual way. Compare each one with the bulletin and tick it.</p><ul className="doubts">{doubts.map((d) => <li className="check" key={d.key}><label><input type="checkbox" checked={looked.includes(d.key)} onChange={(e) => setLooked(e.target.checked ? [...looked, d.key] : looked.filter((x) => x !== d.key))} /><span><b>{d.where}</b>: {d.was && <>{d.was}, now </>}{d.now}. {d.why}</span></label></li>)}</ul></>}
        <p className="check"><label><input type="checkbox" checked={opened} onChange={(e) => setOpened(e.target.checked)} /><span>{sample ? "I looked over both tables. In your own office you compare them with the bulletin's own page." : <Fragment>I compared both tables with <a href={link} target="_blank" rel="noreferrer">the bulletin&apos;s own page</a>.</Fragment>}</span></label></p>
        <p role="alert">{error}</p>
        <button type="button" disabled={busy || wrong > 0 || left > 0 || unseen.length > 0 || !opened} onClick={confirm}>Confirm and check every case</button></section>}
    </>
  );
}
