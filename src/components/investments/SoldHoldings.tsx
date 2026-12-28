import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import { useSoldInvestments, useTrades } from '@/hooks/useInvestments';
import { replayTrades } from '@/lib/ledger';
import { shortDate } from '@/lib/valueHistory';
import { symbolLine } from '@/lib/symbols';
import type { Investment } from '@/types';

interface SoldHoldingsProps {
  onShowTrades: (investment: Investment) => void;
  onRemove: (investment: Investment) => void;
}

/** Holdings sold in full, kept so their sales and profit stay on record. */
const SoldHoldings = ({ onShowTrades, onRemove }: SoldHoldingsProps) => {
  const { data: sold } = useSoldInvestments();
  const { data: trades } = useTrades((sold?.length ?? 0) > 0);

  const rows = useMemo(() => (sold ?? []).map((investment) => {
    const own = (trades ?? []).filter((t) => t.investment_id === investment.id);
    let profit: number | null = null;
    try { profit = own.length > 0 ? replayTrades(own).realisedProfit : null; } catch { profit = null; }
    const lastSale = own.filter((t) => t.side === 'sell').map((t) => t.trade_date).sort().at(-1);
    return { investment, profit, lastSale };
  }), [sold, trades]);

  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="sold-title" className="rounded-card border border-border bg-card px-3 py-5 sm:px-6">
      <h2 id="sold-title" className="text-xl text-foreground">Sold holdings</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sold in full. Kept so their sales and profit stay on record.</p>
      <ul className="mt-4 border-t border-border">
        {rows.map(({ investment, profit, lastSale }) => (
          <li key={investment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-3">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{investment.name}</p>
              <p className="mt-0.5 font-figure text-sm text-muted-foreground">
                {symbolLine(investment.symbol)}{lastSale && <> · sold {shortDate(lastSale, true)}</>}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {profit !== null && <DeltaPill value={profit} />}
              <Button type="button" variant="secondary" size="sm" onClick={() => onShowTrades(investment)} aria-label={`Trades for ${investment.name}`}>Trades</Button>
              <Button type="button" variant="ghost" size="sm" className="text-error hover:bg-error-soft hover:text-error" onClick={() => onRemove(investment)} aria-label={`Remove ${investment.name}`}>Remove…</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default SoldHoldings;
