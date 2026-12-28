import { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DeltaPill } from '@/components/ui/delta-pill';
import ConfirmRemoveDialog from '@/components/ConfirmRemoveDialog';
import { useToast } from '@/hooks/use-toast';
import { useDeleteTrade, useTrades } from '@/hooks/useInvestments';
import { inr, signedPercent } from '@/components/investments/figures';
import { OversellError, replayTrades, returnsFor, tradeOrder, trimUnits, type Sale, type Trade, type TradeSide } from '@/lib/ledger';
import { indiaToday, shortDate } from '@/lib/valueHistory';
import type { TradeTarget } from './TradeDialog';

interface TradesDialogProps {
  holding: (TradeTarget & { shares: number }) | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTrade: (side: TradeSide, editing?: Trade) => void;
}

const termLabel = (sale: Sale) => {
  if (sale.longTermUnits >= sale.units - 1e-7) return 'Long-term';
  if (sale.longTermUnits <= 1e-7) return 'Short-term';
  return `Long-term ${inr(sale.longTermProfit)}, short-term ${inr(sale.shortTermProfit)}`;
};

/** Every buy and sell of one holding, with what each sale made. */
const TradesDialog = ({ holding, open, onOpenChange, onTrade }: TradesDialogProps) => {
  const { toast } = useToast();
  const { data: allTrades, isLoading, isError } = useTrades(open);
  const deleteTrade = useDeleteTrade();
  const [removing, setRemoving] = useState<Trade | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { if (open) setProblem(null); }, [open, holding?.id]);

  const trades = useMemo(
    () => (allTrades ?? []).filter((t) => t.investment_id === holding?.id).sort(tradeOrder),
    [allTrades, holding],
  );
  const replay = useMemo(() => { try { return replayTrades(trades); } catch { return null; } }, [trades]);
  const salesById = new Map((replay?.sales ?? []).map((sale) => [sale.tradeId, sale]));
  const currentValue = (holding?.shares ?? 0) * (holding?.current_price ?? 0);
  const returns = returnsFor(trades, currentValue, indiaToday());
  const hasSales = (replay?.sales.length ?? 0) > 0;
  const onlyTrade = trades.length === 1;

  // A buy that later sales took units from cannot go on its own: say so here, where the trades are.
  const usedBySales = 'Later sales used these units. Change or remove those sales first.';
  const askToRemove = (trade: Trade) => {
    setProblem(null);
    try { replayTrades(trades.filter((t) => t.id !== trade.id)); }
    catch (error) { if (error instanceof OversellError) { setProblem(usedBySales); return; } }
    setRemoving(trade);
  };
  const remove = async () => {
    if (!removing) return;
    try {
      await deleteTrade.mutateAsync(removing.id);
      toast({ title: 'Trade removed', description: `${holding?.name}: units and buy price were worked out again.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setProblem(/cannot sell/.test(message) ? usedBySales : message || 'The trade was not removed. Check your connection and try again.');
    } finally {
      setRemoving(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Trades</DialogTitle>
          <DialogDescription>{holding?.name}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {isLoading ? (
            <div aria-busy="true" aria-label="Loading trades" className="space-y-3">
              <Skeleton className="h-5 w-48" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" />
            </div>
          ) : isError ? (
            <p role="alert" className="text-sm text-muted-foreground"><span className="text-error">Error:</span> Trades could not load. Close this and try again.</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 border-y border-border sm:grid-cols-4">
                <div className="py-3 pr-3">
                  <dt className="text-sm text-muted-foreground">Units held</dt>
                  <dd className="mt-1 font-figure text-foreground">{trimUnits(replay?.units ?? 0)}</dd>
                </div>
                <div className="border-l border-border py-3 pl-3 pr-3">
                  <dt className="text-sm text-muted-foreground">Buy price</dt>
                  <dd className="mt-1 font-figure text-foreground">{replay?.averagePrice ? inr(replay.averagePrice) : '—'}</dd>
                </div>
                <div className="border-t border-border py-3 pr-3 sm:border-l sm:border-t-0 sm:pl-3">
                  <dt className="text-sm text-muted-foreground">Profit from sales</dt>
                  <dd className="mt-1">{hasSales ? <DeltaPill value={replay!.realisedProfit} /> : <span className="text-sm text-muted-foreground">No sales yet</span>}</dd>
                </div>
                <div className="border-l border-t border-border py-3 pl-3 sm:border-t-0">
                  <dt className="text-sm text-muted-foreground">{returns.yearly !== null ? 'Yearly return' : 'Return so far'}</dt>
                  <dd className="mt-1 font-figure text-foreground">
                    {returns.yearly !== null ? signedPercent(returns.yearly * 100) : returns.overall !== null ? signedPercent(returns.overall * 100) : '—'}
                  </dd>
                </div>
              </dl>
              {returns.yearly === null && returns.firstDate && (replay?.units ?? 0) > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">A yearly return shows once your first trade is a year old.</p>
              )}

              {problem && (
                <p role="alert" className="mt-4 rounded-control border border-error bg-error-soft px-3 py-2 text-sm text-foreground">
                  <span className="font-medium text-error">Not removed:</span> {problem}
                </p>
              )}
              <ul className="mt-4 border-t border-border" aria-label="Trades, oldest first">
                {trades.map((trade) => {
                  const sale = salesById.get(trade.id);
                  return (
                    <li key={trade.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b border-border py-3">
                      <div className="min-w-0">
                        <p className="text-sm text-foreground">
                          <span className="font-medium">{trade.side === 'buy' ? 'Bought' : 'Sold'}</span>{' '}
                          <span className="font-figure">{trimUnits(trade.units)} at {inr(trade.price)}</span>
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          <span className="font-figure">{shortDate(trade.trade_date, true)}</span>
                          {trade.charges > 0 && <> · charges <span className="font-figure">{inr(trade.charges)}</span></>}
                          {trade.note && <> · {trade.note}</>}
                        </p>
                        {sale && (
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <DeltaPill value={sale.profit} /> <span>{termLabel(sale)}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Change this ${trade.side === 'buy' ? 'buy' : 'sale'} from ${shortDate(trade.trade_date, true)}`} onClick={() => onTrade(trade.side, trade)}>
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" disabled={onlyTrade} aria-label={onlyTrade ? 'The only trade cannot be removed' : `Remove this ${trade.side === 'buy' ? 'buy' : 'sale'} from ${shortDate(trade.trade_date, true)}`} onClick={() => askToRemove(trade)}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {hasSales && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Units are sold oldest first. Long-term means held more than 12 months, the line for listed Indian shares and equity funds. Debt funds and foreign shares follow other tax rules.
                </p>
              )}
              {onlyTrade && (
                <p className="mt-3 text-sm text-muted-foreground">To take this holding off your list, use Remove on the holding instead.</p>
              )}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={!replay || replay.units <= 0} onClick={() => onTrade('sell')}>Sell</Button>
          <Button type="button" onClick={() => onTrade('buy')}>Buy more</Button>
        </DialogFooter>
      </DialogContent>
      <ConfirmRemoveDialog
        open={removing !== null}
        onOpenChange={(next) => { if (!next) setRemoving(null); }}
        name={removing ? `${removing.side === 'buy' ? 'Buy' : 'Sale'} of ${trimUnits(removing.units)} on ${shortDate(removing.trade_date, true)}` : undefined}
        busy={deleteTrade.isPending}
        description="Units and buy price are worked out again without it. This cannot be undone, but you can add the trade again."
        action="Remove trade"
        onConfirm={() => void remove()}
      />
    </Dialog>
  );
};

export default TradesDialog;
