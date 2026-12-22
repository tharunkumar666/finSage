import assert from 'node:assert/strict';
import test from 'node:test';
import { goalQuestions, hideFor, monthlyNeeded, type GoalFacts } from '../src/lib/goalQuestions.ts';

const now = new Date(2026, 11, 22, 12);
const goal = (over: Partial<GoalFacts> = {}): GoalFacts => ({
  id: 'g', name: 'Laptop', target_amount: 60000, current_amount: 0, target_date: null, category: 'Safety',
  created_at: '2026-12-20T00:00:00Z', updated_at: '2026-12-20T00:00:00Z', ...over,
});
const kinds = (goals: GoalFacts[], answers = [] as Parameters<typeof goalQuestions>[1]) => goalQuestions(goals, answers, now).map((q) => q.kind);

test('each situation asks its own question', () => {
  assert.deepEqual(kinds([goal()]), ['no-date']);
  assert.deepEqual(kinds([goal({ target_date: '2027-12-22' })]), ['pace']);
  assert.deepEqual(kinds([goal({ target_date: '2026-12-21' })]), ['date-passed']);
  assert.deepEqual(kinds([goal({ current_amount: 60000, target_date: '2026-12-01' })]), ['reached']);
  assert.deepEqual(kinds([goal({ target_date: '2027-06-22', created_at: '2026-06-22T00:00:00Z', current_amount: 6000 })]), ['behind']);
  assert.deepEqual(kinds([goal({ updated_at: '2026-11-01T00:00:00Z' })]), ['no-date', 'quiet']);
});

test('a goal due today is not called overdue, and an on-track goal is not called behind', () => {
  assert.deepEqual(kinds([goal({ target_date: '2026-12-22' })]), []);
  assert.deepEqual(kinds([goal({ target_date: '2027-06-22', created_at: '2026-06-22T00:00:00Z', current_amount: 29000 })]), ['pace']);
});

test('the monthly amount covers what is left by the date', () => {
  assert.equal(Math.round(monthlyNeeded(12000, '2027-12-22', '2026-12-22')!), 1001);
  assert.equal(monthlyNeeded(5000, '2026-12-25', '2026-12-22'), 5000);
  assert.equal(monthlyNeeded(5000, '2026-12-22', '2026-12-22'), null);
  assert.match(goalQuestions([goal({ target_date: '2027-12-22' })], [], now)[0].title, /₹5,004 a month/);
});

test('suggested dates are always later than the current one', () => {
  for (const saved of [0, 1, 6000]) {
    const [question] = goalQuestions([goal({ target_date: '2027-06-22', created_at: '2026-06-22T00:00:00Z', current_amount: saved })], [], now);
    assert.ok(question.suggestedDate! > '2027-06-22');
    assert.ok(question.suggestedDate! < '2028-01-01', 'never a date decades away');
  }
});

test('urgent questions come first, and the emergency fund question last and only without one', () => {
  const other = { category: 'Education' };
  assert.deepEqual(kinds([goal({ ...other, id: 'a' }), goal({ ...other, id: 'b', target_date: '2026-12-01' })]), ['date-passed', 'no-date', 'emergency-fund']);
  assert.deepEqual(kinds([goal({ category: null, name: 'Emergency money' })]), ['no-date']);
  assert.deepEqual(kinds([]), ['emergency-fund']);
});

test('not now returns after its time, and never means never', () => {
  const until = (hidden_until: string | null) => [{ question_key: 'no-date:g', hidden_until }];
  assert.deepEqual(kinds([goal()], until(hideFor(7, now))), []);
  assert.deepEqual(kinds([goal()], until(hideFor(-1, now))), ['no-date']);
  assert.deepEqual(kinds([goal()], until(null)), []);
  assert.deepEqual(kinds([goal({ id: 'other' })], until(null)), ['no-date']);
});
