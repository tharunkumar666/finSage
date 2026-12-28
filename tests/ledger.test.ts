import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { OversellError, enteredDay, heldOverAYear, replayTrades, returnsFor, xirr, type Trade } from '../src/lib/ledger.ts';

// The same cases run against the database function before a release (see the PR notes).
type Case = { name: string; trades: Array<[Trade['side'], string, number, number, number]>; units?: number; cost?: number; realised?: number; error?: string };
const cases: Case[] = JSON.parse(readFileSync(new URL('./fixtures/ledgerCases.json', import.meta.url), 'utf8'));

const toTrades = (rows: Case['trades']): Trade[] => rows.map(([side, trade_date, units, price, charges], i) => ({
  id: `t${i}`, investment_id: 'h', side, trade_date, units, price, charges, created_at: `2026-12-01T00:00:0${i}Z`,
}));
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} should be ${expected}`);

for (const c of cases) {
  test(`first in, first out: ${c.name}`, () => {
    if (c.error) {
      assert.throws(() => replayTrades(toTrades(c.trades)), OversellError);
      return;
    }
    const result = replayTrades(toTrades(c.trades));
    close(result.units, c.units!);
    close(result.cost, c.cost!);
    close(result.realisedProfit, c.realised!);
  });
}

test('oversell message says what was held', () => {
  assert.throws(() => replayTrades(toTrades([['buy', '2026-01-01', 3, 100, 0], ['sell', '2026-02-01', 4, 120, 0]])), /held 3 units, so you cannot sell 4/);
});

test('long-term means more than 12 calendar months', () => {
  assert.equal(heldOverAYear('2025-03-10', '2026-03-10'), false);
  assert.equal(heldOverAYear('2025-03-10', '2026-03-11'), true);
  assert.equal(heldOverAYear('2024-02-29', '2025-02-28'), false);
  assert.equal(heldOverAYear('2024-02-29', '2025-03-01'), true);
});

test('a sale splits its profit by how long each lot was held', () => {
  const { sales } = replayTrades(toTrades([['buy', '2025-01-01', 10, 100, 0], ['buy', '2026-01-01', 10, 100, 0], ['sell', '2026-06-01', 15, 120, 0]]));
  close(sales[0].longTermProfit, 200);
  close(sales[0].shortTermProfit, 100);
  close(sales[0].longTermUnits, 10);
});

test('yearly return of a plain doubling over one year is 100%', () => {
  close(xirr([{ date: '2025-01-01', amount: -100 }, { date: '2026-01-01', amount: 200 }])!, 1);
});

test('yearly return handles losses and gives up on nonsense', () => {
  close(xirr([{ date: '2025-01-01', amount: -100 }, { date: '2026-01-01', amount: 50 }])!, -0.5);
  assert.equal(xirr([{ date: '2025-01-01', amount: -100 }]), null);
  assert.equal(xirr([{ date: '2025-01-01', amount: 100 }, { date: '2026-01-01', amount: 50 }]), null);
});

test('yearly return waits for a year of history', () => {
  const trades = toTrades([['buy', '2026-06-01', 10, 100, 0]]);
  const early = returnsFor(trades, 1100, '2026-12-01');
  assert.equal(early.yearly, null);
  close(early.overall!, 0.1);
  const later = returnsFor(trades, 1210, '2027-06-01');
  assert.ok(later.yearly !== null && Math.abs(later.yearly - 0.21) < 0.001);
});

test('overall return counts money already taken out', () => {
  // Put in 1000, sold half for 700, the rest is worth 600: 300 gained on 1000.
  const trades = toTrades([['buy', '2026-01-01', 10, 100, 0], ['sell', '2026-03-01', 5, 140, 0]]);
  close(returnsFor(trades, 600, '2026-06-01').overall!, 0.3);
});

test('entered day is the India date', () => {
  assert.equal(enteredDay({ created_at: '2026-12-28T18:31:00Z' }), '2026-12-29');
  assert.equal(enteredDay({ created_at: '2026-12-28T18:29:00+00:00' }), '2026-12-28');
});

test('a closed holding is measured to its last sale, not to today', () => {
  // Bought and sold within two weeks, more than a year ago: no yearly figure, just the plain return.
  const trades = toTrades([['buy', '2025-01-01', 10, 100, 0], ['sell', '2025-01-15', 10, 110, 0]]);
  const r = returnsFor(trades, 0, '2026-12-29');
  assert.equal(r.yearly, null);
  close(r.overall!, 0.1);
});
