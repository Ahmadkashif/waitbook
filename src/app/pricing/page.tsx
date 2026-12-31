import type { Metadata } from "next";
import Link from "next/link";
import { Price } from "@/client/price";
import { product } from "@config";
import { Site } from "@/product/shell";
const [a, , c] = product.plans;
export const metadata: Metadata = { title: "Pricing", description: `From $${a.monthly} a month for an office with ${a.limits.cases} waiting family cases. ${product.trialDays} days free, no card.` };
export default function Page() {
  return (
    <Site wide>
      <section className="pricing"><div className="wrap"><h1>One price for the office, not for each person</h1><Price /></div></section>
      <section className="price-notes"><div className="wrap"><div><h2>What counts as a case</h2><p>One client with one priority date. New bulletins, letters and language checks cost nothing more. Delete a case and its place is free again.</p></div><div><h2>If you stop</h2><p>The plan ends with the month you paid for. You can still open everything and download it.</p></div>
        <div><h2>You may not need this</h2><p>With ten waiting clients, a spreadsheet and ten minutes a month will do. If your case system already compares both tables, tells you when a date goes back and shows the bulletin it used, stay with it.</p><p>More than {c.limits.cases.toLocaleString("en-US")} cases? <Link href="/contact">Write to us</Link> with the number.</p></div></div></section>
    </Site>
  );
}
