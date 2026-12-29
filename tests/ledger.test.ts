import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { OversellError, enteredDay, heldOverAYear, replayTrades, returnsFor, roundUnits, trimUnits, validUnits, xirr, type Trade } from '../src/lib/ledger.ts';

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

// Edge cases found by the edge-case hunt, 29 Dec 2026.
test('a sale the lots cannot cover is refused, not a crash', () => {
  assert.throws(() => replayTrades(toTrades([['buy', '2026-01-01', 10, 100, 0], ['sell', '2026-02-01', 9.99999995, 100, 0], ['sell', '2026-03-01', 0.00000014, 100, 0]])), OversellError);
});

test('any sale with nothing held is refused, however small', () => {
  assert.throws(() => replayTrades(toTrades([['sell', '2026-01-01', 0.00000009, 1e14, 0], ['buy', '2026-02-01', 1, 100, 0]])), OversellError);
});

test('units keep 6 decimals and never show as 1e-7', () => {
  assert.equal(trimUnits(0.0000002), '0');
  assert.equal(trimUnits(0.000001), '0.000001');
  assert.equal(trimUnits(12.5), '12.5');
  assert.equal(roundUnits(0.12345678), 0.123457);
  assert.equal(validUnits(0.000001), true);
  assert.equal(validUnits(0.0000009), false);
  assert.equal(validUnits(0.1234567), false);
  assert.equal(validUnits(0.1 + 0.2), true);
});

test('"Sell all" of a 6-decimal holding sells exactly what is held', () => {
  const { units } = replayTrades(toTrades([['buy', '2026-01-01', 0.123456, 100, 0], ['buy', '2026-01-02', 0.000001, 100, 0]]));
  const replay = replayTrades(toTrades([['buy', '2026-01-01', 0.123456, 100, 0], ['buy', '2026-01-02', 0.000001, 100, 0], ['sell', '2026-02-01', roundUnits(units), 120, 0]]));
  assert.equal(replay.units < 1e-7, true);
});

test('yearly return exists for a near-total loss', () => {
  const r = xirr([{ date: '2025-01-01', amount: -100 }, { date: '2026-01-01', amount: 0.005 }]);
  assert.ok(r !== null && r < -0.9999);
});

test('yearly return found when money goes out, in, out and in again', () => {
  const r = xirr([{ date: '2024-01-01', amount: -802 }, { date: '2024-06-01', amount: 1373 }, { date: '2024-09-01', amount: 393 }, { date: '2025-01-01', amount: -698 }, { date: '2025-06-01', amount: 184 }]);
  assert.ok(r !== null);
});

test('a year is 12 calendar months, also in a leap year', () => {
  const trades = toTrades([['buy', '2024-01-01', 1, 100, 0]]);
  assert.equal(returnsFor(trades, 110, '2024-12-31').yearly, null);
  assert.notEqual(returnsFor(trades, 110, '2025-01-01').yearly, null);
});
