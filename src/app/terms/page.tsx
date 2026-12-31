// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Waitbook." };
export default function Page() {
  return (
    <Site text><h1>Terms</h1>
      <h2>What Waitbook is</h2><p>A tool for law offices and accredited representatives. It compares priority dates with the bulletin you confirm, estimates waiting times from past bulletins, and drafts letters. It is not a law firm and gives no legal advice. It is not part of any government office.</p>
      <h2>What you check</h2><p>You compare each bulletin with the official page before you confirm it. A lawyer picks each person&apos;s category and country, checks every child&apos;s age limit, and decides what the client does.</p>
      <h2>Estimates</h2><p>A range is not a promise. Lines stop and go back. Don&apos;t let a client plan a move, a job or a wedding around it.</p>
      <h2>Letters</h2><p>You read and send every letter, and you answer for what it says. Where nobody has checked a language, the letter says so. Taking that note out is your decision.</p>
      <h2>Your data</h2><p>It stays yours. Tell your clients that you keep it here if your rules ask you to. You can download or delete it at any time.</p>
      <h2>Paying and stopping</h2><p>Plans are paid monthly in advance. You can stop on any day, and the plan ends with the month you paid for.</p>
      <h2>Fair use</h2><p>Don&apos;t try to break in, overload the service, or use it to advise people about immigration when the law does not allow you to.</p>
      <h2>Our responsibility</h2><p>We work to keep the comparison and the sums right, and we correct a mistake when you tell us. We don&apos;t see the official page you copied from or your client&apos;s papers. Nothing here limits rights that the law does not let anyone limit.</p></Site>
  );
}
