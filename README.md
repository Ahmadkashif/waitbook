# Waitbook

Waitbook tells an immigration office whose turn has come in the new Visa Bulletin. Paste the bulletin, check it, and every waiting family case is compared with both tables. Lines that went back come first. Letters are drafted in five languages for the lawyer to change and send. For everybody else there is an honest range, or "too far to say". It handles the five family categories only, gives no legal advice, and never writes to a client.

![The month's list](docs/screenshots/month.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5220
```

The database is made on first start. "Try a sample office" on the home page opens a made-up office without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Invitations and password links stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Contact page messages go to the outbox |

## Tests
```sh
npm run typecheck
npm test                       # reader, rule, ranges, letters, API, isolation between offices
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
npm run measure -- visa_bulletin.csv   # the scores below. DATA_LICENSES.md says where the table comes from
```

## Two parts, two kinds of right
**The monthly check is a rule.** A priority date has to be earlier than the date in the table. The same day is not enough. It is exact, for the bulletin a person has confirmed.

**The waiting time is an estimate.** We fixed the method on bulletins up to December 2021 (`measure/METHOD-FROZEN.md`). Then we ran it once on every month from January 2022 to July 2026, letting it see only what was known then, and looked at what had happened by January 2027.

| Months of dates still to go | Truth inside the range | At worst | Typical width of the range | Typical miss, ours | Typical miss, 12-month pace |
|---|---|---|---|---|---|
| 1 to 6 | 85 in 100 | 79 | 40 months | 3.5 months | 4.2 months |
| 7 to 12 | 85 in 100 | 75 | 62 months | 6.5 months | 8.4 months |
| 13 to 18 | 83 in 100 | 72 | 77 months | 9.2 months | 12.3 months |
| 19 to 24 | 79 in 100 | 59 | 85 months | 11.1 months | 12.0 months |

- **It beats the simple way by a little.** The simple way takes the last 12 months and carries on. The two last columns hold only the waits where both give an answer. In 22 to 25 of 100 waits the line had stood still for a year, so the simple way had none.
- **The ranges are very wide.** A wide range is right more often, so read the first and third columns together.
- **"At worst"** adds the waits that are still open and supposes that every one of them ends after the range.
- **Beyond 24 months of dates there is no range.** The same goes for a line that has not covered the distance three separate times. The app shows the recent pace as a fact and says "too far to say".
- **Thousands of forecasts are not thousands of proofs.** Lines share dates, and one month's forecast looks like the next.

**The past dates are unchecked.** They come from an open collection, partly made from archive copies. Nobody has compared it with the official bulletins. The monthly check does not use it.

## Where things are
| Folder | What |
|---|---|
| `src/engine` | Reader, rule, ranges, letters. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, offices, plans, mail, files |
| `migrations` | Database changes, run on start |
| `measure` | The replay and its result |
| `brand` | Logo and colours |

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
