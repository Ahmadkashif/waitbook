import type { Metadata } from "next";
import Link from "next/link";
import { categories, categoryName } from "@/engine/types";
import { officialIndex, uscisPage } from "@/product/bulletins";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Help", description: "How to paste a Visa Bulletin, read the two tables, bring in your cases, and get the letters checked by a speaker." };
const parts: [string, string, [string, React.ReactNode][]][] = [
  ["bulletin", "The bulletin", [
    ["Why do I have to paste it?", <>The State Department&apos;s site does not let programs read it, so a person opens <a href={officialIndex}>the page</a>. It also means that someone at your office has seen the real dates before a client hears about them.</>],
    ["It says a cell could not be read", "Type it as the bulletin prints it: 15JAN07, C for Current or U for Unavailable. We leave a cell empty when a letter or number is unclear."],
    ["We found a mistake after confirming", "Open the bulletin and choose \"Correct a cell\". Every case is compared again at once, and the history keeps the old date and your name. Look at letters you drafted before the correction."],
    ["Can I add old months?", "Yes, in any order. Changes are always counted from the last confirmed month before."]]],
  ["tables", "The two tables", [
    ["What is the difference?", "The final action table says who can get a green card or visa now. The table for filing says who may hand in papers early. Reaching the second one is not an approval."],
    ["Why do you ask which table USCIS named?", <>Inside the US, the table for filing counts only in months when USCIS says so on <a href={uscisPage}>its own page</a>. Record it once a month and every case inside the US follows.</>],
    ["The client's date is the same day as the table's", "Then they are still waiting. The date has to be earlier."]]],
  ["cases", "Your cases", [
    ["Which column do I choose?", "The lawyer decides. It is mostly the country where the person was born, and sometimes a husband's, wife's or parent's country counts instead."],
    ["Can I keep work visas here?", "No. Only the five family categories."],
    ["What should I leave out?", "A-numbers, passport numbers and anything about health or arrests. A name or your own code is enough."],
    ["A child is close to 21", "Tick the box on the case. We remind you at every change. We don't work out the age, because the rule has exceptions that need a lawyer."]]],
  ["letters", "Letters and languages", [
    ["Do you send anything to our clients?", "Never. You download the letter or copy it, and you send it."],
    ["How do we get the Spanish checked?", "Open Languages, make a link and send it to someone who speaks it. They read all seven letters beside the English and answer with their name. They see no client."],
    ["The Word file has a note at the top", "Nobody has checked that language yet, or the checker asked for a change. Take the note out only if you have read the letter yourself or had it read."]]],
];
export default function Page() {
  return (
    <Site wide>
      <section className="help-top"><div className="wrap"><h1>Help</h1><dl>{categories.map((c) => <div key={c}><dt>{c}</dt><dd>{categoryName[c]}</dd></div>)}</dl></div></section>
      <section className="answers"><div className="wrap"><nav aria-label="Questions"><ul>{parts.map(([id, n]) => <li key={id}><a href={`#${id}`}>{n}</a></li>)}</ul></nav>
        <div>{parts.map(([id, n, qs]) => <section key={id} id={id}><h2>{n}</h2>{qs.map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}</section>)}<p>Something else? <Link href="/contact">Write to us</Link>. If you are waiting for a visa yourself, ask your own lawyer: we can&apos;t advise you.</p></div></div></section>
    </Site>
  );
}
