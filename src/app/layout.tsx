import type { Metadata } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const description = "For immigration offices with waiting families. Compare every priority date with the new Visa Bulletin, see whose date was reached or lost, and draft the letter in five languages.";
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl), title: { default: `${product.name}: whose turn is it this month?`, template: `%s | ${product.name}` }, description,
  openGraph: { type: "website", siteName: product.name, images: [{ url: "/share.png", width: 1200, height: 630, alt: "A waiting room with a line of people, a window that shows a date, and a pink ticket" }] }, twitter: { card: "summary_large_image" },
});
export const viewport = { themeColor: "#d5e4c3" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/fonts/overpass.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
