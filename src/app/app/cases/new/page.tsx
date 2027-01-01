import type { Metadata } from "next";
import Link from "next/link";
import { CaseForm } from "@/client/case-form";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Add a case" };
export default async function Page() {
  const ws = await pageWorkspace();
  return <div className="narrowform"><h1>Add a case</h1><p>Have a list already? <Link href="/app/import">Add it in one go</Link></p><CaseForm today={today(ws)} /></div>;
}
