import type { MetadataRoute } from "next";
import { env } from "@/server/env";
export const dynamic = "force-dynamic";
export default (): MetadataRoute.Sitemap => ["", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${env.appUrl}${p}`, changeFrequency: "weekly" }));
