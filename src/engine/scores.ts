// Written by measure/replay.ts --save. How the ranges did when the past was replayed.
export type Score = { table: string; from: number; to: number; forecasts: number; inside: number; width: number; insideAtWorst: number; miss: number; missWhereBoth: number; missYearPace: number; yearPaceSilent: number };
export const replayed = { first: "2022-01", last: "2026-07", known: "2027-01" };
export const scores: Score[] = [
  {"table":"both","from":1,"to":6,"forecasts":8688,"inside":85,"width":40,"insideAtWorst":79,"miss":4.3,"missWhereBoth":3.5,"missYearPace":4.2,"yearPaceSilent":24},
  {"table":"both","from":7,"to":12,"forecasts":7738,"inside":85,"width":62,"insideAtWorst":75,"miss":7.1,"missWhereBoth":6.5,"missYearPace":8.4,"yearPaceSilent":25},
  {"table":"both","from":13,"to":18,"forecasts":6593,"inside":83,"width":77,"insideAtWorst":72,"miss":9.5,"missWhereBoth":9.2,"missYearPace":12.3,"yearPaceSilent":24},
  {"table":"both","from":19,"to":24,"forecasts":4628,"inside":79,"width":85,"insideAtWorst":59,"miss":10.9,"missWhereBoth":11.1,"missYearPace":12,"yearPaceSilent":22},
  {"table":"final","from":1,"to":6,"forecasts":4746,"inside":87,"width":40,"insideAtWorst":84,"miss":3.8,"missWhereBoth":3.2,"missYearPace":3.9,"yearPaceSilent":20},
  {"table":"final","from":7,"to":12,"forecasts":4318,"inside":87,"width":65,"insideAtWorst":79,"miss":6.7,"missWhereBoth":6,"missYearPace":7.7,"yearPaceSilent":21},
  {"table":"final","from":13,"to":18,"forecasts":3687,"inside":85,"width":82,"insideAtWorst":74,"miss":9.1,"missWhereBoth":8.1,"missYearPace":11,"yearPaceSilent":23},
  {"table":"final","from":19,"to":24,"forecasts":2716,"inside":80,"width":90,"insideAtWorst":61,"miss":11,"missWhereBoth":10.4,"missYearPace":11,"yearPaceSilent":23},
  {"table":"filing","from":1,"to":6,"forecasts":3942,"inside":82,"width":40,"insideAtWorst":74,"miss":5.3,"missWhereBoth":4.3,"missYearPace":5,"yearPaceSilent":29},
  {"table":"filing","from":7,"to":12,"forecasts":3420,"inside":81,"width":59,"insideAtWorst":70,"miss":7.9,"missWhereBoth":7.7,"missYearPace":9.7,"yearPaceSilent":29},
  {"table":"filing","from":13,"to":18,"forecasts":2906,"inside":79,"width":74,"insideAtWorst":68,"miss":10.1,"missWhereBoth":11.1,"missYearPace":13.9,"yearPaceSilent":26},
  {"table":"filing","from":19,"to":24,"forecasts":1912,"inside":78,"width":81,"insideAtWorst":56,"miss":10.7,"missWhereBoth":11.9,"missYearPace":12.6,"yearPaceSilent":21},
];
