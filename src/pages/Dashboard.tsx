import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import PageTransition from '@/components/PageTransition';
import PortfolioChart from '@/components/dashboard/PortfolioChart';
import DashboardMetrics from '@/components/dashboard/DashboardMetrics';
import DashboardGoals from '@/components/dashboard/DashboardGoals';
import MarketNewsPanel from '@/components/dashboard/MarketNewsPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useQueryClient } from '@tanstack/react-query';

const container = 'mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16';

const Dashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useDashboardData();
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
                <h1 className="font-display text-2xl font-semibold text-foreground">Failed to load dashboard data</h1>
                <p className="mt-2 text-base text-muted-foreground">Dashboard data could not be loaded. Check your connection and try again.</p>
                <Button
                  type="button"
                  onClick={() => void retry()}
                  disabled={isRetrying}
                  aria-busy={isRetrying}
                  className="mt-6 h-10 rounded-lg px-4 transition-[background-color,transform] duration-[var(--dur-micro)] active:translate-y-px focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55]"
                >
                  {isRetrying ? (
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  )}
                  Retry
                </Button>
              </div>
            </main>
          </PageTransition>
        ) : (
          <PageTransition key="content">
            <main id="main-content" role="main" className={`${container} py-6 sm:py-8`}>
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h1 className="text-balance font-display text-2xl font-semibold text-foreground sm:text-3xl">
                  Your money picture
                </h1>
                <p className="text-sm text-muted-foreground">Welcome back, {userName}</p>
              </div>

              <DashboardMetrics investments={investments} debts={debts} />

              <section
                aria-label="Portfolio, goals, and market briefing"
                className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-12"
              >
                <div className="grid min-w-0 content-start gap-10">
                  <PortfolioChart investments={investments} />
                  <DashboardGoals goals={goals} />
                </div>
                <MarketNewsPanel />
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
