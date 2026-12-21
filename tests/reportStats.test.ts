import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDebtReport, buildPortfolioReport } from '../src/lib/reportStats.ts';

const holding = (id: string, shares: number, current: number, paid: number | null, updated: string | null = null) => ({
  id, name: id, symbol: `${id}.NS`, shares, current_price: current, purchase_price: paid, updated_at: updated,
});

test('portfolio report uses what was paid and the latest price', () => {
  const report = buildPortfolioReport([
    holding('tcs', 2, 150, 100, '2026-12-20T00:00:00Z'),
    holding('infy', 1, 80, 100, '2026-12-21T06:30:00Z'),
  ]);
  assert.equal(report.invested, 300);
  assert.equal(report.value, 380);
  assert.equal(report.gain, 80);
  assert.ok(Math.abs(report.returnPct! - 26.666) < 0.01);
  assert.equal(report.best?.id, 'tcs');
  assert.equal(report.worst?.id, 'infy');
  assert.equal(report.holdings[0].id, 'tcs');
  assert.ok(Math.abs(report.largestShare - (300 / 380) * 100) < 1e-9);
  assert.equal(report.lastUpdated, '2026-12-21T06:30:00Z');
});

test('missing purchase price counts as bought at the current price', () => {
  const report = buildPortfolioReport([holding('one', 3, 50, null)]);
  assert.equal(report.invested, 150);
  assert.equal(report.returnPct, 0);
  assert.equal(report.worst, null);
});

test('empty inputs give zeros, never invented figures', () => {
  const portfolio = buildPortfolioReport([]);
  assert.equal(portfolio.value, 0);
  assert.equal(portfolio.returnPct, null);
  assert.equal(portfolio.best, null);
  const debt = buildDebtReport([]);
  assert.equal(debt.count, 0);
  assert.equal(debt.payoffMonths, null);
});

test('debt report weights the rate by balance and projects payoff at minimums', () => {
  const report = buildDebtReport([
    { id: 'card', name: 'Card', balance: 1000, interest_rate: 36, minimum_payment: 100 },
    { id: 'loan', name: 'Loan', balance: 3000, interest_rate: 12, minimum_payment: 150 },
  ]);
  assert.equal(report.totalDebt, 4000);
  assert.equal(report.monthlyMinimum, 250);
  assert.equal(report.averageRate, 18);
  assert.equal(report.highestRate?.id, 'card');
  assert.ok(report.payoffMonths !== null && report.payoffMonths > 0);
  assert.ok(report.avalancheSaving >= 0);
});

test('minimums below the interest never claim a payoff date', () => {
  const report = buildDebtReport([{ id: 'x', name: 'X', balance: 100000, interest_rate: 36, minimum_payment: 100 }]);
  assert.equal(report.payoffMonths, null);
});

test('no best or weakest label when every holding returned the same', () => {
  const report = buildPortfolioReport([holding('a', 1, 110, 100), holding('b', 2, 110, 100)]);
  assert.equal(report.best, null);
  assert.equal(report.worst, null);
});
