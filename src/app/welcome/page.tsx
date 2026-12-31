import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WorkspaceForm } from "@/client/account-forms";
import { pageUser } from "@/server/page";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Set up your office" };
export default async function Page() {
  if (!(await pageUser())) redirect("/sign-in");
  return <Site narrow><h1>Set up your office</h1><p>Were you invited? Open the link in your invitation instead.</p><WorkspaceForm /></Site>;
}
