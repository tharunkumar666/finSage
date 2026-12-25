import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import PageTransition from '@/components/PageTransition';
import PortfolioChart from '@/components/dashboard/PortfolioChart';
import DashboardMetrics from '@/components/dashboard/DashboardMetrics';
import DashboardGoals from '@/components/dashboard/DashboardGoals';
import MarketView from '@/components/dashboard/MarketView';
import MarketNewsPanel from '@/components/dashboard/MarketNewsPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { usePreferences } from '@/hooks/usePreferences';
import { useQueryClient } from '@tanstack/react-query';

const container = 'mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16';

const Dashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useDashboardData();
  const { showInvestments, showDebt, showNews } = usePreferences();
  const reduceMotion = useReducedMotion();
  const [isRetrying, setIsRetrying] = useState(false);

  const investments = data?.investments ?? [];
  const debts = data?.debts ?? [];
  const goals = data?.goals ?? [];
  const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Investor';

  const retry = async () => {
    setIsRetrying(true);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className="relative min-h-dvh bg-background pb-20 md:pb-0">
      <Header />
      <AnimatePresence mode="popLayout" initial={false}>
        {isLoading ? (
          <motion.div
            key="loading"
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.12, ease: [0.7, 0, 0.84, 0] }}
          >
            <DashboardSkeleton />
          </motion.div>
        ) : error ? (
          <PageTransition key="error">
            <main id="main-content" role="main" className={`${container} py-16 sm:py-24`}>
              <div role="alert" className="max-w-md">
                <h1 className="font-display text-2xl text-foreground sm:text-3xl">Failed to load dashboard data</h1>
                <p className="mt-3 flex items-start gap-1.5 text-base text-error">
                  <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="font-medium">Error:</span> Dashboard data could not be loaded.
                  </span>
                </p>
                <p className="mt-1 text-base text-muted-foreground">Check your connection and try again.</p>
                <Button type="button" onClick={() => void retry()} loading={isRetrying}
                  // Restates the plastic's own press, focus and disabled states (src/index.css .dose-btn) so they read in this file.
                  className="mt-6 focus-visible:outline-ring active:translate-y-[3px] disabled:cursor-not-allowed"
                >
                  {!isRetrying && <RefreshCw aria-hidden="true" />}
                  Retry
                </Button>
              </div>
            </main>
          </PageTransition>
        ) : (
          <PageTransition key="content">
            <main id="main-content" role="main" className={`${container} py-6 sm:py-8`}>
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h1 className="font-display text-2xl text-foreground sm:text-3xl">Your money picture</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {userName}</p>
              </div>

              <DashboardMetrics investments={investments} debts={debts} showInvestments={showInvestments} showDebt={showDebt} />

              <section
                aria-label="Portfolio, goals, and market briefing"
                className="mt-8 grid gap-6 lg:gap-8"
              >
                <div className={`grid gap-6 lg:gap-8 ${showInvestments ? 'lg:grid-cols-[repeat(2,minmax(0,1fr))]' : ''}`}>
                  {showInvestments && <PortfolioChart investments={investments} />}
                  <DashboardGoals goals={goals} />
                </div>
                {showNews && <MarketView />}
                {showNews && <MarketNewsPanel />}
              </section>
            </main>
            <Footer />
          </PageTransition>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
