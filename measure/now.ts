// What each line would answer today, for clients 3, 6, 12 and 24 months of dates behind the final action table.
import { figures } from "../src/engine/figures.ts";
import { forecast, sayMonths } from "../src/engine/forecast.ts";
import { categories, columns, isDate } from "../src/engine/types.ts";
for (const category of categories) for (const column of columns) {
  const at = figures.lines[`final ${category} ${column}`].at;
  if (!isDate(at)) { console.log(category, column, at); continue; }
  console.log(category, column, at, [3, 6, 12, 24].map((n) => { const f = forecast({ category, column, priority: new Date(Date.parse(at) + n * 30.4 * 864e5).toISOString().slice(0, 10) }, "final", figures.last, at)!; return f.kind === "range" ? `${sayMonths(f.low)} to ${f.high ? sayMonths(f.high) : "longer than the record"}` : f.kind === "far" ? `far (${f.why})` : "short"; }).join(" | "));
}
