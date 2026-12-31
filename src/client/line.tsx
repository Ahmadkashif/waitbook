"use client";
import { useState } from "react";
import { standing } from "@/engine/check";
import { figures } from "@/engine/figures";
import { forecast, sayMonths } from "@/engine/forecast";
import { farthest, monthDays } from "@/engine/record";
import { categories, type Category, categoryName, type Column, columnName, columns, isDate, sayCell, sayDate, sayMonth } from "@/engine/types";

/** People drawn with a few shapes. Each has a coat, hair and one thing they carry. */
const folk = [["#3d6a52", "#2b1d17", "bag", "#c68a63"], ["#8c3b2e", "#1d2b53", "child", "#e0b48f"], ["#e2b64a", "#3a2a20", "", "#d9a27d"], ["#48608f", "#6d6d75", "case", "#8f5b3c"], ["#70507a", "#241a17", "", "#e6bd9c"], ["#2f7f86", "#3a2a20", "child", "#b97a52"], ["#a85f34", "#17161a", "bag", "#e3b78d"], ["#59663a", "#777", "case", "#70452d"]] as const;
function Person({ coat, hair, has, you, skin = "#c68a63" }: { skin?: string; coat: string; hair: string; has?: string; you?: boolean }) {
  return (
    <svg viewBox="0 0 80 190" aria-hidden="true">
      <path d="M26 110h12l1 72H24zM42 110h12l4 72H43z" fill="#1d2b53" /><path d="M20 182h20v7H16q0-6 4-7zM42 182h18q4 2 5 7H42z" fill="#141d38" />
      <path d="M22 60q18-9 36 0q7 6 8 22l3 48H11l3-48q1-16 8-22z" fill={coat} /><path d="M34 46h12v12q-6 7-12 0z" fill={skin} />
      <circle cx="40" cy="33" r="17" fill={skin} /><path d="M22 34q-3-23 18-23t18 23q-4-11-11-13q-12 6-25 13z" fill={hair} />
      {has === "bag" && <path d="M58 100h17v26H58zM61 100q5-11 11 0" fill="#e9dcc0" stroke="#5b4a2e" strokeWidth="2" />}
      {has === "case" && <path d="M56 146h22v38H56zM62 146v-16h10v16" fill="#7a2f3d" stroke="#4d1a26" strokeWidth="2" />}
      {has === "child" && <><circle cx="68" cy="116" r="10" fill={skin} /><path d="M58 113q1-12 11-11t9 12q-9-5-20-1z" fill={hair} /><path d="M59 127h18l3 34H56z" fill="#f4e3a1" /><path d="M60 161h6v26h-6zM70 161h6v26h-6z" fill="#1d2b53" /></>}
      {you && <><path d="M52 78l17 6" stroke={coat} strokeWidth="11" strokeLinecap="round" /><path d="M58 58h27v31H58z" fill="#f7b5c4" stroke="#1d2b53" strokeWidth="2.500" transform="rotate(8 70 74)" /></>}
    </svg>
  );
}
const add = (d: string, months: number) => new Date(Date.parse(d) + months * monthDays * 864e5).toISOString().slice(0, 10);
const far = 36, back = 3;

/** The waiting room. The window, the answer and the door all come from the engine and the last bulletin in our record. */
export function WaitingRoom() {
  const [category, setCategory] = useState<Category>("F4"), [column, setColumn] = useState<Column>("PH"), [ahead, setAhead] = useState(9);
  const cell = figures.lines[`final ${category} ${column}`].at, base = isDate(cell) ? cell : "2020-01-01", priority = add(base, ahead), c = { category, column, priority }, state = standing(priority, cell), f = forecast(c, "final", figures.last, cell);
  const spot = (m: number) => 22 + (Math.min(m, farthest) / farthest) * 54, mine = state !== "waiting" ? 12.5 : ahead > farthest ? 85 + ((ahead - farthest) / (far - farthest)) * 10 : spot(Math.max(1, ahead));
  const say = state !== "waiting" ? "Date reached" : f?.kind === "range" ? `${sayMonths(f.low)} to ${f.high ? sayMonths(f.high) : "more than 11 years"}` : "Too far to say";
  const why = state !== "waiting" ? "This priority date is earlier than the date at the window. A lawyer decides the next step."
    : f?.kind === "range" ? `An estimate, not a promise. In our replay the truth fell inside ranges like this ${f.score.insideAtWorst} to ${f.score.inside} times in 100.`
    : f?.kind === "far" && f.why === "thin" ? "This line has not covered that distance often enough in 11 years for an honest range." : `We stop at ${farthest} months of dates. Past the door, 11 years of bulletins can't tell.`;
  return (
    <>
      <div className="room" role="img" aria-label={`A waiting room. The sign at the window says ${sayCell(cell)}. Your client's priority date is ${sayDate(priority)}. ${say}.`}>
        <div className="outside" /><div className="doorframe"><span>{farthest} months</span></div>
        <div className="window"><p>Now at<b>{sayCell(cell)}</b></p><div className="glass"><i /><i /></div></div>
        {folk.map(([coat, hair, has, skin], i) => { const at = (i + 1) * 3; return Math.abs(at - ahead) > 1 && <div key={i} className="folk" style={{ left: `${spot(at)}%`, scale: String([.92, 1, .86, .97, .9, 1, .94, .98][i]) }}><Person coat={coat} hair={hair} has={has} skin={skin} /></div>; })}
        {[91, 97].map((x, i) => <div key={x} className="folk out" style={{ left: `${x}%` }}><Person coat={i ? "#6a7f58" : "#5a5f8a"} hair="#2b1d17" skin={i ? "#8f5b3c" : "#e0b48f"} /></div>)}
        <div className="folk me" style={{ left: `${mine}%` }}><Person coat="#1d2b53" hair="#3a2a20" you /></div>
      </div>
      <form className="ticket" onSubmit={(e) => e.preventDefault()} aria-label="Your client's place in line">
        <p className="ticket-date"><label htmlFor="walk">Priority date</label><output htmlFor="walk">{sayDate(priority)}</output></p>
        <input id="walk" type="range" min={-back} max={far} value={ahead} onChange={(e) => setAhead(Number(e.target.value))} aria-valuetext={`${sayDate(priority)}. ${say}`} />
        <fieldset className="picks"><legend>Category</legend>{categories.map((k) => <label key={k} title={categoryName[k]}><input type="radio" name="category" checked={k === category} onChange={() => setCategory(k)} /><span>{k}</span></label>)}</fieldset>
        <fieldset className="picks"><legend>Column in the bulletin</legend>{columns.map((k) => <label key={k}><input type="radio" name="column" checked={k === column} onChange={() => setColumn(k)} /><span>{k === "ROW" ? "All other" : columnName[k].split(" ")[0]}</span></label>)}</fieldset>
        <div className="ticket-say" aria-live="polite"><p><b>{say}</b></p><p>{why}</p></div>
        <small>Dates at the window: {sayMonth(figures.last)}, final action table, from an open copy that nobody has compared with the official pages yet.</small>
      </form>
    </>
  );
}
