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
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useInvestments, useDeleteInvestment } from '@/hooks/useInvestments';
import { useToast } from '@/hooks/use-toast';
import type { InvestmentWithMetrics } from '@/types';

const Investments = () => {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<InvestmentWithMetrics | null>(null);

  const [removing, setRemoving] = useState<InvestmentWithMetrics | null>(null);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);

  const { data: rawInvestments, isLoading, isError, isFetching, refetch } = useInvestments();
  const deleteMutation = useDeleteInvestment();

  const userInvestments: InvestmentWithMetrics[] = (rawInvestments ?? []).map(inv => {
    const totalValue = Number(inv.shares) * Number(inv.current_price);
    const purchaseValue = inv.purchase_price ? Number(inv.shares) * Number(inv.purchase_price) : totalValue;
    const gainLoss = totalValue - purchaseValue;
    const gainLossPercent = purchaseValue > 0 ? (gainLoss / purchaseValue) * 100 : 0;
    return { ...inv, totalValue, gainLoss, gainLossPercent };
  });

  const askToRemove = (id: string) => {
    setRemoving(userInvestments.find((investment) => investment.id === id) ?? null);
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
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-16">
          <div className="mb-6 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl text-foreground sm:text-4xl">Investment portfolio</h1>
              <p className="mt-2 text-base text-muted-foreground">Manage and track your investments</p>
            </div>
            <Button className="w-full sm:w-auto" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add investment
            </Button>
          </div>

          <AddInvestmentDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={() => {}} />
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
          ) : !loadFailed && (
            <InvestmentOverview investments={userInvestments} />
          )}

          <Tabs defaultValue="holdings" className="space-y-6">
            <TabsList className="grid h-auto w-full grid-cols-2 sm:inline-grid sm:w-auto sm:grid-cols-4">
              <TabsTrigger value="holdings" className={triggerClass}>My holdings</TabsTrigger>
              <TabsTrigger value="recommendations" className={triggerClass}>AI recommendations</TabsTrigger>
              <TabsTrigger value="portfolio" className={triggerClass}>Portfolio analysis</TabsTrigger>
              <TabsTrigger value="transactions" className={triggerClass}>Recent transactions</TabsTrigger>
            </TabsList>

            <TabsContent value="holdings" className="space-y-6">
              {loadFailed ? errorPanel : (
                <InvestmentHoldings investments={userInvestments} isLoading={isLoading} onEdit={openEditDialog} onDelete={askToRemove} />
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
                <h2 id="transactions-title" className="text-xl text-foreground">Recent transactions</h2>
                <p className="mt-1 text-sm text-muted-foreground">Your latest investment activity</p>
                <div className="mt-4 rounded-card border border-border bg-secondary px-6 py-10 text-center">
                  <p className="font-medium text-foreground">Transaction history coming soon</p>
                  <p className="mt-1 text-sm text-muted-foreground">We’re working on tracking your buy/sell activity automatically.</p>
                </div>
              </section>
            </TabsContent>
          </Tabs>
        </main>
      </PageTransition>
      <AlertDialog open={isRemoveOpen} onOpenChange={(open) => { if (!deleteMutation.isPending) setIsRemoveOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words font-display text-xl">Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be deleted from your portfolio and reports. This cannot be undone, but you can add it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel disabled={deleteMutation.isPending}>Keep it</AlertDialogCancel>
            <Button type="button" variant="destructive" loading={deleteMutation.isPending} onClick={() => void removeInvestment()}>Remove investment</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Footer />
    </div>
  );
};

export default Investments;
