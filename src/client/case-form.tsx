"use client";
import { type Language, languages } from "@/engine/cases";
import { categories, categoryName, columnName, columns } from "@/engine/types";
import type { Matter } from "@/product/rows";
import { Field, Form } from "./form";
import { send } from "./send";

const Pick = ({ label, name, value, options, hint, blank }: { label: string; name: string; value?: string; options: [string, string][]; hint?: string; blank?: string }) => (
  <p data-part="field"><label htmlFor={name}>{label}</label><select id={name} name={name} defaultValue={value ?? ""} required aria-describedby={hint ? `${name}-hint` : undefined}>{blank && <option value="" disabled>{blank}</option>}{options.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>{hint && <small id={`${name}-hint`}>{hint}</small>}</p>
);
export function CaseForm({ matter: m, today }: { matter?: Matter; today: string }) {
  return (
    <Form className="caseform" button={m ? "Save changes" : "Add case"} action={async (v) => {
      const given = { client: v.client, ref: v.ref, category: v.category, column_code: v.column_code, priority: v.priority, place: v.place, language: v.language as Language, child: v.child === "yes", note: v.note };
      if (m) { await send(`/api/cases/${m.id}`, given, "PATCH"); window.location.assign(`/app/cases/${m.id}`); }
      else window.location.assign(`/app/cases/${(await send<{ case: Matter }>("/api/cases", given)).case.id}`);
    }}>
      <div className="cols"><Field label="Client" name="client" defaultValue={m?.client} maxLength={120} autoComplete="off" hint="A name or your own code. Leave out A-numbers." /><Field label="File number (optional)" name="ref" defaultValue={m?.ref} required={false} maxLength={60} /></div>
      <Pick label="Category" name="category" value={m?.category} blank="Choose" options={categories.map((c) => [c, `${c}: ${categoryName[c]}`])} />
      <div className="cols"><Pick label="Column in the bulletin" name="column_code" value={m?.column_code} blank="Choose" options={columns.map((c) => [c, columnName[c]])} hint="A lawyer picks this. It is mostly the country of birth, and a husband's, wife's or parent's country can count instead." /><Field label="Priority date" name="priority" type="date" defaultValue={m?.priority} min="1970-01-01" max={today} hint="From the receipt or approval notice." /></div>
      <div className="cols"><Pick label="Where will they apply?" name="place" value={m?.place ?? "unknown"} options={[["inside", "Inside the US, with USCIS"], ["abroad", "Abroad, at a consulate"], ["unknown", "Not decided yet"]]} /><Pick label="Language for letters" name="language" value={m?.language ?? "en"} options={Object.entries(languages)} /></div>
      <p className="check"><label><input type="checkbox" name="child" value="yes" defaultChecked={!!m?.child} /> A child on this case is near 21, so a lawyer has to look at it each time</label></p>
      <p data-part="field"><label htmlFor="note">Note (optional)</label><textarea id="note" name="note" rows={3} maxLength={2000} defaultValue={m?.note} /></p>
    </Form>
  );
}
