import Link from "next/link";
import { Site } from "@/product/shell";
export default function NotFound() {
  return <Site narrow><h1>This page does not exist</h1><p>The link may be old, or the item was deleted.</p><p><Link href="/">Go to the home page</Link></p></Site>;
}
