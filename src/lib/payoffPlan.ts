export type PayoffStrategy = 'snowball' | 'avalanche';

export interface PayoffDebtInput {
  id: string;
  name: string;
  balance: number;
  interestRate: number;
  minimumPayment: number;
}

export interface PayoffPoint {
  month: number;
  remainingBalance: number;
  totalPaid: number;
  interestAccrued: number;
}

export interface PayoffDebtResult extends PayoffDebtInput {
  payoffMonth: number | null;
  interestAccrued: number;
}

export interface PayoffResult {
  debts: PayoffDebtResult[];
  schedule: PayoffPoint[];
  totalDebt: number;
  totalPaid: number;
  totalInterest: number;
  totalMonths: number;
  paidOff: boolean;
  projectionLimitReached: boolean;
}

export function calculatePayoffPlan(
  debts: PayoffDebtInput[],
  extraPayment: number,
  strategy: PayoffStrategy,
  maxMonths = 1200,
): PayoffResult {
  if (!Number.isFinite(extraPayment) || extraPayment < 0) {
    throw new RangeError('Extra payment must be a non-negative number.');
  }

  for (const debt of debts) {
    if (
      !Number.isFinite(debt.balance) || debt.balance < 0 ||
      !Number.isFinite(debt.interestRate) || debt.interestRate < 0 || debt.interestRate > 100 ||
      !Number.isFinite(debt.minimumPayment) || debt.minimumPayment < 0
    ) {
      throw new RangeError('Debt balance, rate, and minimum payment are invalid.');
    }
  }

  const activeDebts = debts.filter((debt) => debt.balance > 0);
  const priority = [...activeDebts].sort((a, b) =>
    strategy === 'snowball'
      ? a.balance - b.balance || b.interestRate - a.interestRate
      : b.interestRate - a.interestRate || a.balance - b.balance,
  );
  const balances = new Map(activeDebts.map((debt) => [debt.id, debt.balance]));
  const interestByDebt = new Map(activeDebts.map((debt) => [debt.id, 0]));
  const payoffMonthByDebt = new Map<string, number>();
  const monthlyBudget = activeDebts.reduce((sum, debt) => sum + debt.minimumPayment, 0) + extraPayment;
  const totalDebt = activeDebts.reduce((sum, debt) => sum + debt.balance, 0);
  const schedule: PayoffPoint[] = [{ month: 0, remainingBalance: totalDebt, totalPaid: 0, interestAccrued: 0 }];
  let totalPaid = 0;
  let totalInterest = 0;
  let month = 0;

  while (month < maxMonths && [...balances.values()].some((balance) => balance > 0.005)) {
    month += 1;
    let monthlyPaid = 0;
    let monthlyInterest = 0;
    for (const debt of activeDebts) {
      const balance = balances.get(debt.id) ?? 0;
      if (balance <= 0) continue;
      const interest = balance * debt.interestRate / 1200;
      balances.set(debt.id, balance + interest);
      interestByDebt.set(debt.id, (interestByDebt.get(debt.id) ?? 0) + interest);
      monthlyInterest += interest;
    }

    let available = monthlyBudget;
    for (const debt of activeDebts) {
      const balance = balances.get(debt.id) ?? 0;
      if (balance <= 0) continue;
      const payment = Math.min(balance, debt.minimumPayment, available);
      balances.set(debt.id, balance - payment);
      available -= payment;
      totalPaid += payment;
      monthlyPaid += payment;
      if (balance - payment <= 0.005) payoffMonthByDebt.set(debt.id, month);
    }

    for (const debt of priority) {
      const balance = balances.get(debt.id) ?? 0;
      if (balance <= 0 || available <= 0) continue;
      const payment = Math.min(balance, available);
      balances.set(debt.id, balance - payment);
      available -= payment;
      totalPaid += payment;
      monthlyPaid += payment;
      if (balance - payment <= 0.005) payoffMonthByDebt.set(debt.id, month);
    }

    totalInterest += monthlyInterest;
    for (const debt of activeDebts) {
      if ((balances.get(debt.id) ?? 0) <= 0.005) balances.set(debt.id, 0);
    }
    schedule.push({
      month,
      remainingBalance: [...balances.values()].reduce((sum, balance) => sum + balance, 0),
      totalPaid,
      interestAccrued: totalInterest,
    });

    if (monthlyPaid === 0) break;
  }

  return {
    debts: priority.map((debt) => ({
      ...debt,
      payoffMonth: payoffMonthByDebt.get(debt.id) ?? null,
      interestAccrued: interestByDebt.get(debt.id) ?? 0,
    })),
    schedule,
    totalDebt,
    totalPaid,
    totalInterest,
    totalMonths: month,
    paidOff: [...balances.values()].every((balance) => balance <= 0.005),
    projectionLimitReached: month >= maxMonths && [...balances.values()].some((balance) => balance > 0.005),
  };
}
