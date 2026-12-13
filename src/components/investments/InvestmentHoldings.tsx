import IndiaStockLinks from './IndiaStockLinks';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Trash2, Edit2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { inr, signedInr, signedPercent, deltaTone } from '@/components/investments/figures';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentHoldingsProps {
  investments: InvestmentWithMetrics[];
  isLoading: boolean;
  onEdit: (investment: InvestmentWithMetrics) => void;
  onDelete: (id: string) => void;
}

const headClass = 'px-3 py-2.5 text-sm font-medium text-muted-foreground whitespace-nowrap';
const cellClass = 'px-3 py-3 align-top';

const InvestmentHoldings = ({ investments, isLoading, onEdit, onDelete }: InvestmentHoldingsProps) => {
  const reduceMotion = useReducedMotion();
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
    <section aria-labelledby="holdings-title">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 id="holdings-title" className="text-lg font-semibold text-foreground">Your investments</h2>
        <p className="text-sm text-muted-foreground">Manage your current investment portfolio</p>
      </div>

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading holdings" className="border-t border-border">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 border-b border-border px-3 py-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="flex items-center gap-6">
                <Skeleton className="hidden h-4 w-16 sm:block" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : investments.length === 0 ? (
        <motion.div {...arrive} className="rounded-xl bg-secondary px-6 py-10 text-center">
          <h3 className="text-base font-semibold text-foreground">No investments yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Add your first holding to see its value and gain or loss here.
          </p>
          <Link
            to="/investments"
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-input bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-px"
          >
            Add Investment
          </Link>
        </motion.div>
      ) : (
        <motion.div {...arrive} className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Your investments with value and gain or loss against purchase price</caption>
            <thead>
              <tr className="border-y border-border text-left">
                <th scope="col" className={headClass}>Holding</th>
                <th scope="col" className={`${headClass} hidden text-right sm:table-cell`}>Shares</th>
                <th scope="col" className={`${headClass} hidden text-right sm:table-cell`}>Price per share</th>
                <th scope="col" className={`${headClass} text-right`}>Total value</th>
                <th scope="col" className={`${headClass} hidden text-right sm:table-cell`}>Gain/loss</th>
                <th scope="col" className={`${headClass} w-12`}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {investments.map((investment) => (
                <tr key={investment.id} className="border-b border-border">
                  <th scope="row" className={`${cellClass} text-left font-normal`}>
                    <span className="block font-medium text-foreground">{investment.name}</span>
                    <span className="block text-sm text-muted-foreground">{investment.symbol}</span>
                    <IndiaStockLinks symbol={investment.symbol} />
                    <span className="mt-0.5 block text-sm text-muted-foreground tabular-nums sm:hidden">
                      {investment.shares} shares at {inr(investment.current_price)}
                    </span>
                  </th>
                  <td className={`${cellClass} hidden text-right text-foreground tabular-nums sm:table-cell`}>{investment.shares}</td>
                  <td className={`${cellClass} hidden text-right text-foreground tabular-nums sm:table-cell`}>{inr(investment.current_price)}</td>
                  <td className={`${cellClass} text-right tabular-nums`}>
                    <span className="block font-semibold text-foreground">{inr(investment.totalValue)}</span>
                    <span className={`block text-sm sm:hidden ${deltaTone(investment.gainLoss)}`}>
                      {signedInr(investment.gainLoss)} ({signedPercent(investment.gainLossPercent)})
                    </span>
                  </td>
                  <td className={`${cellClass} hidden text-right tabular-nums sm:table-cell ${deltaTone(investment.gainLoss)}`}>
                    <span className="block">{signedInr(investment.gainLoss)}</span>
                    <span className="block text-sm">{signedPercent(investment.gainLossPercent)}</span>
                  </td>
                  <td className="px-1 py-2 align-top text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Options for ${investment.name}`}
                          className="relative h-9 w-9 rounded-lg p-0 before:absolute before:-inset-1 before:content-[''] hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(investment)} className="focus:bg-secondary focus:text-foreground">
                          <Edit2 className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(investment.id)}
                          className="text-destructive focus:bg-secondary focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove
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
    </section>
  );
};

export default InvestmentHoldings;
