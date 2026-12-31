import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Contact", description: "Write to Waitbook with a question, a wrong date or a better word for a letter." };
export default function Page() {
  return <Site><div className="letterpage"><div><h1>Write to us</h1><p className="lead">A question, a date that is wrong, or a better word for a letter.</p><ContactForm /></div>
    <aside><h2>Before you write</h2><p>Leave out clients&apos; names and numbers.</p><p>If a date is wrong, tell us the month, the table, the category and the column.</p><p>If you are waiting for a visa yourself, please ask a lawyer or an accredited representative. We can&apos;t look at your case.</p></aside></div></Site>;
}
