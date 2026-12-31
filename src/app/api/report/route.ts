import { sayFiling } from "@/engine/check";
import { sayMonths } from "@/engine/forecast";
import { columnName, sayCell, sayMonth } from "@/engine/types";
import { eventName, lineFor } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { Handled, Matter } from "@/product/rows";
import { api, download } from "@/server/api";
import { notFound } from "@/server/errors";
import { csv } from "@/server/export";

/** The month as a spreadsheet: every open case, what the bulletin says about it, and who dealt with it. */
export const GET = api(({ ws, req }) => {
  const all = confirmed(ws.data), month = new URL(req.url).searchParams.get("month") ?? all[0]?.month, b = all.find((x) => x.month === month);
  if (!b) throw notFound("That month's bulletin");
  const done = new Map(ws.data.list<Handled>("handled", { where: { month: b.month }, limit: 5000 }).map((h) => [h.matter_id, h]));
  const rows = ws.data.list<Matter>("matter", { where: { closed: 0 }, order: "client", limit: 5000 }).map((m) => lineFor(m, b, all)).sort((x, y) => Number(!!y.event) - Number(!!x.event)).map((l) => {
    const f = l.forecast, h = done.get(l.matter.id);
    return {
      Client: l.matter.client, "File number": l.matter.ref, Category: l.matter.category, "Bulletin column": columnName[l.matter.column_code], "Priority date": l.matter.priority, Bulletin: sayMonth(b.month),
      "Final action date": sayCell(l.final.cell), "Date for filing": sayCell(l.dates.cell), Change: l.event ? eventName[l.event] : "", "What it means": sayFiling[l.filing],
      "Estimate only": f?.kind === "range" ? `${sayMonths(f.low)} to ${f.high ? sayMonths(f.high) : "more than 11 years"}` : f ? "Too far to say" : "", "Child near 21": l.matter.child ? "Lawyer checks the age limit" : "",
      Decision: h?.what ?? "", "Decided by": h?.by_name ?? "", Source: b.sample ? "Made-up sample bulletin" : b.link,
    };
  });
  return download("\uFEFF" + csv(["Client", "File number", "Category", "Bulletin column", "Priority date", "Bulletin", "Final action date", "Date for filing", "Change", "What it means", "Estimate only", "Child near 21", "Decision", "Decided by", "Source"], rows), `Waitbook ${b.month}.csv`, "text/csv; charset=utf-8");
});
