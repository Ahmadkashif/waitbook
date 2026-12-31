import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { sample } from "@/engine/letters";
import { LinePic } from "@/product/ui";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "How it works", description: "From your list of waiting families to the letters on the day a new Visa Bulletin comes out, step by step." };
export default function Page() {
  const back = sample("en").find((s) => s.kind === "back")!;
  return (
    <Site wide>
      <section className="how-top"><div className="wrap"><h1>One hour a month, on the day the bulletin comes out</h1><p className="lead">Here is that hour, from the first list to the last letter. The people are made up.</p></div></section>
      <section className="how"><div className="wrap"><ol>
        <li><div><h2>Once: put your families in</h2><p>Upload the list from your case system or type them. If a row says &quot;F2&quot; or &quot;Hong Kong&quot;, we ask you what it means. If the dates could be read two ways, we ask that too.</p></div><div className="slip"><p>T. Wong, F4, <s>Hong Kong</s></p><p><b>Which column does the lawyer use for this person?</b></p></div></li>
        <li><div><h2>Each month: paste and check</h2><p>Copy the bulletin&apos;s page and paste it. Compare the two tables with the page, tick the cells that moved oddly, and put your name to it. That takes a few minutes.</p></div><div className="slip"><p><b>Final action dates, F1 Philippines</b></p><p>Sep 22, 2013, now Jul 1, 2013. This date went back.</p></div></li>
        <li><div><h2>Record what USCIS said</h2><p>For people inside the US, the table for filing counts only in some months. Someone reads it on the USCIS page and records it with the address. Until then we ask, and nobody is told to file.</p></div><div className="slip"><LinePic priority="2010-04-12" final="2010-03-01" dates="2011-05-01" /></div></li>
        <li><div><h2>Work through the cases that changed</h2><p>Bad news comes first. Every case shows both dates and what to do. Write down what you decided and it leaves the list, with your name on it.</p></div><div className="slip"><p><b>The line went back</b></p><p>Tell the client before they make plans. If anything was filed or booked, a lawyer looks at it today.</p></div></li>
        <li><div><h2>Send the letters</h2><p>Draft one from the case, change what you like and download it for Word or copy it into your own mail. Waitbook has no button that writes to a client.</p></div><div className="slip letter-slip"><p>{back.body.split("\n\n").slice(0, 3).join(" ")}</p></div></li>
      </ol></div></section>
      <section className="close"><div className="wrap"><h2>Walk through it with 26 made-up families</h2><div><p>A new bulletin is waiting there with one cell that could not be read. Fill it in and see who moves.</p><p className="acts"><Do path="/api/sample" then="/app">Try a sample office</Do><Link href="/method">How we tested it</Link></p></div></div></section>
    </Site>
  );
}
