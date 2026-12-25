import IndiaStockLinks, { IndiaStockMenuItems } from './IndiaStockLinks';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3, Trash2, Edit2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DeltaPill } from '@/components/ui/delta-pill';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { inr } from '@/components/investments/figures';
import StockInsightsDialog from '@/components/investments/StockInsightsDialog';
import { nseKey, useNseSnapshots } from '@/hooks/useNseSnapshots';
import { symbolLine } from '@/lib/symbols';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentHoldingsProps {
  investments: InvestmentWithMetrics[];
  isLoading: boolean;
  onEdit: (investment: InvestmentWithMetrics) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

const headClass = 'px-3 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap';
const cellClass = 'px-3 py-3.5 align-top';

const InvestmentHoldings = ({ investments, isLoading, onEdit, onDelete, onAdd }: InvestmentHoldingsProps) => {
  const reduceMotion = useReducedMotion();
  const { market, stocks } = useNseSnapshots();
  const [insightsFor, setInsightsFor] = useState<InvestmentWithMetrics | null>(null);
  const [insightsOpen, setInsightsOpen] = useState(false);
  // Offered only once NSE figures are arriving, and only for stocks NSE lists.
  const hasInsights = (symbol: string) => Boolean(market && nseKey(symbol));
  // Cross-fade from the skeleton only when this mount actually showed one; cached data appears at once.
  const [sawLoading, setSawLoading] = useState(isLoading);
  useEffect(() => {
    if (isLoading) setSawLoading(true);
  }, [isLoading]);
  const arrive = {
    initial: sawLoading ? { opacity: 0, y: reduceMotion ? 0 : 6 } : false as const,
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0.15 : 0.22, ease: [0.16, 1, 0.3, 1] as const },
  };

  return (
    <section aria-labelledby="holdings-title" className="rounded-card border border-border bg-card px-3 py-5 sm:px-6">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 id="holdings-title" className="text-xl text-foreground">Your investments</h2>
        <p className="text-sm text-muted-foreground">Manage your current investment portfolio</p>
      </div>

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading holdings" className="border-t border-border">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-4 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_44px]">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="hidden h-4 w-12 justify-self-end lg:block" />
              <Skeleton className="hidden h-4 w-20 justify-self-end lg:block" />
              <Skeleton className="h-4 w-24 justify-self-end" />
              <Skeleton className="hidden h-6 w-28 justify-self-end rounded-pill lg:block" />
              <Skeleton className="hidden h-11 w-11 rounded-control lg:block" />
            </div>
          ))}
        </div>
      ) : investments.length === 0 ? (
        <motion.div {...arrive} className="rounded-card bg-secondary px-6 py-10 text-center">
          <h3 className="mx-auto text-lg text-foreground">No investments yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add your first holding to see its value and gain or loss here.
          </p>
          <Button type="button" variant="secondary" className="mt-5" onClick={onAdd}>Add investment</Button>
        </motion.div>
      ) : (
        <motion.div {...arrive} className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Your investments with value and gain or loss against purchase price</caption>
            <thead>
              <tr className="border-y border-border text-left">
                <th scope="col" className={headClass}>Holding</th>
                <th scope="col" className={`${headClass} hidden text-right lg:table-cell`}>Shares or units</th>
                <th scope="col" className={`${headClass} hidden text-right lg:table-cell`}>Price each</th>
                <th scope="col" className={`${headClass} text-right`}>Total value</th>
                <th scope="col" className={`${headClass} hidden text-right lg:table-cell`}>Gain/loss</th>
                <th scope="col" className={`${headClass} w-14`}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {investments.map((investment) => (
                <tr key={investment.id} className="border-b border-border transition-colors duration-micro hover:bg-accent/60">
                  <th scope="row" className={`${cellClass} pl-0 text-left font-normal sm:pl-3`}>
                    <span className="block font-medium text-foreground">{investment.name}</span>
                    <span className="mt-0.5 block font-figure text-sm text-muted-foreground">{symbolLine(investment.symbol)}</span>
                    <IndiaStockLinks symbol={investment.symbol} className="-ml-1 mt-1 hidden lg:flex" />
                    <span className="mt-1 block font-figure text-sm text-muted-foreground lg:hidden">
                      {investment.shares} at {inr(investment.current_price)}
                    </span>
                  </th>
                  <td className={`${cellClass} hidden text-right font-figure text-foreground lg:table-cell`}>{investment.shares}</td>
                  <td className={`${cellClass} hidden text-right font-figure text-foreground lg:table-cell`}>{inr(investment.current_price)}</td>
                  <td className={`${cellClass} text-right`}>
                    <span className="block font-figure text-base text-foreground">{inr(investment.totalValue)}</span>
                    <DeltaPill
                      value={investment.gainLoss}
                      percent={investment.gainLossPercent}
                      className="mt-1.5 whitespace-normal text-right lg:hidden"
                    />
                  </td>
                  <td className={`${cellClass} hidden text-right lg:table-cell`}>
                    <DeltaPill value={investment.gainLoss} percent={investment.gainLossPercent} />
                  </td>
                  <td className="py-2 pl-1 pr-0 align-top text-right sm:pr-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Options for ${investment.name}`}>
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {hasInsights(investment.symbol) && (
                          <DropdownMenuItem onClick={() => { setInsightsFor(investment); setInsightsOpen(true); }} className="min-h-11">
                            <BarChart3 className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                            Stock insights
                          </DropdownMenuItem>
                        )}
                        <IndiaStockMenuItems symbol={investment.symbol} />
                        <DropdownMenuItem onClick={() => onEdit(investment)} className="min-h-11">
                          <Edit2 className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(investment.id)}
                          className="min-h-11 text-error focus:bg-error-soft focus:text-error"
                        >
                          <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                          Remove…
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}
      <StockInsightsDialog
        name={insightsFor?.name ?? ''}
        snapshot={insightsFor ? stocks.get(nseKey(insightsFor.symbol) ?? '') : undefined}
        open={insightsOpen}
        onOpenChange={setInsightsOpen}
      />
    </section>
  );
};

export default InvestmentHoldings;
