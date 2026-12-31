import type { Language } from "../engine/cases";
import { kindName, sample } from "../engine/letters";
/** Every letter in one language beside the English, with a made-up client. */
export function WordingView({ language, name }: { language: Language; name: string }) {
  const en = sample("en");
  return <div className="wordings">{sample(language).map((s, i) => <section key={s.kind} aria-label={kindName[s.kind]}><h2>{kindName[s.kind]}</h2><div className="pair"><div lang={language}><p className="which" lang="en">{name}</p><p><b>{s.subject}</b></p>{s.body.split("\n\n").map((p, k) => <p key={k}>{p}</p>)}</div><div><p className="which">English</p><p><b>{en[i].subject}</b></p>{en[i].body.split("\n\n").map((p, k) => <p key={k}>{p}</p>)}</div></div></section>)}</div>;
}
