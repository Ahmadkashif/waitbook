import { sayFiling } from "@/engine/check";
import { sayMonths } from "@/engine/forecast";
import { columnName, sayCell, sayMonth } from "@/engine/types";
import { entries, eventName } from "@/product/board";
import { confirmed } from "@/product/bulletins";
import type { Handled, Matter } from "@/product/rows";
import { api, download } from "@/server/api";
import { notFound } from "@/server/errors";
import { csv } from "@/server/export";

/** The month as a spreadsheet: every open case, what the bulletin says about it, and who dealt with it. */
export const GET = api(({ ws, req }) => {
  const all = confirmed(ws.data), month = new URL(req.url).searchParams.get("month") ?? all[0]?.month, b = all.find((x) => x.month === month);
  if (!b) throw notFound("That month's bulletin");
  const rows = entries(ws.data.list<Matter>("matter", { where: { closed: 0 }, order: "client", limit: 5000 }), b, all, ws.data.list<Handled>("handled", { limit: 1e6 })).sort((x, y) => Number(!!(y.due ?? y.event)) - Number(!!(x.due ?? x.event))).map((l) => {
    const f = l.forecast, h = l.decision, event = l.due?.event ?? l.event;
    return {
      Client: l.matter.client, "File number": l.matter.ref, Category: l.matter.category, "Bulletin column": columnName[l.matter.column_code], "Priority date": l.matter.priority, Bulletin: sayMonth(b.month),
      "Final action date": sayCell(l.final.cell), "Date for filing": sayCell(l.dates.cell), Change: event ? `${eventName[event]}${l.due?.late ? ` (since ${sayMonth(l.due.since)}, no decision yet)` : ""}` : "", "What it means": sayFiling[l.filing],
      "Estimate only": f?.kind === "range" ? `${sayMonths(f.low)} to ${f.high ? sayMonths(f.high) : "more than 11 years"}` : f ? "Too far to say" : "", "Child near 21": l.matter.child ? "Lawyer checks the age limit" : "",
      Decision: h?.what ?? "", "Decided by": h ? `${h.by_name}${h.month === b.month ? "" : ` (${sayMonth(h.month)})`}` : "", Source: b.sample ? "Made-up sample bulletin" : b.link,
    };
  });
  return download("\uFEFF" + csv(["Client", "File number", "Category", "Bulletin column", "Priority date", "Bulletin", "Final action date", "Date for filing", "Change", "What it means", "Estimate only", "Child near 21", "Decision", "Decided by", "Source"], rows), `Waitbook ${b.month}.csv`, "text/csv; charset=utf-8");
});
