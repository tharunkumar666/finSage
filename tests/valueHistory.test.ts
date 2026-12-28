import assert from 'node:assert/strict';
import test from 'node:test';
import { availableRanges, buildValuePoints, gainChange, withRealised, indiaToday, pointsInRange, shortDate, spanDays, type DailyValue } from '../src/lib/valueHistory.ts';

const row = (date: string, value: number, invested = 100): DailyValue => ({ date, value, invested });

/** One saved row a day from 1 Jan 2026, for `days` days. */
function days(count: number): DailyValue[] {
  return Array.from({ length: count }, (_, i) => row(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), 100 + i));
}

test('India date rolls over at midnight IST, not UTC', () => {
  assert.equal(indiaToday(Date.parse('2026-12-28T18:29:00Z')), '2026-12-28');
  assert.equal(indiaToday(Date.parse('2026-12-28T18:31:00Z')), '2026-12-29');
});

test('sorts saved rows and ends with the live total', () => {
  const points = buildValuePoints([row('2026-12-28', 120), row('2026-12-27', 110)], row('2026-12-29', 130));
  assert.deepEqual(points.map((p) => p.date), ['2026-12-27', '2026-12-28', '2026-12-29']);
  assert.equal(points[2].live, true);
});

test('a saved row for today gives way to the live total', () => {
  const points = buildValuePoints([row('2026-12-29', 100)], row('2026-12-29', 130));
  assert.equal(points.length, 1);
  assert.equal(points[0].value, 130);
});

test('no live point when nothing is held', () => {
  assert.equal(buildValuePoints([row('2026-12-28', 120)], row('2026-12-29', 0)).length, 1);
  assert.equal(buildValuePoints([], null).length, 0);
});

test('span counts both ends', () => {
  assert.equal(spanDays(days(1)), 1);
  assert.equal(spanDays(days(10)), 10);
  assert.equal(spanDays([]), 0);
});

test('range buttons appear only once the history is longer than them', () => {
  assert.deepEqual(availableRanges(days(20)), []);
  assert.deepEqual(availableRanges(days(30)), []);
  assert.deepEqual(availableRanges(days(31)), ['1M', 'All']);
  assert.deepEqual(availableRanges(days(200)), ['1M', '3M', 'All']);
  assert.deepEqual(availableRanges(days(400)), ['1M', '3M', '1Y', 'All']);
});

test('a range counts back from the latest point', () => {
  const inMonth = pointsInRange(days(100), '1M');
  assert.equal(inMonth.length, 30);
  assert.equal(inMonth[29].date, '2026-04-10');
  assert.equal(pointsInRange(days(100), 'All').length, 100);
});

test('gain change ignores money added', () => {
  // Worth 100 on 100 put in; later 260 worth on 200 put in: 60 of real growth, not 160.
  assert.equal(gainChange([row('2026-01-01', 100, 100), row('2026-02-01', 260, 200)]), 60);
  assert.equal(gainChange([row('2026-01-01', 100)]), null);
});

test('short dates read the way Indians write them', () => {
  assert.equal(shortDate('2026-12-28'), '28 Dec');
  assert.equal(shortDate('2026-12-28', true), '28 Dec 2026');
});

test('selling part does not read as a loss', () => {
  // Put in 100, worth 150. Then half is sold for 75 (25 profit): 50 put in, worth 75.
  const points = withRealised([row('2026-01-01', 150, 100), row('2026-01-03', 75, 50)], [{ day: '2026-01-02', profit: 25 }]);
  assert.equal(points[0].realised, 0);
  assert.equal(points[1].realised, 25);
  assert.equal(gainChange(points), 0);
});

test('a sale counts from the day it was written down, and the live point counts every sale', () => {
  const points = withRealised([row('2026-01-01', 100), { ...row('2026-01-05', 100), live: true }], [{ day: '2026-01-09', profit: 40 }]);
  assert.equal(points[0].realised, 0);
  assert.equal(points[1].realised, 40);
});
