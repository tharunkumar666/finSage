import assert from 'node:assert/strict';
import test from 'node:test';
import { projectGrowth } from '../src/lib/growth.ts';
import { daysUntilDue, nextStep } from '../src/lib/nextStep.ts';
import type { GoalQuestion } from '../src/lib/goalQuestions.ts';

test('a SIP headline equals the end of its chart and the standard formula', () => {
  const { points, futureValue, totalInvested, growth } = projectGrowth({ monthly: 5000, rate: 12, years: 5 });
  assert.equal(futureValue, Math.round(5000 * ((1.01 ** 60 - 1) / 0.01) * 1.01));
  assert.equal(totalInvested, 300000);
  assert.equal(points.length, 6);
  assert.deepEqual(points.at(-1), { year: 5, invested: totalInvested, growth, value: futureValue });
  assert.equal(totalInvested + growth, futureValue);
});

test('the step-up projection uses the step-up, and zero step-up is a plain SIP', () => {
  const stepped = projectGrowth({ monthly: 5000, rate: 12, years: 5, stepUp: 10 });
  assert.equal(stepped.totalInvested, 366306);
  assert.equal(stepped.futureValue, 492285);
  assert.deepEqual(projectGrowth({ monthly: 5000, rate: 12, years: 5, stepUp: 0 }), projectGrowth({ monthly: 5000, rate: 12, years: 5 }));
  assert.equal(projectGrowth({ monthly: 1000, rate: 0, years: 2 }).futureValue, 24000);
});

test('the next step puts a payment due soon first, then a goal, then the costliest debt', () => {
  const now = new Date(2026, 11, 27);
  const debt = (name: string, rate: number, due: number | null) => ({ name, balance: 1000, interest_rate: rate, minimum_payment: 500, due_day: due });
  const question = { title: 'Laptop is behind', detail: 'Save more', goal: { id: 'g' } } as unknown as GoalQuestion;
  assert.equal(nextStep(question, [debt('Card', 36, 30), debt('Bike', 11, 28)], now)?.title, 'Bike payment is due tomorrow');
  assert.equal(nextStep(question, [debt('Card', 36, 15)], now)?.title, 'Laptop is behind');
  assert.match(nextStep(undefined, [debt('Bike', 11, null), debt('Card', 36, 15)], now)!.title, /^Card charges 36%/);
  assert.equal(nextStep(undefined, [{ ...debt('Old', 20, 28), balance: 0 }], now), null);
  assert.equal(nextStep(undefined, [], now), null);
});

test('a due day the month does not have falls on its last day', () => {
  assert.equal(daysUntilDue(31, new Date(2026, 1, 27)), 1);
  assert.equal(daysUntilDue(31, new Date(2026, 0, 31)), 0);
  assert.equal(daysUntilDue(5, new Date(2026, 11, 27)), 9);
});
