import type { Metadata } from "next";
import { ForgotForm } from "@/client/account-forms";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Reset your password" };
export default function Page() { return <Site narrow><h1>Reset your password</h1><ForgotForm /></Site>; }
