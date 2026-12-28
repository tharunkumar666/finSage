import { IndiaStockMenuItems } from './IndiaStockLinks';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3, Trash2, Edit2, MoreVertical, Plus, Minus, ListOrdered } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DeltaPill } from '@/components/ui/delta-pill';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { inr } from '@/components/investments/figures';
import StockInsightsDialog from '@/components/investments/StockInsightsDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { nseKey, useNseSnapshots } from '@/hooks/useNseSnapshots';
import { symbolLine } from '@/lib/symbols';
import type { InvestmentWithMetrics } from '@/types';
import type { TradeSide } from '@/lib/ledger';

interface InvestmentHoldingsProps {
  investments: InvestmentWithMetrics[];
  isLoading: boolean;
  onEdit: (investment: InvestmentWithMetrics) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onTrade: (investment: InvestmentWithMetrics, side: TradeSide) => void;
  onShowTrades: (investment: InvestmentWithMetrics) => void;
  /** Some holdings were sold in full and are listed separately. */
  hasSold?: boolean;
}

const headClass = 'px-3 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap';
const cellClass = 'px-3 py-3 align-middle';

const orders = {
  value: { label: 'Largest value', compare: (a: InvestmentWithMetrics, b: InvestmentWithMetrics) => b.totalValue - a.totalValue },
  gain: { label: 'Best return', compare: (a: InvestmentWithMetrics, b: InvestmentWithMetrics) => b.gainLossPercent - a.gainLossPercent },
  loss: { label: 'Weakest return', compare: (a: InvestmentWithMetrics, b: InvestmentWithMetrics) => a.gainLossPercent - b.gainLossPercent },
  name: { label: 'Name', compare: (a: InvestmentWithMetrics, b: InvestmentWithMetrics) => a.name.localeCompare(b.name) },
};
type Order = keyof typeof orders;

const InvestmentHoldings = ({ investments, isLoading, onEdit, onDelete, onAdd, onTrade, onShowTrades, hasSold = false }: InvestmentHoldingsProps) => {
  const reduceMotion = useReducedMotion();
  const [order, setOrder] = useState<Order>('value');
  const rows = useMemo(() => [...investments].sort(orders[order].compare), [investments, order]);
  const totalValue = investments.reduce((sum, investment) => sum + investment.totalValue, 0);
  // Opened from a dashboard row: bring that holding into view and mark it.
  const show = (useLocation().state as { show?: string } | null)?.show;
  useEffect(() => {
    if (show && !isLoading) document.getElementById(`holding-${show}`)?.scrollIntoView({ block: 'center' });
  }, [show, isLoading]);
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="holdings-title" className="text-xl text-foreground">Your investments</h2>
        {investments.length > 1 && (
          <Select value={order} onValueChange={(next) => setOrder(next as Order)}>
            <SelectTrigger aria-label="Sort holdings by" className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(orders).map(([key, { label }]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
          </Select>
        )}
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
        <motion.div {...arrive} className="dose-plastic dose-plastic--investments px-6 py-10 text-center">
          <h3 className="mx-auto text-lg text-foreground">{hasSold ? 'Nothing held right now' : 'No investments yet'}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-foreground/80">
            {hasSold ? 'Everything you held was sold. Its sales are listed below.' : 'Add your first holding to see its value and gain or loss here.'}
          </p>
          <Button type="button" className="mt-5" onClick={onAdd}>Add investment</Button>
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
              {rows.map((investment) => (
                <motion.tr key={investment.id} id={`holding-${investment.id}`} layout={reduceMotion ? false : 'position'} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className={`${show === investment.id ? 'bg-secondary ' : ''}border-b border-border transition-colors duration-micro hover:bg-accent/60`}>
                  <th scope="row" className={`${cellClass} pl-0 text-left font-normal sm:pl-3`}>
                    <span className="block font-medium text-foreground">{investment.name}</span>
                    <span className="mt-0.5 hidden font-figure text-sm text-muted-foreground lg:block">{symbolLine(investment.symbol)}</span>
                    <span className="mt-0.5 block font-figure text-sm text-muted-foreground lg:hidden">
                      {investment.shares} {investment.shares === 1 ? 'unit' : 'units'}
                    </span>
                  </th>
                  <td className={`${cellClass} hidden text-right font-figure text-foreground lg:table-cell`}>{investment.shares}</td>
                  <td className={`${cellClass} hidden text-right font-figure text-foreground lg:table-cell`}>{inr(investment.current_price)}</td>
                  <td className={`${cellClass} text-right`}>
                    <span className="block whitespace-nowrap font-figure text-base text-foreground">{inr(investment.totalValue)}</span>
                    <span className="mt-1.5 ml-auto hidden h-1.5 w-28 overflow-hidden rounded-pill bg-muted lg:block" role="img" aria-label={`${(totalValue > 0 ? (investment.totalValue / totalValue) * 100 : 0).toFixed(0)}% of your portfolio`}>
                      <span className="dose-fill block h-full origin-left rounded-pill bg-data-investments" style={{ transform: `scaleX(${totalValue > 0 ? investment.totalValue / totalValue : 0})` }} />
                    </span>
                    <DeltaPill value={investment.gainLossPercent} format="percent" fractionDigits={1} className="mt-1 lg:hidden" />
                  </td>
                  <td className={`${cellClass} hidden text-right lg:table-cell`}>
                    <DeltaPill value={investment.gainLoss} percent={investment.gainLossPercent} />
                  </td>
                  <td className="py-2 pl-1 pr-0 align-middle text-right sm:pr-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Options for ${investment.name}`}>
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onTrade(investment, 'buy')} className="min-h-11">
                          <Plus className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          Buy more
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onTrade(investment, 'sell')} className="min-h-11">
                          <Minus className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          Sell
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onShowTrades(investment)} className="min-h-11">
                          <ListOrdered className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          Trades
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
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
                </motion.tr>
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
