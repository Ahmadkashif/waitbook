import { zoneOf } from "../server/zone.ts";

/** The time of a moment in this workspace, such as "8:05 PM EST". */
export const timeOf = (ws: { id: string }, moment: string) => new Date(moment).toLocaleTimeString("en-US", { timeZone: zoneOf(ws).zone, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
