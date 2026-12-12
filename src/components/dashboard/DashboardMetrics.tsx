import type { Investment, Debt } from '@/types';

interface DashboardMetricsProps {
  investments: Investment[];
  debts: Debt[];
}

// Signed rupee figure with a true minus sign, so a negative never reads as a hyphen.
const formatRupees = (value: number) => `${value < 0 ? '−' : ''}₹${Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatPercent = (value: number, digits: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}%`;

const DashboardMetrics = ({ investments, debts }: DashboardMetricsProps) => {
  const totalInvestmentValue = investments.reduce((sum, investment) => sum + investment.shares * investment.current_price, 0);
  const totalPurchaseValue = investments.reduce((sum, investment) => sum + investment.shares * (investment.purchase_price ?? investment.current_price), 0);
  const overallGainLoss = totalPurchaseValue > 0 ? ((totalInvestmentValue - totalPurchaseValue) / totalPurchaseValue) * 100 : 0;
  const totalDebt = debts.reduce((sum, debt) => sum + debt.balance, 0);
  const averageDebtRate = debts.length > 0 ? debts.reduce((sum, debt) => sum + debt.interest_rate, 0) / debts.length : 0;
  const netPosition = totalInvestmentValue - totalDebt;

  // Net position leads: it is the one figure the overview is read for. The two that make it up sit beside it.
  const metrics = [
    {
      title: 'Net position',
      value: formatRupees(netPosition),
      detail: 'Investments minus recorded debt',
      detailClass: 'text-muted-foreground',
    },
    {
      title: 'Portfolio value',
      value: formatRupees(totalInvestmentValue),
      detail: `${formatPercent(overallGainLoss, 2)} return against cost`,
      detailClass: overallGainLoss < 0 ? 'text-destructive' : 'text-muted-foreground',
    },
    {
      title: 'Recorded debt',
      value: formatRupees(totalDebt),
      detail:
        debts.length > 0
          ? `${debts.length} ${debts.length === 1 ? 'account' : 'accounts'}, ${averageDebtRate.toFixed(1)}% average rate`
          : 'No recorded debt',
      detailClass: 'text-muted-foreground',
    },
  ];

  const cellClass = [
    'col-span-2 py-4 sm:col-span-1 sm:py-5 sm:pr-6',
    'border-t border-border py-4 pr-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-5',
    'border-l border-t border-border py-4 pl-4 sm:border-t-0 sm:px-6 sm:py-5',
  ];

  return (
    <section aria-label="Key financial figures">
      <dl className="grid grid-cols-2 border-y border-border sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {metrics.map(({ title, value, detail, detailClass }, index) => (
          <div key={title} className={`min-w-0 ${cellClass[index]}`}>
            <dt className="text-sm text-muted-foreground">{title}</dt>
            <dd
              className={`mt-1 break-words font-display font-semibold leading-tight tracking-[-0.035em] text-foreground tabular-nums ${
                index === 0 ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {value}
            </dd>
            <dd className={`mt-1.5 text-xs tabular-nums sm:text-sm ${detailClass}`}>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default DashboardMetrics;
