import { useMemo } from 'react';
import { DeltaPill } from '@/components/ui/delta-pill';
import { inr, signedPercent } from '@/components/investments/figures';
import { useTrades } from '@/hooks/useInvestments';
import { replayTrades, returnsFor } from '@/lib/ledger';
import { indiaToday } from '@/lib/valueHistory';
import { holdingLabel } from '@/lib/symbols';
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
      <div className="py-5 sm:pr-10">
        <dt className="text-sm text-muted-foreground">Total portfolio</dt>
        <dd className="mt-1.5 whitespace-nowrap font-figure text-3xl font-medium text-foreground sm:text-4xl">{inr(totalValue)}</dd>
      </div>
      <div className="border-t border-border py-5 sm:border-l sm:border-t-0 sm:px-10">
        <dt className="text-sm text-muted-foreground">Total gain/loss</dt>
        <dd className="mt-2.5">
          <DeltaPill value={totalGainLoss} percent={todayChangePercent} className="text-base" />
        </dd>
      </div>
    </dl>
  );
};

// Dose track: a muted track and an ink fill that grows with scaleX (transform only).
const trackClass = 'mt-2 h-2 overflow-hidden rounded-pill bg-muted';
const fillClass = 'dose-fill h-full w-full origin-left rounded-pill bg-data-investments motion-safe:transition-transform motion-safe:duration-long motion-safe:ease-dose';

export const PortfolioAnalysis = ({ investments }: InvestmentOverviewProps) => {
  const totalValue = investments.reduce((sum, inv) => sum + inv.totalValue, 0);
  const totalGainLoss = investments.reduce((sum, inv) => sum + inv.gainLoss, 0);
  const todayChangePercent = totalValue > 0 ? (totalGainLoss / (totalValue - totalGainLoss)) * 100 : 0;

  // Sales and returns come from every trade, sold holdings included.
  const { data: trades } = useTrades();
  const fromTrades = useMemo(() => {
    if (!trades || trades.length === 0) return null;
    const byHolding = new Map<string, typeof trades>();
    for (const trade of trades) byHolding.set(trade.investment_id, [...(byHolding.get(trade.investment_id) ?? []), trade]);
    let realised = 0;
    let sold = false;
    for (const list of byHolding.values()) {
      try {
        const replay = replayTrades(list);
        realised += replay.realisedProfit;
        sold ||= replay.sales.length > 0;
      } catch { /* a holding whose trades do not add up is left out */ }
    }
    return { realised, sold, returns: returnsFor(trades, totalValue, indiaToday()) };
  }, [trades, totalValue]);
  const returnStat = fromTrades?.returns.yearly != null
    ? { label: 'Yearly return', value: <span className="font-figure text-xl text-foreground">{signedPercent(fromTrades.returns.yearly * 100)}</span> }
    : fromTrades?.returns.overall != null
      ? { label: 'Return so far', value: <span className="font-figure text-xl text-foreground">{signedPercent(fromTrades.returns.overall * 100)}</span> }
      : null;

  const stats = [
    { label: 'Total gain/loss', value: <DeltaPill value={totalGainLoss} /> },
    { label: 'Return %', value: <DeltaPill value={todayChangePercent} format="percent" /> },
    { label: 'Holdings', value: <span className="font-figure text-xl text-foreground">{investments.length}</span> },
    { label: 'Portfolio value', value: <span className="font-figure text-xl text-foreground">{inr(totalValue)}</span> },
    ...(fromTrades ? [{ label: 'Profit from sales', value: fromTrades.sold ? <DeltaPill value={fromTrades.realised} /> : <span className="text-sm text-muted-foreground">No sales yet</span> }] : []),
    ...(returnStat ? [returnStat] : []),
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <section aria-labelledby="breakdown-title">
        <h2 id="breakdown-title" className="text-xl text-foreground">Portfolio breakdown</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your holdings by value</p>
        {investments.length > 0 ? (
          <ul className="mt-4 border-t border-border">
            {investments.map((inv) => {
              const pct = totalValue > 0 ? (inv.totalValue / totalValue) * 100 : 0;
              return (
                <li key={inv.id} className="border-b border-border py-3">
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="font-medium text-foreground">{holdingLabel(inv)}</span>
                    <span className="font-figure text-sm text-muted-foreground">
                      {pct.toFixed(1)}% ({inr(inv.totalValue)})
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${holdingLabel(inv)} share of portfolio`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(pct)}
                    className={trackClass}
                  >
                    <div className={fillClass} style={{ transform: `scaleX(${Math.min(pct, 100) / 100})` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-card border border-border bg-secondary px-6 py-8 text-center text-sm text-muted-foreground">Add investments to see your portfolio breakdown</p>
        )}
      </section>

      <section aria-labelledby="performance-title">
        <h2 id="performance-title" className="text-xl text-foreground">Performance summary</h2>
        <p className="mt-1 text-sm text-muted-foreground">Based on your actual holdings and trades</p>
        <dl className="mt-4 grid grid-cols-2 border-t border-border">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`border-b border-border py-4 ${index % 2 === 1 ? 'border-l pl-4' : 'pr-4'}`}
            >
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="mt-1.5">{stat.value}</dd>
            </div>
          ))}
        </dl>
        {returnStat?.label === 'Return so far' && (
          <p className="mt-3 text-sm text-muted-foreground">Everything gained, held and sold, against everything put in. A yearly return shows once your first trade is a year old.</p>
        )}
      </section>
    </div>
  );
};

export default InvestmentOverview;
