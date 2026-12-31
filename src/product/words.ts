const actions: Record<string, string> = {
  "case.added": "Added a case", "case.changed": "Changed a case", "case.closed": "Closed a case", "case.reopened": "Opened a case again", "case.deleted": "Deleted a case", "case.list": "Added a list of cases", "case.handled": "Wrote down a decision", "case.unhandled": "Took a decision back",
  "bulletin.read": "Started a bulletin", "bulletin.corrected": "Corrected a bulletin", "bulletin.confirmed": "Confirmed a bulletin", "bulletin.removed": "Removed a bulletin", "bulletin.uscis": "Recorded the table USCIS named",
  "letter.drafted": "Drafted a letter", "letter.changed": "Changed a letter", "letter.sent": "Marked a letter as sent", "letter.unsent": "Took the sent mark off a letter", "letter.deleted": "Deleted a letter",
  "wording.checked": "Checked the wording", "wording.cleared": "Cleared a wording check", "link.made": "Made a link for a language checker", "link.renewed": "Replaced a checker's link", "link.stopped": "Switched off a checker's link", "link.off": "Switched off a checker's link",
};
/** Kit steps such as "member.invited" have no line above and are still readable. */
export const tellAction = (a: string) => actions[a] ?? (a[0].toUpperCase() + a.slice(1)).replace(/[._]/g, " ");
const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const when = (iso: string) => `${names[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}, ${iso.slice(0, 4)}, ${iso.slice(11, 16)} UTC`;
export const onDay = (iso: string) => when(iso).replace(/, \d\d:\d\d UTC$/, "");
export const n = (x: number, one: string, many = `${one}s`) => `${x.toLocaleString("en-US")} ${x === 1 ? one : many}`;
