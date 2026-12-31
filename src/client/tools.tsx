"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { type Language, languages } from "@/engine/cases";
import { Field, Form } from "./form";
import { send } from "./send";

export const Print = () => <button type="button" className="quiet" onClick={() => window.print()}>Print</button>;
export function MonthPick({ months, now }: { months: { month: string; name: string }[]; now: string }) {
  const router = useRouter(), id = useId();
  return <p className="monthpick"><label htmlFor={id}>Bulletin</label><select id={id} value={now} onChange={(e) => router.push(`/app?month=${e.target.value}`)}>{months.map((m) => <option key={m.month} value={m.month}>{m.name}</option>)}</select></p>;
}
/** Drafts the letter for one case and month and opens it. */
export function DraftLetter({ matter, month, language, choose }: { matter: string; month: string; language: Language; choose?: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [lang, setLang] = useState(language), id = useId();
  const go = async () => {
    setBusy(true); setError("");
    try { window.location.assign(`/app/letters/${(await send<{ id: string }>("/api/letters", { matter, month, language: lang })).id}`); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return <span data-part="do" className={choose ? "draft" : undefined}>{choose && <><label htmlFor={id}>Letter in</label> <select id={id} value={lang} onChange={(e) => setLang(e.target.value as Language)}>{Object.entries(languages).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select> </>}<button type="button" disabled={busy} onClick={go}>Draft letter</button><span role="alert">{error}</span></span>;
}
export function Decide({ matter, month, what, name }: { matter: string; month: string; what?: string; name: string }) {
  const router = useRouter();
  return (
    <details className="decide"><summary>{what ? "Change the decision" : "Write down the decision"}<span className="sr"> for {name}</span></summary>
      <Form button="Save decision" action={async (v) => { await send("/api/handled", { matter, month, what: v.what }); router.refresh(); return "Saved."; }}><Field label="What did you decide?" name="what" defaultValue={what} maxLength={500} /></Form>
    </details>
  );
}
export function UsRecord({ id, now, link, page }: { id: string; now: "final" | "filing" | null; link: string; page: string }) {
  const router = useRouter();
  return (
    <Form className="uscis" button="Save" action={async (v) => { await send(`/api/bulletins/${id}/uscis`, { uscis: v.uscis, link: v.link }); router.refresh(); return "Saved."; }}>
      <fieldset><legend>Which table does USCIS name for family cases this month?</legend>
        {([["final", "Final action dates"], ["filing", "Dates for filing"]] as const).map(([k, n]) => <p className="check" key={k}><label><input type="radio" name="uscis" value={k} defaultChecked={now === k} required /> {n}</label></p>)}</fieldset>
      <Field label="The page where you read it" name="link" type="url" defaultValue={link || page} hint="It has to be on uscis.gov." maxLength={500} />
    </Form>
  );
}
export function VerdictForm({ path, method = "POST", language, name = "", remark = "", then }: { path: string; method?: string; language: string; name?: string; remark?: string; then?: string }) {
  const router = useRouter();
  return (
    <Form className="verdict" button="Save what I found" done={() => (then ? window.location.assign(then) : router.refresh())} action={async (v) => { await send(path, { verdict: v.verdict, checker: v.checker, remark: v.remark, speaks: v.speaks === "yes" }, method); return "Saved."; }}>
      <fieldset><legend>Is the {language} right?</legend>
        <p className="check"><label><input type="radio" name="verdict" value="good" required /> Yes, a client would understand it, and it says what the English says</label></p>
        <p className="check"><label><input type="radio" name="verdict" value="change" /> Something should change</label></p></fieldset>
      <Remark was={remark} />
      <Field label="Your name" name="checker" defaultValue={name} maxLength={100} hint="The firm will see it beside the wording." />
      <p className="check"><label><input type="checkbox" name="speaks" value="yes" required /> I speak {language}</label></p>
    </Form>
  );
}
function Remark({ was }: { was: string }) { const id = useId(); return <p data-part="field"><label htmlFor={id}>What should change, or anything else (optional)</label><textarea id={id} name="remark" rows={4} maxLength={3000} defaultValue={was} /></p>; }

export function LetterDesk({ id, subject, body, sent, warn, locale }: { id: string; subject: string; body: string; sent: boolean; warn: string; locale: string }) {
  const router = useRouter(), [say, setSay] = useState(""), [error, setError] = useState(""), [aware, setAware] = useState(false), area = useId();
  const act = async (f: () => Promise<unknown>, ok: string) => { setSay(""); setError(""); try { await f(); setSay(ok); router.refresh(); } catch (e) { setError((e as Error).message); } };
  const v = (n: string) => ((document.getElementById(`${area}-form`) as HTMLElement).querySelector(`[name=${n}]`) as HTMLInputElement).value;
  // What is on the screen is what gets marked and downloaded, also when nobody pressed Save.
  const keep = async () => { if (!sent && (v("subject") !== subject || v("body") !== body)) await send(`/api/letters/${id}`, { subject: v("subject"), body: v("body") }, "PATCH"); };
  const word = `/api/letters/${id}/docx`;
  const copy = async () => { try { await navigator.clipboard.writeText(`${v("subject")}\n\n${v("body")}`); setSay("Copied."); } catch { setError("Your browser did not allow copying. Select the text and copy it."); } };
  return (
    <div className="letterdesk" id={`${area}-form`}>
      <Form button="Save changes" action={async (v) => { if (sent) throw new Error("This letter is marked as sent. Take the mark off before you change it."); await send(`/api/letters/${id}`, { subject: v.subject, body: v.body }, "PATCH"); router.refresh(); return "Saved."; }}>
        <Field label="Subject" name="subject" defaultValue={subject} readOnly={sent} maxLength={300} lang={locale} />
        <p data-part="field"><label htmlFor={area}>Letter</label><textarea id={area} name="body" lang={locale} required rows={20} maxLength={10000} defaultValue={body} readOnly={sent} /></p>
      </Form>
      <div className="acts"><button type="button" className="quiet" onClick={copy}>Copy text</button><a className="button plain" href={word} download onClick={(e) => { if (sent || (v("subject") === subject && v("body") === body)) return; e.preventDefault(); act(async () => { await keep(); window.location.assign(word); }, "Saved and downloaded."); }}>Download for Word</a></div>
      <div className="sentbox">{sent
        ? <button type="button" className="quiet" onClick={() => act(() => send(`/api/letters/${id}`, { sent: false }, "PATCH"), "The mark is off.")}>Take the sent mark off</button>
        : <><p>Waitbook never writes to your clients. Send the letter your own way, then mark it here.</p>{warn && <p className="check"><label><input type="checkbox" checked={aware} onChange={(e) => setAware(e.target.checked)} /> {warn} I know, and I take care of it.</label></p>}<button type="button" onClick={() => act(async () => { await keep(); await send(`/api/letters/${id}`, { sent: true, aware }, "PATCH"); }, "Marked as sent.")}>Mark as sent</button></>}</div>
      <p role="status" data-part="note">{say}</p><p role="alert">{error}</p>
    </div>
  );
}
