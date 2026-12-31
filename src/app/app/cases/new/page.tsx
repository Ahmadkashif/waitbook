import type { Metadata } from "next";
import Link from "next/link";
import { CaseForm } from "@/client/case-form";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a case" };
export default async function Page() {
  await pageWorkspace();
  return <div className="narrowform"><h1>Add a case</h1><p>Have a list already? <Link href="/app/import">Add it in one go</Link></p><CaseForm today={new Date().toISOString().slice(0, 10)} /></div>;
}
