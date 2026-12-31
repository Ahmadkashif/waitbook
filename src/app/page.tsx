import Link from "next/link";
import { Do } from "@/client/account-forms";
import { WaitingRoom } from "@/client/line";
import { sample } from "@/engine/letters";
import { MissChart } from "@/product/chart";
import { Site } from "@/product/shell";

const para = (l: "es" | "tl" | "zh" | "hi") => sample(l).find((s) => s.kind === "reached")!.body.split("\n\n")[1];
export default function Home() {
  return (
    <Site wide>
      <section className="lobby"><div className="wrap lobby-in">
        <div className="lobby-words"><h1>Is it your client&apos;s turn yet?</h1>
          <p>Every month the Visa Bulletin moves some families forward and sends others back. Waitbook compares each of your family cases with it and shows you whose turn it is, whose date was lost, and what to write to them.</p>
          <p className="acts"><Do path="/api/sample" then="/app">Try a sample office</Do><Link className="button plain" href="/sign-up">Create account</Link></p></div>
        <WaitingRoom />
      </div></section>
      <section className="paste"><div className="wrap">
        <div className="paste-pic" role="img" aria-label="A strip of a pasted bulletin. Four cells were read. One was smudged and has been left empty for a person to fill in.">
          <pre aria-hidden="true">{`F3   01NOV15  01NOV15  O8AUG?2\nF4   01NOV12  08FEB07  22APR01`}</pre>
          <table aria-hidden="true"><tbody><tr><th>F3</th><td>Nov 1, 2015</td><td>Nov 1, 2015</td><td className="hole">You fill this in</td></tr><tr><th>F4</th><td>Nov 1, 2012</td><td>Feb 8, 2007</td><td>Apr 22, 2001</td></tr></tbody></table>
        </div>
        <div><h2>Paste the bulletin. Check it. Then every case is checked.</h2><p>Waitbook reads both tables out of the page you copy. A cell it can&apos;t read stays empty until a person fills it in, and a date that jumped or went back has to be ticked off by name.</p><p>After that nothing is guessed. A priority date is earlier than the date in the table or it isn&apos;t, and every answer links to the bulletin it came from.</p></div>
      </div></section>
      <section className="mornings"><div className="wrap"><h2>What you see that morning</h2>
        <ol>
          <li className="good"><h3>Date reached</h3><p>Rao, F4 India, January 8, 2007. The table says January 15.</p></li>
          <li className="good"><h3>Filing date reached</h3><p>Delgado, F2B Mexico, inside the US. She may be able to file this month, because USCIS named the filing table. She can&apos;t be approved yet.</p></li>
          <li className="bad"><h3>The line went back</h3><p>Cruz, F1 Philippines. Her date was open last month and is closed now. Call before she books anything.</p></li>
          <li className="bad"><h3>No visas this month</h3><p>Reyes, F3 Philippines. The cell says U. His daughter is near 21, so a lawyer looks today.</p></li>
        </ol><p><small>These four people are made up. You meet them in the sample office.</small></p></div></section>
      <section className="tongues"><div className="wrap">
        <div><h2>The letter, in the language they read at home</h2><p>Spanish, Tagalog, Chinese and Hindi. Each letter tells the family what changed and what not to do yet.</p><p>We wrote them, and we say plainly when nobody who speaks the language has checked them. Send a speaker a link and their name goes on the wording instead.</p><p>You read it, change it and send it. Waitbook never writes to your clients.</p></div>
        <div className="sheets">{(["hi", "zh", "tl", "es"] as const).map((l) => <p key={l} lang={l} className={`sheet ${l}`}>{para(l)}</p>)}</div>
      </div></section>
      <section className="honest"><div className="wrap">
        <div><h2>When they ask &quot;how long?&quot;</h2><p>You get a range, or &quot;too far to say&quot;. Never one date.</p><p>We replayed 2022 to 2026 as if we were living it. The middle of our range came a little closer to the truth than the usual sum, which takes the last 12 months and carries on. About one time in four that sum has no answer, because the line stood still. The ranges are wide, because the line is that uneven. <Link href="/method">See all of it, and what we don&apos;t know</Link></p></div>
        <MissChart />
      </div></section>
      <section className="close"><div className="wrap"><h2>The next bulletin is a few weeks away</h2><div><p>Put your waiting cases in before it comes out.</p><p className="acts"><Do path="/api/sample" then="/app">Try a sample office</Do><Link href="/pricing">See what it costs</Link></p></div></div></section>
    </Site>
  );
}
