import { useState } from 'react';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import InvestmentOverview, { PortfolioAnalysis } from '@/components/investments/InvestmentOverview';
import InvestmentHoldings from '@/components/investments/InvestmentHoldings';
import ValueHistory from '@/components/investments/ValueHistory';
import TradeDialog from '@/components/investments/TradeDialog';
import TradesDialog from '@/components/investments/TradesDialog';
import SoldHoldings from '@/components/investments/SoldHoldings';
import AddInvestmentDialog from '@/components/investments/AddInvestmentDialog';
import EditInvestmentDialog from '@/components/investments/EditInvestmentDialog';
import InvestmentRecommendations from '@/components/investments/InvestmentRecommendations';
import ConfirmRemoveDialog from '@/components/ConfirmRemoveDialog';
import { useInvestments, useDeleteInvestment, useSoldInvestments } from '@/hooks/useInvestments';
import { useOpenOnArrival } from '@/hooks/useOpenOnArrival';
import { useToast } from '@/hooks/use-toast';
import type { Investment, InvestmentWithMetrics } from '@/types';
import type { Trade, TradeSide } from '@/lib/ledger';

const Investments = () => {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  useOpenOnArrival(setIsAddDialogOpen);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<InvestmentWithMetrics | null>(null);

  const [removing, setRemoving] = useState<InvestmentWithMetrics | null>(null);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);

  // Buy more, Sell and the Trades list. Opening a trade from the list closes it, and saving returns there.
  const [tradeFor, setTradeFor] = useState<string | null>(null);
  const [tradeSide, setTradeSide] = useState<TradeSide>('buy');
  const [tradeEditing, setTradeEditing] = useState<Trade | null>(null);
  const [isTradeOpen, setIsTradeOpen] = useState(false);
  const [listFor, setListFor] = useState<string | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);
  const [backToList, setBackToList] = useState(false);

  const { data: rawInvestments, isLoading, isError, isFetching, refetch } = useInvestments();
  const { data: soldInvestments } = useSoldInvestments();
  const deleteMutation = useDeleteInvestment();

  const userInvestments: InvestmentWithMetrics[] = (rawInvestments ?? []).map(inv => {
    const totalValue = Number(inv.shares) * Number(inv.current_price);
    const purchaseValue = inv.purchase_price ? Number(inv.shares) * Number(inv.purchase_price) : totalValue;
    const gainLoss = totalValue - purchaseValue;
    const gainLossPercent = purchaseValue > 0 ? (gainLoss / purchaseValue) * 100 : 0;
    return { ...inv, totalValue, gainLoss, gainLossPercent };
  });

  const askToRemove = (id: string) => {
    const sold = soldInvestments?.find((investment) => investment.id === id);
    setRemoving(userInvestments.find((investment) => investment.id === id)
      ?? (sold ? { ...sold, totalValue: 0, gainLoss: 0, gainLossPercent: 0 } : null));
    setIsRemoveOpen(true);
  };

  const removeInvestment = async () => {
    if (!removing) return;
    try {
      await deleteMutation.mutateAsync(removing.id);
      setIsRemoveOpen(false);
      toast({ title: 'Investment removed', description: 'Your investment has been successfully removed.' });
    } catch {
      toast({ title: 'Error', description: 'The investment was not removed. Check your connection and try again.', variant: 'destructive' });
    }
  };

  const findHolding = (id: string | null): Investment | undefined =>
    id ? [...(rawInvestments ?? []), ...(soldInvestments ?? [])].find((investment) => investment.id === id) : undefined;
  const openTrade = (id: string, side: TradeSide, editing: Trade | null = null, fromList = false) => {
    setTradeFor(id); setTradeSide(side); setTradeEditing(editing); setBackToList(fromList);
    if (fromList) setIsListOpen(false);
    setIsTradeOpen(true);
  };
  const tradeOpenChange = (open: boolean) => {
    setIsTradeOpen(open);
    if (!open && backToList) { setBackToList(false); setIsListOpen(true); }
  };
  const openList = (id: string) => { setListFor(id); setIsListOpen(true); };
  const tradeHolding = findHolding(tradeFor);
  const listHolding = findHolding(listFor);

  const openEditDialog = (investment: InvestmentWithMetrics) => {
    setEditingInvestment(investment);
    setIsEditDialogOpen(true);
  };

  const loadFailed = isError && !rawInvestments;
  const errorPanel = (
    <div role="alert" className="flex flex-col gap-4 rounded-card border border-border bg-card px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 items-start gap-3 text-sm">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
        <div>
          <p className="font-medium text-foreground"><span className="text-error">Error:</span> Your holdings could not load</p>
          <p className="mt-1 text-muted-foreground">Check your connection, then try again. Nothing in your portfolio was changed.</p>
        </div>
      </div>
      <Button type="button" variant="secondary" loading={isFetching} onClick={() => refetch()} className="w-full shrink-0 sm:w-auto">
        {!isFetching && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
        Try again
      </Button>
    </div>
  );
  const tabSkeleton = (
    <div aria-busy="true" aria-label="Loading your portfolio" className="space-y-3 border-t border-border py-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-4 w-full max-w-lg" />
    </div>
  );
  const triggerClass = 'min-w-0 whitespace-normal px-2 text-center leading-tight sm:whitespace-nowrap sm:px-4';

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
          <div className="mb-6 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl text-foreground sm:text-4xl">Investment portfolio</h1>
            </div>
            {(isLoading || userInvestments.length > 0) && (
              <Button className="w-full sm:w-auto" onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add investment
              </Button>
            )}
          </div>

          <AddInvestmentDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={() => {}} />
          <TradeDialog holding={tradeHolding ?? null} side={tradeSide} editing={tradeEditing} open={isTradeOpen} onOpenChange={tradeOpenChange} />
          <TradesDialog holding={listHolding ? { ...listHolding, shares: Number(listHolding.shares), current_price: Number(listHolding.current_price) } : null}
            open={isListOpen} onOpenChange={setIsListOpen} onTrade={(side, editing) => listFor && openTrade(listFor, side, editing ?? null, true)} />
          <EditInvestmentDialog investment={editingInvestment} open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} onSuccess={() => setEditingInvestment(null)} />

          {isLoading ? (
            <div aria-hidden="true" className="mb-8 grid grid-cols-1 gap-4 border-y border-border py-5 sm:grid-cols-[auto_auto_1fr] sm:gap-10">
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-10 w-56" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-7 w-48 rounded-pill" />
              </div>
            </div>
          ) : !loadFailed && userInvestments.length > 0 && (
            <>
              <InvestmentOverview investments={userInvestments} />
              <ValueHistory investments={userInvestments} />
            </>
          )}

          <Tabs defaultValue="holdings" className="space-y-6">
            <TabsList className="grid h-auto w-full grid-cols-3 sm:inline-grid sm:w-auto">
              <TabsTrigger value="holdings" className={triggerClass}>My holdings</TabsTrigger>
              <TabsTrigger value="recommendations" className={triggerClass}><span className="sm:hidden">AI review</span><span className="hidden sm:inline">AI portfolio review</span></TabsTrigger>
              <TabsTrigger value="portfolio" className={triggerClass}><span className="sm:hidden">Analysis</span><span className="hidden sm:inline">Portfolio analysis</span></TabsTrigger>
            </TabsList>

            <TabsContent value="holdings" className="space-y-6">
              {loadFailed ? errorPanel : (
                <>
                  <InvestmentHoldings investments={userInvestments} isLoading={isLoading} hasSold={(soldInvestments?.length ?? 0) > 0} onEdit={openEditDialog} onDelete={askToRemove} onAdd={() => setIsAddDialogOpen(true)}
                    onTrade={(investment, side) => openTrade(investment.id, side)} onShowTrades={(investment) => openList(investment.id)} />
                  <SoldHoldings onShowTrades={(investment) => openList(investment.id)} onRemove={(investment) => askToRemove(investment.id)} />
                </>
              )}
            </TabsContent>

            <TabsContent value="recommendations" className="space-y-6">
              {loadFailed ? errorPanel : isLoading ? tabSkeleton : <InvestmentRecommendations investments={userInvestments} />}
            </TabsContent>

            <TabsContent value="portfolio" className="space-y-6">
              {loadFailed ? errorPanel : isLoading ? tabSkeleton : <PortfolioAnalysis investments={userInvestments} />}
            </TabsContent>
          </Tabs>
        </main>
      </PageTransition>
      <ConfirmRemoveDialog open={isRemoveOpen} onOpenChange={setIsRemoveOpen} name={removing?.name} busy={deleteMutation.isPending}
        description="It will be deleted from your portfolio and reports, with its buys and sells. This cannot be undone, but you can add it again."
        action="Remove investment" onConfirm={() => void removeInvestment()} />
      <Footer />
    </div>
  );
};

export default Investments;
