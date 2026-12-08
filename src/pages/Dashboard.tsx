import { AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import PageTransition from '@/components/PageTransition';
import NetWorthCard from '@/components/dashboard/NetWorthCard';
import PortfolioChart from '@/components/dashboard/PortfolioChart';
import DashboardMetrics from '@/components/dashboard/DashboardMetrics';
import DashboardPortfolio from '@/components/dashboard/DashboardPortfolio';
import DashboardGoals from '@/components/dashboard/DashboardGoals';
import DashboardQuickActions from '@/components/dashboard/DashboardQuickActions';
import DashboardActivity from '@/components/dashboard/DashboardActivity';
import DashboardDebtOverview from '@/components/dashboard/DashboardDebtOverview';
import MarketNewsPanel from '@/components/dashboard/MarketNewsPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useQueryClient } from '@tanstack/react-query';

const Dashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useDashboardData();

  const investments = data?.investments ?? [];
  const debts = data?.debts ?? [];
  const goals = data?.goals ?? [];
  const activities = data?.activities ?? [];
  const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Investor';

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background">
        <Header />
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-dvh bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <Card className="rounded-2xl border-border max-w-md w-full">
            <CardContent className="p-8 text-center">
              <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-4" />
              <h2 className="text-lg font-display font-semibold text-foreground mb-2">Failed to load dashboard data</h2>
              <p className="mb-6 text-sm text-muted-foreground">Dashboard data could not be loaded. Check your connection and try again.</p>
              <Button
                onClick={() => queryClient.invalidateQueries()}
                className="gradient-bg text-primary-foreground rounded-xl"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background pb-20 md:pb-0">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <div className="mb-7 sm:mb-9">
            <p className="mb-2 text-sm font-semibold text-primary">Your financial overview</p>
            <h1 className="text-balance font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {userName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Review your investments, goals, and repayments to decide what needs your attention next.
            </p>
          </div>

          <section aria-label="Your balance and next steps" className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,.85fr)] lg:items-stretch sm:gap-5">
            <NetWorthCard investments={investments} debts={debts} />
            <DashboardQuickActions />
          </section>

          <DashboardMetrics investments={investments} debts={debts} goals={goals} />

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <DashboardPortfolio investments={investments} />
            <DashboardGoals goals={goals} />
          </div>

          <section aria-label="Portfolio and market updates" className="mb-6 grid gap-5 lg:grid-cols-2 sm:gap-6">
            <PortfolioChart investments={investments} />
            <MarketNewsPanel />
          </section>

          <div className="grid gap-5 lg:grid-cols-2 sm:gap-6">
            <DashboardActivity activities={activities} />
            <DashboardDebtOverview debts={debts} />
          </div>
        </main>
      </PageTransition>
      <Footer />
    </div>
  );
};

export default Dashboard;
