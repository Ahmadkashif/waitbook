import { sayMonth, tableName } from "@/engine/types";
import { onSite } from "@/product/bulletins";
import { Uscis } from "@/product/input";
import type { BulletinRow } from "@/product/rows";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

/** Which table USCIS named for people applying inside the US this month. A person reads it there; we never guess. */
export const POST = api(async ({ ws, params, body }) => {
  const { uscis, link } = await body(Uscis), old = ws.data.get<BulletinRow>("bulletin", params.id, "That bulletin");
  if (uscis && !onSite(link, "uscis.gov")) throw new Oops(400, "Give the address of the page on uscis.gov where you read it.");
  ws.data.update("bulletin", old.id, { uscis, uscis_link: uscis ? link : "", uscis_by: uscis ? ws.userName : null });
  ws.record("bulletin.uscis", sayMonth(old.month), old.uscis ? `${tableName[old.uscis]}, recorded by ${old.uscis_by} from ${old.uscis_link}` : "Not recorded", uscis ? tableName[uscis] : "Not recorded");
});
