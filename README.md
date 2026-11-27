[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/kazamisao/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/kazamisao/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# Tanggal Napas — a household budget by the day, not by the month

Most budget sites total the month. This one dates it. Sari & Jeroen, a
renting couple in Rotterdam, earn €4.650 and spend €3.790 in November
2026 — a comfortable €860 surplus that never once feels comfortable,
because the €1.480 rent leaves on the 3rd, the first income (a €1.450
freelance fee) arrives on the 12th, and the salary lands on the 25th.
The account is under water for 22 days, bottoming out at −€1.510.

Every figure on the site is computed from the same dated transactions —
nothing is typed as a total anywhere — so the pages cannot disagree:

- **Kalender** — the month as a calendar of daily balances with a
  balance line chart; negative days are brick red; clicking a day shows
  what moved and what it left.
- **Pengeluaran** — the €3.790 by category and by date, housing first.
- **Tagihan** — every bill, income and the savings transfer with an
  editable day-of-month. Move a date and the calendar, the warnings and
  the buffer all recompute; the warning names the bill that digs the
  hole and what the lowest point would be without it.
- **Cadangan** — the buffer that makes dates stop mattering: €1.510,
  the depth of the dip, with a savings-rate slider and the honest
  safe-to-spend-per-day figure before the next income (€0 — the month
  starts under water).
- **Uji Skenario** — the fee 7 or 14 days late, the rent moved to the
  26th: each re-runs the month and compares lowest point, days under
  water, buffer needed — and the end balance, which never changes,
  because timing is not amount.

## Run it

Serve `app/` with any static server and open `index.html` — no build
step, no network requests. The hand-in program copies the site and its
screenshots to the output directory and writes the dossier:

    MAKEFUN_OUTPUT_DIR=out node main.ts

## Layout

- `app/data.js` — the household and its dated transactions.
- `app/model.js` — the arithmetic: daily balances, month statistics,
  the culprit bill, safe daily spend, buffer maths. Pure functions,
  shared with the tests.
- `app/app.js` — the five pages and their interactions.
- `test/site.test.mjs` — `node --test test/*.test.mjs` recomputes the
  headline numbers from the data, so a drifting figure fails loudly.

## License

MIT — see `LICENSE`.
