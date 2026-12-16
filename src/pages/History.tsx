
import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { History as HistoryIcon, Clock, User, Settings, CreditCard, TrendingUp, Shield, Search, RefreshCw, Calculator, Target, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import type { Json } from '@/integrations/supabase/types';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

interface ActivityItem {
  id: string;
  action: string;
  description: string;
  category: string;
  metadata: Json | null;
  created_at: string;
}

const History = () => {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const loadActivityHistory = useCallback(async () => {
    if (!user) {
      setActivities([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const { data, error } = await supabase
        .from('activity_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      setActivities(data ?? []);

      // Log the history view activity
      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'history_viewed',
        p_description: 'User viewed activity history',
        p_category: 'account'
      });

    } catch (error) {
      console.error('Error loading activity history:', error);
      setActivities([]);
      toast({
        title: "Error",
        description: "Failed to load your activity history. Try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    void loadActivityHistory();
  }, [loadActivityHistory]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'authentication':
        return <Shield className="h-4 w-4" />;
      case 'profile':
        return <User className="h-4 w-4" />;
      case 'investment':
        return <TrendingUp className="h-4 w-4" />;
      case 'settings':
        return <Settings className="h-4 w-4" />;
      case 'account':
        return <CreditCard className="h-4 w-4" />;
      case 'calculators':
        return <Calculator className="h-4 w-4" />;
      case 'debt':
        return <AlertCircle className="h-4 w-4" />;
      case 'goals':
        return <Target className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)} days ago`;

    return date.toLocaleString();
  };

  const filteredActivities = activities.filter(activity => {
    const matchesSearch = activity.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.action.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || activity.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const formatCategory = (category: string) =>
    category ? category.charAt(0).toUpperCase() + category.slice(1) : category;

  const enter = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 };
  const fade = { duration: prefersReducedMotion ? 0.15 : 0.22, ease: EASE_OUT };
  const fadeOut = { opacity: 0, transition: { duration: prefersReducedMotion ? 0.1 : 0.15 } };
  const view = loading ? 'loading' : filteredActivities.length === 0 ? 'empty' : 'list';

  // Timeline: a hairline rail down the left, a neutral marker per entry.
  const rail = 'relative before:absolute before:bottom-0 before:left-[1.125rem] before:top-0 before:w-px before:bg-border';
  const marker = 'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-pill border border-border bg-card';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-16">
        <div className="max-w-4xl">
          <h1 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
            Activity history
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Track all your account activities and changes
          </p>

          {/* Filters */}
          <div className="mt-10 flex flex-col gap-4 rounded-card border border-border bg-card p-4 sm:flex-row sm:items-end sm:p-5">
            <div className="flex-1">
              <label htmlFor="history-search" className="mb-1.5 block text-sm font-medium text-foreground">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="history-search"
                  type="search"
                  placeholder="Search activities…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="sm:w-56">
              <span id="history-category-label" className="mb-1.5 block text-sm font-medium text-foreground">
                Category
              </span>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger aria-labelledby="history-category-label">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="authentication">Authentication</SelectItem>
                  <SelectItem value="profile">Profile</SelectItem>
                  <SelectItem value="investment">Investment</SelectItem>
                  <SelectItem value="debt">Debt</SelectItem>
                  <SelectItem value="goals">Goals</SelectItem>
                  <SelectItem value="calculators">Calculators</SelectItem>
                  <SelectItem value="settings">Settings</SelectItem>
                  <SelectItem value="account">Account</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={loadActivityHistory} loading={refreshing} variant="secondary">
              {!refreshing && <RefreshCw aria-hidden="true" />}
              Refresh
            </Button>
          </div>

          {/* Activity timeline: skeleton and content share one grid cell so they cross-fade. */}
          <div className="mt-8 grid">
            <AnimatePresence initial={false}>
              {view === 'loading' && (
                <motion.div
                  key="loading"
                  aria-busy="true"
                  className="[grid-area:1/1]"
                  initial={{ opacity: 1 }}
                  exit={fadeOut}
                >
                  <span className="sr-only">Loading your activity history…</span>
                  <ul className={`space-y-6 ${rail}`} aria-hidden="true">
                    {[...Array(5)].map((_, i) => (
                      <li key={i} className="flex gap-4">
                        <span className={marker} />
                        <div className="flex-1 space-y-2 pt-1.5">
                          <Skeleton className="h-4 w-2/3 animate-none rounded" />
                          <Skeleton className="h-3 w-1/3 animate-none rounded" />
                          <Skeleton className="h-6 w-40 animate-none rounded-pill" />
                        </div>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {view === 'empty' && (
                <motion.div
                  key="empty"
                  className="dose-plastic px-6 py-10 [grid-area:1/1] sm:px-8"
                  initial={enter}
                  animate={{ opacity: 1, y: 0 }}
                  exit={fadeOut}
                  transition={fade}
                >
                  <HistoryIcon className="h-6 w-6 text-foreground" aria-hidden="true" />
                  <h2 className="mt-4 font-display text-xl tracking-[-0.03em] text-foreground">
                    No activities found
                  </h2>
                  <p className="mt-2 max-w-prose text-base text-foreground">
                    {searchTerm || categoryFilter !== 'all'
                      ? 'Try adjusting your filters to see more activities.'
                      : 'Your account activities will appear here as you use FinSage.'}
                  </p>
                </motion.div>
              )}

              {view === 'list' && (
                <motion.div
                  key="list"
                  className="[grid-area:1/1]"
                  initial={enter}
                  animate={{ opacity: 1, y: 0 }}
                  exit={fadeOut}
                  transition={fade}
                >
                  <ol className={`space-y-2 ${rail}`} aria-label="Activities, newest first">
                    {filteredActivities.map((activity) => (
                      <li key={activity.id} className="flex gap-4">
                        <span className={`${marker} mt-3 text-muted-foreground`} aria-hidden="true">
                          {getCategoryIcon(activity.category)}
                        </span>
                        <div className="min-w-0 flex-1 rounded-card border border-border bg-card px-4 py-3.5 sm:px-5">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                            <p className="text-base font-medium text-foreground">
                              {activity.description}
                            </p>
                            <time
                              dateTime={activity.created_at}
                              className="shrink-0 font-figure text-sm text-muted-foreground"
                            >
                              {formatDate(activity.created_at)}
                            </time>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center rounded-pill bg-secondary px-2.5 py-0.5 text-sm text-foreground">
                              {formatCategory(activity.category)}
                            </span>
                            <span className="break-words text-sm text-muted-foreground">
                              Action: {activity.action}
                            </span>
                          </div>
                          {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                            <details className="mt-1">
                              <summary className="inline-flex min-h-11 cursor-pointer select-none items-center rounded-control text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-signal hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                                View details
                              </summary>
                              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-control bg-secondary p-3 font-figure text-sm text-muted-foreground">
                                {JSON.stringify(activity.metadata, null, 2)}
                              </pre>
                            </details>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>

                  <p className="mt-6 text-sm text-muted-foreground tabular-nums">
                    Showing {filteredActivities.length} of {activities.length} activities
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default History;
