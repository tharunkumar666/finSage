import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultNewsView, newsViewFor, nextSwitchAt, pickView } from '../src/lib/newsView.ts';

// IST is UTC+5:30, so 8:30 am IST is 03:00 UTC and 4 pm IST is 10:30 UTC.
const ist = (hhmm: string, day = '2027-01-04') => Date.parse(`${day}T${hhmm}:00+05:30`);

test('World until 8:30 am IST, India until 4 pm, then World again', () => {
  assert.equal(defaultNewsView(ist('00:00')), 'world');
  assert.equal(defaultNewsView(ist('08:29')), 'world');
  assert.equal(defaultNewsView(ist('08:30')), 'india');
  assert.equal(defaultNewsView(ist('12:00')), 'india');
  assert.equal(defaultNewsView(ist('15:59')), 'india');
  assert.equal(defaultNewsView(ist('16:00')), 'world');
  assert.equal(defaultNewsView(ist('23:59')), 'world');
});

test('the same on weekends, and whatever the device clock says', () => {
  assert.equal(defaultNewsView(ist('10:00', '2027-01-09')), 'india', 'a Saturday');
  // 10:00 in New York on 4 Jan is 8:30 pm IST.
  assert.equal(defaultNewsView(Date.parse('2027-01-04T10:00:00-05:00')), 'world');
  // 23:30 in London on 3 Jan is 5:00 am IST on 4 Jan.
  assert.equal(defaultNewsView(Date.parse('2027-01-03T23:30:00Z')), 'world');
  assert.equal(defaultNewsView(Date.parse('2027-01-04T04:00:00Z')), 'india', '9:30 am IST');
});

test('the next switch is the next 8:30 am or 4 pm IST', () => {
  assert.equal(nextSwitchAt(ist('07:10')), ist('08:30'));
  assert.equal(nextSwitchAt(ist('08:30')), ist('16:00'));
  assert.equal(nextSwitchAt(ist('15:59')), ist('16:00'));
  assert.equal(nextSwitchAt(ist('16:00')), ist('08:30', '2027-01-05'));
  assert.equal(nextSwitchAt(ist('23:45')), ist('08:30', '2027-01-05'));
});

test('a tap holds until the next switch time, then the time of day decides again', () => {
  const picked = pickView('world', ist('10:00'));
  assert.equal(newsViewFor(ist('10:00'), picked), 'world');
  assert.equal(newsViewFor(ist('15:59'), picked), 'world');
  assert.equal(newsViewFor(ist('16:00'), picked), 'world', 'World by the clock from 4 pm');
  assert.equal(newsViewFor(ist('09:00', '2027-01-05'), picked), 'india', 'next morning: back to the clock');
  const evening = pickView('india', ist('20:00'));
  assert.equal(newsViewFor(ist('23:00'), evening), 'india');
  assert.equal(newsViewFor(ist('08:30', '2027-01-05'), evening), 'india', 'clock says India too');
  assert.equal(newsViewFor(ist('16:00', '2027-01-05'), evening), 'world');
  assert.equal(newsViewFor(ist('20:00'), null), 'world');
  assert.equal(newsViewFor(ist('20:00'), { view: 'mars' as never, until: ist('23:00') }), 'world', 'a broken saved value is ignored');
});
