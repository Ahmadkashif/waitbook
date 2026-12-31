// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Privacy", description: "What Waitbook keeps about law offices and their clients, why, and how to download or delete it." };
export default function Page() {
  return (
    <Site text><h1>Privacy</h1>
      <h2>What we keep</h2><p>For the people at your office: name, email and a scrambled form of the password. For each client: the name or code you typed, file number, category, bulletin column, priority date, whether they apply in the US or abroad, their language, your notes, your letters and your decisions. A log of who changed what. The network address and browser type of each sign-in.</p>
      <h2>These are sensitive facts</h2><p>That somebody is waiting for a visa can hurt them in the wrong hands. Use a code instead of a name if you like. Don&apos;t enter A-numbers, passport numbers, health or arrests.</p>
      <h2>What we do with it</h2><p>We run Waitbook for your office with it, and nothing else. We don&apos;t sell it, show ads, train models on it or look through it.</p>
      <h2>Who else sees it</h2><p>People you invite. If you pay, Stripe handles the card and we never see the number. Our email provider sends messages to your staff, and those messages hold counts and never a client&apos;s name. Our hosting company stores the data. A speaker who checks a language sees sample letters and no client.</p>
      <h2>If someone demands your data</h2><p>We tell you first unless the law forbids it, so that you can object. We hand over no more than we have to.</p>
      <h2>How long</h2><p>Until you delete it. Sample offices go after 24 hours. Deleting an office deletes its cases, letters, bulletins and history at once. Copies in backups go when those backups expire.</p>
      <h2>Your choices</h2><p>Download everything from the Office page. Download or delete your own account from the Account page. If you are a client of a law office, ask that office first. You can also <Link href="/contact">write to us</Link>.</p>
      <h2>Cookies</h2><p>One cookie keeps you signed in. There are no tracking cookies.</p></Site>
  );
}
