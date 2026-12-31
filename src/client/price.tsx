"use client";
import Link from "next/link";
import { useState } from "react";
import { product } from "@config";
/** The three plans stand on one line of cases. Move along it and the plan that holds you lights up. */
export function Price() {
  const [n, setN] = useState(80), plans = product.plans, p = plans.find((x) => n <= x.limits.cases)!;
  return (
    <div className="price-pick">
      <p data-part="field"><label htmlFor="n">Family cases waiting for a number: <output htmlFor="n">{n.toLocaleString("en-US")}</output></label><input id="n" type="range" min={20} max={2000} step={20} value={n} onChange={(e) => setN(Number(e.target.value))} /></p>
      <div className="price-plans" aria-live="polite">{plans.map((x) => <div key={x.id} className={x === p ? "on" : ""}><h2>{x.name}</h2><p className="amount">${x.monthly}</p><p>a month for the whole office</p><p>{x.limits.cases.toLocaleString("en-US")} open and closed cases<br />{x.limits.members} people</p>{x === p && <p><b>{n >= 100 ? `${Math.round((x.monthly / n) * 100)} cents` : `$${(x.monthly / n).toFixed(2)}`} a case at your number</b></p>}</div>)}</div>
      <p className="acts"><Link className="button" href="/sign-up">Start {product.trialDays} free days</Link><span>{product.trial.limits.cases} cases, {product.trial.limits.members} people, no card.</span></p>
    </div>
  );
}
