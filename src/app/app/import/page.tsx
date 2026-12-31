import type { Metadata } from "next";
import { ImportCases } from "@/client/import";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a list of cases" };
export default async function Page() {
  await pageWorkspace();
  return <><h1>Add a list of cases</h1><p>We read the file in your browser and show you every row before anything is saved.</p><ImportCases today={new Date().toISOString().slice(0, 10)} /></>;
}
