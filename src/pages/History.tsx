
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
  const rowGrid = 'md:grid-cols-[minmax(0,1fr)_11rem_9rem]';
  const view = loading ? 'loading' : filteredActivities.length === 0 ? 'empty' : 'list';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="max-w-5xl">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
            Activity history
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Track all your account activities and changes
          </p>

          {/* Filters */}
          <div className="mt-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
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
                  className="h-10 rounded-lg pl-9 text-base sm:text-sm"
                />
              </div>
            </div>
            <div className="sm:w-56">
              <span id="history-category-label" className="mb-1.5 block text-sm font-medium text-foreground">
                Category
              </span>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger aria-labelledby="history-category-label" className="h-10 rounded-lg">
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
            <Button
              onClick={loadActivityHistory}
              disabled={refreshing}
              variant="outline"
              className="h-10 rounded-lg hover:bg-secondary hover:text-foreground active:translate-y-px"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {/* Activity list */}
          <div className={`hidden gap-x-6 border-b border-border py-2.5 text-sm text-muted-foreground md:grid ${rowGrid}`} aria-hidden="true">
            <span>Activity</span>
            <span>Category</span>
            <span className="text-right">When</span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {view === 'loading' && (
              <motion.div
                key="loading"
                aria-busy="true"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                <span className="sr-only">Loading your activity history…</span>
                <ul className="divide-y divide-border" aria-hidden="true">
                  {[...Array(5)].map((_, i) => (
                    <li key={i} className={`grid gap-x-6 gap-y-2 py-4 md:items-start ${rowGrid}`}>
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-2/3 rounded motion-reduce:animate-none" />
                        <Skeleton className="h-3 w-1/3 rounded motion-reduce:animate-none" />
                      </div>
                      <Skeleton className="h-5 w-24 rounded-full motion-reduce:animate-none" />
                      <Skeleton className="h-4 w-20 rounded motion-reduce:animate-none md:ml-auto" />
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {view === 'empty' && (
              <motion.div
                key="empty"
                initial={enter}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="mt-6 rounded-xl bg-secondary px-6 py-10"
              >
                <HistoryIcon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold text-foreground">
                  No activities found
                </h2>
                <p className="mt-1 max-w-prose text-base text-muted-foreground">
                  {searchTerm || categoryFilter !== 'all'
                    ? 'Try adjusting your filters to see more activities.'
                    : 'Your account activities will appear here as you use FinSage.'}
                </p>
              </motion.div>
            )}

            {view === 'list' && (
              <motion.div
                key="list"
                initial={enter}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                <ol className="divide-y divide-border border-b border-border" aria-label="Activities, newest first">
                  {filteredActivities.map((activity) => (
                    <li key={activity.id} className={`grid gap-x-6 gap-y-2 py-4 md:items-start ${rowGrid}`}>
                      <div className="min-w-0">
                        <p className="text-base font-medium text-foreground">
                          {activity.description}
                        </p>
                        <p className="mt-0.5 break-words text-sm text-muted-foreground">
                          Action: {activity.action}
                        </p>
                        {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                          <details className="mt-2">
                            <summary className="relative inline-flex cursor-pointer select-none rounded text-sm font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                              View details
                            </summary>
                            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
                              {JSON.stringify(activity.metadata, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-4 md:contents">
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                          <span className="text-muted-foreground" aria-hidden="true">{getCategoryIcon(activity.category)}</span>
                          {formatCategory(activity.category)}
                        </span>
                        <time
                          dateTime={activity.created_at}
                          className="text-sm text-muted-foreground tabular-nums md:pt-0.5 md:text-right"
                        >
                          {formatDate(activity.created_at)}
                        </time>
                      </div>
                    </li>
                  ))}
                </ol>

                <p className="mt-4 text-sm text-muted-foreground tabular-nums">
                  Showing {filteredActivities.length} of {activities.length} activities
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default History;
