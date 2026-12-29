import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanNumberText, settleNumber } from '../src/lib/numberText.ts';

test('calculator boxes accept only digits, one decimal point where allowed, and no leading zeros', () => {
  assert.equal(cleanNumberText('-33', false), '33');
  assert.equal(cleanNumberText('000', false), '0');
  assert.equal(cleanNumberText('00', false), '0');
  assert.equal(cleanNumberText('0700', false), '700');
  assert.equal(cleanNumberText('1e5', false), '15');
  assert.equal(cleanNumberText('5,000', false), '5000');
  assert.equal(cleanNumberText('12.5', false), '125');
  assert.equal(cleanNumberText('12.5.3', true), '12.53');
  assert.equal(cleanNumberText('.5', true), '0.5');
  assert.equal(cleanNumberText('00.5', true), '0.5');
  assert.equal(cleanNumberText('', true), '');
  assert.equal(cleanNumberText('9'.repeat(20), false).length, 12);
});

test('leaving a box settles it on a usable number', () => {
  assert.equal(settleNumber('', 5000, 1, 1e7, true), 5000, 'empty goes back');
  assert.equal(settleNumber('0', 5000, 1, 1e7, true), 1, 'below the range moves up');
  assert.equal(settleNumber('70', 12, 0, 50, false), 50, 'above the range moves down');
  assert.equal(settleNumber('7.6', 5, 1, 50, true), 8, 'years are whole');
  assert.equal(settleNumber('12.5', 12, 0, 50, false), 12.5);
});

test('a units box keeps at most 6 decimal places', () => {
  assert.equal(cleanNumberText('0.12345678', true, 16, 6), '0.123456');
  assert.equal(cleanNumberText('12.5', true, 16, 6), '12.5');
  assert.equal(cleanNumberText('.0000001', true, 16, 6), '0.000000');
});
