import type { ReactNode } from 'react';
import { DeltaPill } from '@/components/ui/delta-pill';
import type { Investment, Debt } from '@/types';

interface DashboardMetricsProps {
  investments: Investment[];
  debts: Debt[];
  /** Chosen in Settings. Net position always shows. */
  showInvestments?: boolean;
  showDebt?: boolean;
}

// Signed rupee figure with a true minus sign, so a negative never reads as a hyphen.
const formatRupees = (value: number) => `${value < 0 ? '−' : ''}₹${Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DashboardMetrics = ({ investments, debts, showInvestments = true, showDebt = true }: DashboardMetricsProps) => {
  const totalInvestmentValue = investments.reduce((sum, investment) => sum + investment.shares * investment.current_price, 0);
  const totalPurchaseValue = investments.reduce((sum, investment) => sum + investment.shares * (investment.purchase_price ?? investment.current_price), 0);
  const overallGainLoss = totalPurchaseValue > 0 ? ((totalInvestmentValue - totalPurchaseValue) / totalPurchaseValue) * 100 : 0;
  const totalDebt = debts.reduce((sum, debt) => sum + debt.balance, 0);
  const averageDebtRate = debts.length > 0 ? debts.reduce((sum, debt) => sum + debt.interest_rate, 0) / debts.length : 0;
  const netPosition = totalInvestmentValue - totalDebt;

  // Net position leads: it is the one figure the overview is read for. The two that make it up sit beside it.
  const allMetrics: { title: string; value: string; detail: ReactNode; shown?: boolean }[] = [
    {
      title: 'Net position',
      value: formatRupees(netPosition),
      detail: 'Investments minus recorded debt',
    },
    {
      title: 'Portfolio value',
      shown: showInvestments,
      value: formatRupees(totalInvestmentValue),
      detail: (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <DeltaPill value={overallGainLoss} format="percent" />
          <span>return against cost</span>
        </span>
      ),
    },
    {
      title: 'Recorded debt',
      shown: showDebt,
      value: formatRupees(totalDebt),
      detail:
        debts.length > 0
          ? `${debts.length} ${debts.length === 1 ? 'account' : 'accounts'}, ${averageDebtRate.toFixed(1)}% average rate`
          : 'No recorded debt',
    },
  ];

  const metrics = allMetrics.filter((metric) => metric.shown !== false);

  const cellClass = [
    'col-span-2 py-5 sm:col-span-1 sm:pr-6',
    'border-t border-border py-5 pr-4 sm:border-l sm:border-t-0 sm:px-6',
    'border-l border-t border-border py-5 pl-4 sm:border-t-0 sm:px-6',
  ];

  return (
    <section aria-label="Key financial figures">
      <dl className={`grid grid-cols-2 border-y border-border ${metrics.length === 3 ? 'sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]' : metrics.length === 2 ? 'sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : 'sm:grid-cols-1'}`}>
        {metrics.map(({ title, value, detail }, index) => (
          <div key={title} className={`min-w-0 ${cellClass[index]} ${metrics.length === 2 && index === 1 ? 'max-sm:col-span-2' : ''}`}>
            <dt className="text-sm text-muted-foreground">{title}</dt>
            <dd
              className={`mt-1.5 break-words font-figure font-medium leading-tight text-foreground ${
                index === 0 ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {value}
            </dd>
            <dd className="mt-2 text-sm text-muted-foreground">{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default DashboardMetrics;
