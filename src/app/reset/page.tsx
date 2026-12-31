import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/client/account-forms";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };
export default async function Page({ searchParams }: PageProps<"/reset">) {
  const { token } = await searchParams;
  return (
    <Site narrow>
      <h1>Choose a new password</h1>
      {typeof token === "string" ? <ResetForm token={token} /> : <p>This link is not complete. <Link href="/forgot">Ask for a new one</Link>.</p>}
    </Site>
  );
}
