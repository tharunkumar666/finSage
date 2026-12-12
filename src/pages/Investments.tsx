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
import AddInvestmentDialog from '@/components/investments/AddInvestmentDialog';
import EditInvestmentDialog from '@/components/investments/EditInvestmentDialog';
import InvestmentRecommendations from '@/components/investments/InvestmentRecommendations';
import { useInvestments, useDeleteInvestment } from '@/hooks/useInvestments';
import { useToast } from '@/hooks/use-toast';
import type { InvestmentWithMetrics } from '@/types';

const Investments = () => {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<InvestmentWithMetrics | null>(null);

  const { data: rawInvestments, isLoading, isError, isFetching, refetch } = useInvestments();
  const deleteMutation = useDeleteInvestment();

  const userInvestments: InvestmentWithMetrics[] = (rawInvestments ?? []).map(inv => {
    const totalValue = Number(inv.shares) * Number(inv.current_price);
    const purchaseValue = inv.purchase_price ? Number(inv.shares) * Number(inv.purchase_price) : totalValue;
    const gainLoss = totalValue - purchaseValue;
    const gainLossPercent = purchaseValue > 0 ? (gainLoss / purchaseValue) * 100 : 0;
    return { ...inv, totalValue, gainLoss, gainLossPercent };
  });

  const removeInvestment = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast({ title: 'Investment removed', description: 'Your investment has been successfully removed.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to remove investment', variant: 'destructive' });
    }
  };

  const openEditDialog = (investment: InvestmentWithMetrics) => {
    setEditingInvestment(investment);
    setIsEditDialogOpen(true);
  };

  const loadFailed = isError && !rawInvestments;
  const errorPanel = (
    <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3 text-sm">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <div>
          <p className="font-semibold text-foreground">Your holdings could not load</p>
          <p className="mt-1 text-muted-foreground">Check your connection, then try again. Nothing in your portfolio was changed.</p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={() => refetch()}
        className="w-full shrink-0 rounded-lg hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55] sm:w-auto"
      >
        <RefreshCw className={`h-4 w-4 ${isFetching ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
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
  const triggerClass = 'min-h-11 min-w-0 whitespace-normal px-2 text-center text-xs leading-tight transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:whitespace-nowrap sm:px-3 sm:text-sm';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-16">
          <div className="mb-6 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Investment portfolio</h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">Manage and track your investments</p>
            </div>
            <Button
              className="min-h-10 rounded-lg focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]"
              onClick={() => setIsAddDialogOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Investment
            </Button>
          </div>

          <AddInvestmentDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={() => {}} />
          <EditInvestmentDialog investment={editingInvestment} open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} onSuccess={() => setEditingInvestment(null)} />

          {isLoading ? (
            <div aria-hidden="true" className="mb-8 grid grid-cols-1 gap-4 border-y border-border py-4 sm:grid-cols-[auto_auto_1fr] sm:gap-8">
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-48" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-6 w-40" />
              </div>
            </div>
          ) : !loadFailed && (
            <InvestmentOverview investments={userInvestments} />
          )}

          <Tabs defaultValue="holdings" className="space-y-6">
            <TabsList className="h-auto min-h-11 grid w-full grid-cols-2 gap-1 rounded-xl sm:inline-grid sm:w-auto sm:grid-cols-4">
              <TabsTrigger value="holdings" className={triggerClass}>My Holdings</TabsTrigger>
              <TabsTrigger value="recommendations" className={triggerClass}>AI Recommendations</TabsTrigger>
              <TabsTrigger value="portfolio" className={triggerClass}>Portfolio Analysis</TabsTrigger>
              <TabsTrigger value="transactions" className={triggerClass}>Recent Transactions</TabsTrigger>
            </TabsList>

            <TabsContent value="holdings" className="space-y-6">
              {loadFailed ? errorPanel : (
                <InvestmentHoldings investments={userInvestments} isLoading={isLoading} onEdit={openEditDialog} onDelete={removeInvestment} />
              )}
            </TabsContent>

            <TabsContent value="recommendations" className="space-y-6">
              {loadFailed ? errorPanel : isLoading ? tabSkeleton : <InvestmentRecommendations investments={userInvestments} />}
            </TabsContent>

            <TabsContent value="portfolio" className="space-y-6">
              {loadFailed ? errorPanel : isLoading ? tabSkeleton : <PortfolioAnalysis investments={userInvestments} />}
            </TabsContent>

            <TabsContent value="transactions">
              <section aria-labelledby="transactions-title">
                <h2 id="transactions-title" className="text-lg font-semibold text-foreground">Recent transactions</h2>
                <p className="mt-1 text-sm text-muted-foreground">Your latest investment activity</p>
                <div className="mt-4 rounded-xl bg-secondary px-6 py-10 text-center">
                  <p className="font-medium text-foreground">Transaction history coming soon</p>
                  <p className="mt-1 text-sm text-muted-foreground">We’re working on tracking your buy/sell activity automatically.</p>
                </div>
              </section>
            </TabsContent>
          </Tabs>
        </main>
      </PageTransition>
      <Footer />
    </div>
  );
};

export default Investments;
