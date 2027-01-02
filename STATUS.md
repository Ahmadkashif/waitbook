# Status

Waitbook, first version. Checked January 2, 2027. Port 5220.

## Tests
- Unit and API: 140 passed, 18 files, with each office on its own time zone.
- Browser: 24 passed, 12 journeys on laptop and phone.
- `npm audit`: 0 known problems.
- `tests/api/isolation.test.ts` uses this product's own cases to prove that offices are apart.

## Acceptance criteria
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to a sent letter after two bulletins, without help | Met | `tests/e2e/journey.spec.ts`, laptop and 360 px |
| 2 | The comparison is exact in both tables, with Current and Unavailable | Met | `tests/unit/engine.test.ts`. The browser journey sets the table to the client's own day and sees the case leave the list |
| 3 | Rule, month, name and link beside each result | Met | Case page, browser and API tests |
| 4 | Pasted bulletins are read in several layouts, and a smudged cell stays empty | Met on made-up text | `engine.test.ts`, browser journey |
| 5 | No confirming with an empty or an unticked odd cell | Met | API tests and browser journey |
| 6 | Lines that go back or stop are found, also across a missing month | Met | `engine.test.ts`, `tests/api/waitbook.test.ts` |
| 6b | A change that nobody decided about stays on the list in every later month, in the email and in the spreadsheet too | Met | `tests/api/still-waiting.test.ts`, browser journey on both sizes |
| 7 | The filing table counts inside the US only when recorded | Met | API tests, browser test on the sample |
| 8 | A range with its record, or "too far to say" | Met | `tests/unit/forecast.test.ts` |
| 9 | Ranges scored by replay with a method fixed beforehand | Met | `measure/METHOD-FROZEN.md`, `measure/result.json`, `README.md`, the method page |
| 10 | Lists are read in the browser, unclear rows are asked, doubles are left out | Met | `tests/unit/cases.test.ts`, API tests, browser journey |
| 11 | Letters in five languages that say who checked them | Met for the mechanics | Browser tests draft each language and read the Word file. The wording has no speaker's check |
| 12 | Isolation for every address with an id | Met | `tests/api/isolation.test.ts` |
| 13 | axe WCAG 2.1 AA at 360 and 1280 px, no outside key | Met | Browser tests visit every page. All tests run without keys |

## Check before launch
- **Paste a real bulletin.** The official site does not let programs in, so the reader was tested on made-up text in the bulletin's layout. Paste several real months and compare every cell.
- **Read the rule in the bulletin's own words.** We have "earlier than" from a search summary only.
- **Compare some months of the past table** with the official bulletins. Nobody has done it.
- **A speaker** for Spanish, Tagalog, Chinese and Hindi. Until then every letter in those languages says that nobody has checked it.

## Not proven
- A filing date that was open already in the very first bulletin is listed in that month only. Later months treat it as the starting point.
- **The ranges beat the simple way by a little, not by much**, and they are very wide. For waits of 19 to 24 months of dates the truth was inside 79 times in 100, and 59 if every wait still open ends late.
- Eleven years hold few separate long stretches. A new law or a stop would break the pattern.
- "Unavailable" never appears in the past family tables. It was tested with made-up tables.
- Age limits of children are not worked out.
- The five family categories only. No immediate relatives, no work visas.
- Docketwise says that it tracks priority dates too. We have not seen how far that goes.
- Stripe: the tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.
- No law office has used it.

## Needs a lawyer
- `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and say so in the code.
- The letters in `src/engine/letters.ts`, and what the app tells a person to do next in `src/product/board.ts`.

## The owner must supply
Web address, mail server, contact address, Stripe keys and three prices ($39, $89 and $149 a month), a lawyer's review, a trademark search for the name, and the checks above.

## Sample office
Every screen has something in it. The 26 clients, the letters and the four bulletins are made up. The ranges use the real past movement of the lines.

## Speed
Lighthouse on the production build, one run a page, on a computer busy with other work.
- Desktop: 100 for performance on all five pages.
- Phone setting: home 100, how it works 100, help 100, pricing 99, method 99.
- Accessibility, best practices and search: 100 on each page.
- The home page is about 235 KB on a phone with fonts and scripts, and has no photographs.
