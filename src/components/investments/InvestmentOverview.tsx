import { inr, signedInr, signedPercent, deltaTone } from '@/components/investments/figures';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentOverviewProps {
  investments: InvestmentWithMetrics[];
}

const InvestmentOverview = ({ investments }: InvestmentOverviewProps) => {
  const totalValue = investments.reduce((sum, inv) => sum + inv.totalValue, 0);
  const totalGainLoss = investments.reduce((sum, inv) => sum + inv.gainLoss, 0);
  const todayChangePercent = totalValue > 0 ? (totalGainLoss / (totalValue - totalGainLoss)) * 100 : 0;

  return (
    <dl aria-label="Portfolio figures" className="mb-8 grid grid-cols-1 border-y border-border sm:grid-cols-[auto_auto_1fr]">
      <div className="py-4 sm:pr-8">
        <dt className="text-sm text-muted-foreground">Total portfolio</dt>
        <dd className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
          {inr(totalValue)}
        </dd>
      </div>
      <div className="border-t border-border py-4 sm:border-l sm:border-t-0 sm:px-8">
        <dt className="text-sm text-muted-foreground">Total gain/loss</dt>
        <dd className={`mt-1 text-lg font-semibold tabular-nums ${deltaTone(totalGainLoss)}`}>
          {signedInr(totalGainLoss)} <span className="text-base font-medium">({signedPercent(todayChangePercent)})</span>
        </dd>
      </div>
    </dl>
  );
};

export const PortfolioAnalysis = ({ investments }: InvestmentOverviewProps) => {
  const totalValue = investments.reduce((sum, inv) => sum + inv.totalValue, 0);
  const totalGainLoss = investments.reduce((sum, inv) => sum + inv.gainLoss, 0);
  const todayChangePercent = totalValue > 0 ? (totalGainLoss / (totalValue - totalGainLoss)) * 100 : 0;

  const stats = [
    { label: 'Total gain/loss', value: signedInr(totalGainLoss), tone: deltaTone(totalGainLoss) },
    { label: 'Return %', value: signedPercent(todayChangePercent), tone: deltaTone(todayChangePercent) },
    { label: 'Holdings', value: String(investments.length), tone: 'text-foreground' },
    { label: 'Portfolio value', value: inr(totalValue), tone: 'text-foreground' },
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <section aria-labelledby="breakdown-title">
        <h2 id="breakdown-title" className="text-lg font-semibold text-foreground">Portfolio breakdown</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your holdings by value</p>
        {investments.length > 0 ? (
          <ul className="mt-4 border-t border-border">
            {investments.map((inv) => {
              const pct = totalValue > 0 ? (inv.totalValue / totalValue) * 100 : 0;
              return (
                <li key={inv.id} className="border-b border-border py-3">
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="font-medium text-foreground">{inv.symbol}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {pct.toFixed(1)}% ({inr(inv.totalValue)})
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${inv.symbol} share of portfolio`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(pct)}
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
                  >
                    <div
                      className="h-full w-full origin-left rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ transform: `scaleX(${Math.min(pct, 100) / 100})` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl bg-secondary px-6 py-8 text-center text-sm text-muted-foreground">Add investments to see your portfolio breakdown</p>
        )}
      </section>

      <section aria-labelledby="performance-title">
        <h2 id="performance-title" className="text-lg font-semibold text-foreground">Performance summary</h2>
        <p className="mt-1 text-sm text-muted-foreground">Based on your actual holdings</p>
        <dl className="mt-4 grid grid-cols-2 border-t border-border">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`border-b border-border py-4 ${index % 2 === 1 ? 'border-l pl-4' : 'pr-4'}`}
            >
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className={`mt-1 text-xl font-semibold tabular-nums ${stat.tone}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};

export default InvestmentOverview;
