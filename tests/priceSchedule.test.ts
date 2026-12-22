import assert from 'node:assert/strict';
import test from 'node:test';
import { msUntilNextPriceRefresh } from '../src/lib/priceSchedule.ts';

const at = (iso: string) => Date.parse(iso);
const min = 60_000;

test('waits for the 12:00 IST run plus settle time', () => {
  assert.equal(msUntilNextPriceRefresh(at('2026-12-22T02:20:00Z')), (4 * 60 + 15) * min);
});

test('after the noon run, waits for the midnight IST run', () => {
  assert.equal(msUntilNextPriceRefresh(at('2026-12-22T06:40:00Z')), (11 * 60 + 55) * min);
});

test('after the midnight run, rolls over to the next day', () => {
  assert.equal(msUntilNextPriceRefresh(at('2026-12-22T23:00:00Z')), (7 * 60 + 35) * min);
});

test('never schedules sooner than a minute', () => {
  assert.equal(msUntilNextPriceRefresh(at('2026-12-22T06:34:30Z')), 1 * min);
});
