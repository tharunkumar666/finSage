import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePayoffPlan, type PayoffDebtInput } from '../src/lib/payoffPlan.ts';

const sampleDebts: PayoffDebtInput[] = [
  { id: 'small', name: 'Small balance', balance: 1000, interestRate: 12, minimumPayment: 100 },
  { id: 'high-rate', name: 'High rate', balance: 5000, interestRate: 24, minimumPayment: 200 },
];

test('payoff schedule starts at the entered balances and reaches zero', () => {
  const result = calculatePayoffPlan(sampleDebts, 100, 'snowball');
  assert.equal(result.schedule[0].month, 0);
  assert.equal(result.schedule[0].remainingBalance, 6000);
  assert.equal(result.paidOff, true);
  assert.equal(result.schedule.at(-1)?.remainingBalance, 0);
  assert.equal(result.totalMonths, result.schedule.length - 1);
});

test('avalanche prioritizes the highest APR while snowball prioritizes the smallest balance', () => {
  assert.equal(calculatePayoffPlan(sampleDebts, 100, 'snowball').debts[0].id, 'small');
  assert.equal(calculatePayoffPlan(sampleDebts, 100, 'avalanche').debts[0].id, 'high-rate');
  assert.ok(calculatePayoffPlan(sampleDebts, 100, 'avalanche').totalInterest < calculatePayoffPlan(sampleDebts, 100, 'snowball').totalInterest);
});

test('zero-interest debt pays down without a divide-by-zero path', () => {
  const result = calculatePayoffPlan([
    { id: 'zero', name: 'Zero interest', balance: 1200, interestRate: 0, minimumPayment: 100 },
  ], 0, 'avalanche');
  assert.equal(result.totalMonths, 12);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.totalPaid, 1200);
});

test('reports an unpayable schedule instead of claiming debt was cleared', () => {
  const result = calculatePayoffPlan([
    { id: 'unpaid', name: 'Unpaid', balance: 1000, interestRate: 12, minimumPayment: 0 },
  ], 0, 'snowball');
  assert.equal(result.paidOff, false);
  assert.equal(result.projectionLimitReached, false);
  assert.equal(result.totalMonths, 1);
  assert.equal(result.schedule.at(-1)?.remainingBalance, 1010);
  assert.equal(result.totalInterest, result.schedule.at(-1)?.interestAccrued);
});

test('marks a schedule that stops at its projection limit as partial', () => {
  const result = calculatePayoffPlan([
    { id: 'partial', name: 'Partial', balance: 1000, interestRate: 12, minimumPayment: 10 },
  ], 0, 'avalanche', 1);
  assert.equal(result.paidOff, false);
  assert.equal(result.projectionLimitReached, true);
  assert.equal(result.totalMonths, 1);
});

test('rejects invalid financial inputs', () => {
  assert.throws(() => calculatePayoffPlan(sampleDebts, -1, 'snowball'), RangeError);
  assert.throws(() => calculatePayoffPlan([
    { id: 'bad', name: 'Bad APR', balance: 100, interestRate: 101, minimumPayment: 10 },
  ], 0, 'snowball'), RangeError);
});
