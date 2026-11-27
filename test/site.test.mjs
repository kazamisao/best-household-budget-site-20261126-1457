// Tanggal Napas — consistency tests: the site's headline numbers are
// recomputed here from data.js, so a figure that drifts fails loudly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { HOUSEHOLD, TRANSACTIONS } from '../app/data.js';
import { monthStats, categoryTotals, safeDailySpend, monthsToBuffer, withDates } from '../app/model.js';

const stats = monthStats(TRANSACTIONS, HOUSEHOLD.openingBalance, HOUSEHOLD.daysInMonth);

test('the concept numbers hold: surplus 860, end balance 1180', () => {
  assert.equal(stats.income, 4650);
  assert.equal(stats.outgoings, 3790);
  assert.equal(stats.surplus, 860);
  assert.equal(stats.endBalance, 1180);
});

test('the dip: -1160 after the rent on day 3, deepest -1510 on day 9', () => {
  assert.equal(stats.rows[2].balance, -1160);
  assert.equal(stats.minBalance, -1510);
  assert.equal(stats.minDay, 9);
  assert.equal(stats.negativeDays, 22);
  assert.equal(stats.bufferNeeded, 1510);
  assert.equal(stats.culprit.id, 'rent');
});

test('categories sum to all outgoings, housing first', () => {
  const cats = categoryTotals(TRANSACTIONS);
  assert.equal(cats.reduce((s, c) => s + c.total, 0), 3790);
  assert.equal(cats[0].category, 'Housing');
  assert.equal(cats[0].total, 1480);
});

test('moving the rent to the 26th removes the dip', () => {
  const moved = monthStats(withDates(TRANSACTIONS, { rent: 26 }), HOUSEHOLD.openingBalance, HOUSEHOLD.daysInMonth);
  assert.equal(moved.minBalance, -30); // groceries + utilities before the fee
  assert.equal(moved.endBalance, 1180); // timing is not amount
});

test('safe daily spend from day 1 is zero — the month starts under water', () => {
  const spend = safeDailySpend(TRANSACTIONS, HOUSEHOLD.openingBalance, HOUSEHOLD.daysInMonth, 1);
  assert.equal(spend.nextIncomeDay, 12);
  assert.equal(spend.perDay, 0);
});

test('buffer maths: 1510 needed, 320 saved, 500/month -> 3 months', () => {
  assert.equal(monthsToBuffer(1510, 320, 500), 3);
  assert.equal(monthsToBuffer(1510, 1510, 500), 0);
});

test('site files exist and reference nothing external', () => {
  for (const f of ['index.html', 'style.css', 'data.js', 'model.js', 'app.js']) {
    assert.ok(existsSync(new URL(`../app/${f}`, import.meta.url)), f);
  }
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  assert.ok(!/https?:\/\//.test(html.replace('http://www.w3.org', '')), 'no external URLs in index.html');
  assert.ok(existsSync(new URL('../vendor/makefun-frontend.ts', import.meta.url)), 'vendor file present');
  assert.ok(existsSync(new URL('../main.ts', import.meta.url)), 'main.ts present');
});
