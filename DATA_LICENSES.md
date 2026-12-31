# Data, fonts and code we use

## In this repository
| What | Where | Licence | Words of the licence |
|---|---|---|---|
| Movement figures of 50 lines, October 2015 to January 2027, worked out from `visa-bulletin-data` by armanckeser, commit `af4757e`, copy of December 31, 2026 | `src/engine/figures.ts`, `src/engine/scores.ts`, `measure/result.json` | CC0 1.0 | "The data in data/ and raw/ is dedicated to the public domain under CC0 1.0 Universal" |
| Clients, letters, bulletins and answers in the sample, tests and pictures | `src/product/seed.ts`, `tests/` | Made up for this product | |
| Letters in five languages | `src/engine/letters.ts` | Written for this product. No speaker has checked the four that are not English | |
| Overpass font | `public/fonts/`, from the npm package `@fontsource-variable/overpass` | SIL Open Font License 1.1 | "The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves." Full text in `public/fonts/OFL-Overpass.txt` |
| Drawings and logo | `src/`, `brand/` | Drawn for this product | |

The past bulletins themselves are not in this repository. They are works of the United States government, which has no copyright in them there (17 USC 105). To score the ranges again, get `visa_bulletin.csv` from <https://github.com/armanckeser/visa-bulletin-data> and give its path to `npm run measure`.

**How good is that table?** Its author collected part of it from archive copies, because the official site blocks programs. Nobody has compared it with the official bulletins yet. The ranges and the picture on the home page rest on it. The monthly comparison does not: it uses the bulletin that an office pastes and confirms.

## Not used
- The official site does not let programs in, so nothing here fetches from it. The app shows links that a person opens.
- The download code and raw pages of `visa-bulletin-data` are not used or copied.

## Downloaded when you install
Next.js, React, better-auth, better-sqlite3, fflate, file-type, nodemailer, stripe, zod and what they need. Licences are MIT, Apache-2.0, ISC, BSD, 0BSD, MIT-0, MPL-2.0 (lightningcss), LGPL-3.0-or-later (the libvips library inside sharp, used unchanged) and CC-BY-4.0 (caniuse-lite data). No package is limited to non-commercial use.
