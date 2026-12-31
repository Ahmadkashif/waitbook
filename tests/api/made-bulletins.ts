import type { Grid } from "@/engine/types";
import { sampleGrid } from "@/product/seed";
import { bulletinText } from "../unit/made";
import type { Person } from "./helpers";

export const plain = () => sampleGrid(1);
export async function addBulletin(p: Person, month: string, grid: Grid = plain()): Promise<string> {
  return (await p.ok("POST", "/api/bulletins", { text: bulletinText(month, grid) })).id;
}
/** Pastes, looks at every unusual cell and confirms. */
export async function confirmBulletin(p: Person, month: string, grid: Grid = plain(), uscis?: "final" | "filing"): Promise<string> {
  const id = await addBulletin(p, month, grid), looked = ["final", "filing"].flatMap((t) => ["F1", "F2A", "F2B", "F3", "F4"].flatMap((c) => ["ROW", "CN", "IN", "MX", "PH"].map((k) => `${t} ${c} ${k}`)));
  await p.ok("POST", `/api/bulletins/${id}/confirm`, { looked });
  if (uscis) await p.ok("POST", `/api/bulletins/${id}/uscis`, { uscis, link: "https://www.uscis.gov/visa-bulletin-charts" });
  return id;
}
