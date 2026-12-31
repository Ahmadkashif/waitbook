# Waitbook: what it does and how we know it works

Written December 31, 2026.

## Who it is for
The paralegal and the lawyer in an office with family petitions that wait years for a visa number. And the families, who get a letter they can read.

## The job
Each month the State Department publishes the Visa Bulletin: two tables, five family categories, five columns. Dates move forward, stop, and go back. Someone in the office has to find every client whose turn has come or was lost.

1. Open the sample, or sign up.
2. Add the list from the case system. Waitbook asks about any row it can't read for certain.
3. Copy the new bulletin's page and paste it. Waitbook reads both tables.
4. A person fills the cells that could not be read, looks at every cell that moved oddly, and confirms the month with their name.
5. Someone records which table USCIS named for people inside the US.
6. The month's list: lines that went back or stopped first, then dates reached, then who may be able to file.
7. The lawyer writes down a decision, or drafts a letter in the family's language, changes it, sends it their own way and marks it as sent.
8. For everybody still waiting there is a range, or "too far to say".

## What it refuses
- To give one date for a wait. It gives a range or says that it is too far off.
- To fill in a cell it could not read.
- To pick a client's country, or to guess what "F2" or "Hong Kong" means.
- To work out a child's age limit. A person marks the case, and it is shown every time.
- To say that someone inside the US may file before a person has recorded what USCIS said.
- To write to a client.
- To call a letter checked in a language that nobody has checked.

## Acceptance criteria
1. A new user goes from sign-up to a sent letter after two bulletins, with no help, on a laptop and at 360 px.
2. The comparison is exact: earlier than the date, not equal to it. It is right for a date, "Current" and "Unavailable", in both tables.
3. Every result shows the rule, the month, who confirmed it, and a link to the bulletin it came from.
4. A pasted bulletin is read whether the browser copied it with tabs, spaces or lines, and with the columns in another order. A smudged cell stays empty.
5. A bulletin can't be confirmed with an empty cell or an oddly moved cell that nobody ticked.
6. A line that goes back or stops is found, also when a month is missing in between.
7. For people inside the US, the filing table counts only in months when a person recorded that USCIS named it.
8. A wait is shown as a range with its past record beside it, or as "too far to say". Never as one date.
9. The ranges are scored by replaying the past with a method fixed beforehand, next to the pace of the last 12 months, and the limits are printed with the score.
10. A list from a spreadsheet is read in the browser. Unclear dates, categories and countries are asked, and adding the same list twice doubles nothing.
11. Letters come in five languages with the right dates. Each one says that nobody has checked the language until a speaker has, and nobody can mark it as sent without saying they know.
12. One office can't read or change another's cases, bulletins, letters, decisions or people. Tests prove it for every address with an id.
13. Every page passes axe WCAG 2.1 AA at 360 and 1280 px. The full job works with no outside key.
