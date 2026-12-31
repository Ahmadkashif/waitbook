import { scores } from "../engine/scores";
const both = scores.filter((s) => s.table === "both");
/** How far off the middle of the range was, beside the usual sum, on the waits where both give an answer. */
export const MissChart = () => (
  <figure className="miss"><table><caption>Typical miss, in months, by how far back in the line the client stood</caption><thead><tr><th scope="col">Months of dates to go</th><th scope="col">Waitbook, and the 12-month sum</th></tr></thead>
    <tbody>{both.map((s) => <tr key={s.from}><th scope="row">{s.from} to {s.to}</th><td><span className="bit ours" style={{ width: `${(s.missWhereBoth / 14) * 100}%` }}><b>{s.missWhereBoth}</b></span><span className="bit sum" style={{ width: `${(s.missYearPace / 14) * 100}%` }}><b>{s.missYearPace}</b></span></td></tr>)}</tbody></table>
    <figcaption><i className="ours" /> Waitbook <i className="sum" /> Pace of the last 12 months, carried on</figcaption></figure>
);
