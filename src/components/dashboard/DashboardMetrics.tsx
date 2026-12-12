import { ArrowDownRight, ArrowUpRight, Wallet, Scale, CreditCard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { Investment, Debt } from '@/types';

interface DashboardMetricsProps {
  investments: Investment[];
  debts: Debt[];
}

const DashboardMetrics = ({ investments, debts }: DashboardMetricsProps) => {
  const totalInvestmentValue = investments.reduce((sum, investment) => sum + investment.shares * investment.current_price, 0);
  const totalPurchaseValue = investments.reduce((sum, investment) => sum + investment.shares * (investment.purchase_price ?? investment.current_price), 0);
  const overallGainLoss = totalPurchaseValue > 0 ? ((totalInvestmentValue - totalPurchaseValue) / totalPurchaseValue) * 100 : 0;
  const totalDebt = debts.reduce((sum, debt) => sum + debt.balance, 0);
  const averageDebtRate = debts.length > 0 ? debts.reduce((sum, debt) => sum + debt.interest_rate, 0) / debts.length : 0;
  const netPosition = totalInvestmentValue - totalDebt;

  const metrics = [
    {
      title: 'Portfolio value',
      value: `₹${totalInvestmentValue.toLocaleString('en-IN')}`,
      detail: `${overallGainLoss >= 0 ? '+' : ''}${overallGainLoss.toFixed(2)}% return against cost`,
      detailClass: overallGainLoss >= 0 ? 'text-success' : 'text-destructive',
      icon: Wallet,
      iconClass: 'bg-primary/10 text-primary',
      trend: overallGainLoss >= 0 ? 'up' : 'down',
    },
    {
      title: 'Net position',
      value: `₹${netPosition.toLocaleString('en-IN')}`,
      detail: 'Investments minus recorded debt',
      detailClass: netPosition >= 0 ? 'text-success' : 'text-destructive',
      icon: Scale,
      iconClass: 'bg-info/10 text-info',
      trend: netPosition >= 0 ? 'up' : 'down',
    },
    {
      title: 'Recorded debt',
      value: `₹${totalDebt.toLocaleString('en-IN')}`,
      detail: debts.length > 0 ? `${debts.length} accounts · ${averageDebtRate.toFixed(1)}% average rate` : 'No recorded debt',
      detailClass: totalDebt > 0 ? 'text-muted-foreground' : 'text-success',
      icon: CreditCard,
      iconClass: totalDebt > 0 ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
    },
  ];

  return (
    <section aria-label="Key financial figures" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {metrics.map(({ title, value, detail, detailClass, icon: Icon, iconClass, trend }) => (
        <Card key={title} className="rounded-xl border-border shadow-none">
          <CardContent className="p-3.5 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
              <p className="text-xs font-medium text-muted-foreground sm:text-sm">{title}</p>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass} sm:h-9 sm:w-9`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="break-words font-display text-lg font-semibold leading-tight tracking-tight text-foreground tabular-nums sm:text-2xl">{value}</p>
            <p className={`mt-2 flex items-center gap-1 text-xs leading-5 ${detailClass}`}>
              {trend === 'up' && <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              {trend === 'down' && <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span>{detail}</span>
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
};

export default DashboardMetrics;

