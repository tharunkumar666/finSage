import { calculatePayoffPlan } from './payoffPlan.ts';

export interface HoldingInput {
  id: string;
  name: string;
  symbol: string;
  shares: number;
  current_price: number;
  purchase_price: number | null;
  updated_at: string | null;
}

export interface HoldingStat {
  id: string;
  name: string;
  symbol: string;
  invested: number;
  value: number;
  gain: number;
  /** Percent gain on what was paid, or null when nothing was paid. */
  returnPct: number | null;
  /** Percent of the portfolio's current value. */
  share: number;
}

export interface PortfolioReport {
  holdings: HoldingStat[];
  invested: number;
  value: number;
  gain: number;
  returnPct: number | null;
  best: HoldingStat | null;
  worst: HoldingStat | null;
  largestShare: number;
  topThreeShare: number;
  lastUpdated: string | null;
}

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export function buildPortfolioReport(investments: HoldingInput[]): PortfolioReport {
  const rows = investments.map((investment) => {
    const shares = num(investment.shares);
    const price = num(investment.current_price);
    const paid = investment.purchase_price === null ? price : num(investment.purchase_price);
    const invested = shares * paid;
    const value = shares * price;
    return {
      id: investment.id,
      name: investment.name,
      symbol: investment.symbol,
      invested,
      value,
      gain: value - invested,
      returnPct: invested > 0 ? ((value - invested) / invested) * 100 : null,
      share: 0,
    };
  });

  const invested = rows.reduce((sum, row) => sum + row.invested, 0);
  const value = rows.reduce((sum, row) => sum + row.value, 0);
  for (const row of rows) row.share = value > 0 ? (row.value / value) * 100 : 0;
  rows.sort((a, b) => b.value - a.value);

  const ranked = rows.filter((row) => row.returnPct !== null).sort((a, b) => b.returnPct! - a.returnPct!);
  const spread = ranked.length > 1 && ranked[0].returnPct! - ranked.at(-1)!.returnPct! > 0.05;
  const lastUpdated = investments
    .map((investment) => investment.updated_at)
    .filter((stamp): stamp is string => Boolean(stamp))
    .sort((a, b) => a.localeCompare(b))
    .at(-1) ?? null;

  return {
    holdings: rows,
    invested,
    value,
    gain: value - invested,
    returnPct: invested > 0 ? ((value - invested) / invested) * 100 : null,
    // Best and weakest only mean something when returns differ.
    best: spread ? ranked[0] : null,
    worst: spread ? ranked.at(-1)! : null,
    largestShare: rows[0]?.share ?? 0,
    topThreeShare: rows.slice(0, 3).reduce((sum, row) => sum + row.share, 0),
    lastUpdated,
  };
}

export interface DebtInput {
  id: string;
  name: string;
  balance: number;
  interest_rate: number;
  minimum_payment: number | null;
}

export interface DebtReport {
  count: number;
  totalDebt: number;
  monthlyMinimum: number;
  /** Balance-weighted average interest rate. */
  averageRate: number;
  /** Months to clear everything paying only the minimums, highest rate first. */
  payoffMonths: number | null;
  totalInterest: number | null;
  /** Interest saved by paying highest rate first instead of smallest balance first. */
  avalancheSaving: number;
  highestRate: DebtInput | null;
}

export function buildDebtReport(debts: DebtInput[]): DebtReport {
  const active = debts.filter((debt) => num(debt.balance) > 0);
  const totalDebt = active.reduce((sum, debt) => sum + num(debt.balance), 0);
  const monthlyMinimum = active.reduce((sum, debt) => sum + num(debt.minimum_payment), 0);
  const averageRate = totalDebt > 0
    ? active.reduce((sum, debt) => sum + num(debt.balance) * num(debt.interest_rate), 0) / totalDebt
    : 0;
  const highestRate = [...active].sort((a, b) => num(b.interest_rate) - num(a.interest_rate))[0] ?? null;

  let payoffMonths: number | null = null;
  let totalInterest: number | null = null;
  let avalancheSaving = 0;
  if (active.length > 0) {
    try {
      const inputs = active.map((debt) => ({
        id: debt.id,
        name: debt.name,
        balance: num(debt.balance),
        interestRate: num(debt.interest_rate),
        minimumPayment: num(debt.minimum_payment),
      }));
      const avalanche = calculatePayoffPlan(inputs, 0, 'avalanche');
      const snowball = calculatePayoffPlan(inputs, 0, 'snowball');
      if (avalanche.paidOff) {
        payoffMonths = avalanche.totalMonths;
        totalInterest = avalanche.totalInterest;
      }
      if (avalanche.paidOff && snowball.paidOff) {
        avalancheSaving = Math.max(0, snowball.totalInterest - avalanche.totalInterest);
      }
    } catch {
      // Invalid stored values: leave the projection empty rather than guess.
    }
  }

  return { count: active.length, totalDebt, monthlyMinimum, averageRate, payoffMonths, totalInterest, avalancheSaving, highestRate };
}
