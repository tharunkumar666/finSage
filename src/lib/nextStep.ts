import type { GoalQuestion } from './goalQuestions.ts';

export interface NextStepDebt { name: string; balance: number; interest_rate: number; minimum_payment: number | null; due_day: number | null }

export interface NextStep {
  part: 'goals' | 'debt';
  title: string;
  detail: string;
  action: string;
  href: string;
}

const DUE_SOON_DAYS = 5;
const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;

/** Days until the next payment. A day the month does not have counts as its last day. */
export function daysUntilDue(dueDay: number, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueIn = (month: number) => new Date(today.getFullYear(), month, Math.min(dueDay, new Date(today.getFullYear(), month + 1, 0).getDate()));
  const thisMonth = dueIn(today.getMonth());
  const due = thisMonth < today ? dueIn(today.getMonth() + 1) : thisMonth;
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

/** The one thing most worth looking at now, from facts the person entered. Null when there is nothing to say. */
export function nextStep(question: GoalQuestion | undefined, debts: NextStepDebt[], now: Date = new Date()): NextStep | null {
  const owed = debts.filter((debt) => Number(debt.balance) > 0);
  const [soonest] = owed
    .filter((debt) => debt.due_day)
    .map((debt) => ({ debt, days: daysUntilDue(Number(debt.due_day), now) }))
    .filter(({ days }) => days <= DUE_SOON_DAYS)
    .sort((a, b) => a.days - b.days);
  if (soonest) {
    const when = soonest.days === 0 ? 'today' : soonest.days === 1 ? 'tomorrow' : `in ${soonest.days} days`;
    const minimum = Number(soonest.debt.minimum_payment) || 0;
    return {
      part: 'debt', href: '/debt', action: 'Open your debt plan',
      title: `${soonest.debt.name} payment is due ${when}`,
      detail: minimum > 0 ? `The minimum you entered is ${rupees(minimum)}.` : 'Check the amount with your lender.',
    };
  }
  if (question?.goal) {
    return { part: 'goals', href: '/goals', action: 'Answer on Goals', title: question.title, detail: question.detail };
  }
  const [costliest] = [...owed].sort((a, b) => Number(b.interest_rate) - Number(a.interest_rate));
  if (costliest && Number(costliest.interest_rate) > 0) {
    return {
      part: 'debt', href: '/debt', action: 'See your payoff date',
      title: `${costliest.name} charges ${Number(costliest.interest_rate)}% a year`,
      detail: owed.length > 1 ? 'It has the highest rate of your debts, so extra money there saves the most interest.' : 'See what a little extra each month would change.',
    };
  }
  return null;
}
