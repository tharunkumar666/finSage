import { useQuery } from '@tanstack/react-query';
import { usePreferences } from '@/hooks/usePreferences';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, BookOpenCheck, RefreshCw, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion, useReducedMotion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { AIDisclosure } from '@/components/ui/ai-disclosure';
import { useAuth } from '@/contexts/AuthContext';
import AIResponseContent from '@/components/AIResponseContent';
import { getAIAdvice } from '@/services/ai';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentRecommendationsProps {
  investments: InvestmentWithMetrics[];
}

interface CachedAdvice {
  advice: string;
  savedAt: number;
  key: string;
}

interface StoredAdvice {
  advice: string;
  savedAt: number;
}

const cacheLifetime = 24 * 60 * 60 * 1000;

function makeCacheKey(userId: string, investments: InvestmentWithMetrics[], riskProfile: string) {
  const portfolio = JSON.stringify({ riskProfile, investments: investments.map(({ id, name, symbol, shares }) => [id, name, symbol, shares]) });
  let hash = 2166136261;
  for (let index = 0; index < portfolio.length; index += 1) hash = Math.imul(hash ^ portfolio.charCodeAt(index), 16777619);
  return `finsage:portfolio-learning:${userId}:${(hash >>> 0).toString(36)}`;
}

function readCachedAdvice(key: string): StoredAdvice | null {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? 'null') as StoredAdvice | null;
    if (cached && typeof cached.advice === 'string' && cached.savedAt <= Date.now() && Date.now() - cached.savedAt < cacheLifetime) return cached;
    localStorage.removeItem(key);
  } catch {
    // Browser storage can be disabled; generation still works for this view.
  }
  return null;
}

const InvestmentRecommendations = ({ investments }: InvestmentRecommendationsProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { shareRiskProfile } = usePreferences();
  // Sent only when allowed in Settings, and only the person's own result.
  const { data: savedRiskProfile } = useQuery({
    queryKey: ['risk-profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('risk_profile').eq('user_id', user!.id).maybeSingle();
      if (error) throw new Error(error.message);
      return data?.risk_profile ?? null;
    },
    enabled: Boolean(user) && shareRiskProfile,
  });
  const riskProfile = shareRiskProfile && savedRiskProfile && savedRiskProfile !== 'Not Assessed' ? savedRiskProfile : undefined;
  const reduceMotion = useReducedMotion();
  const cacheKey = user ? makeCacheKey(user.id, investments, riskProfile ?? 'not shared') : null;
  const [cachedAdvice, setCachedAdvice] = useState<CachedAdvice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Notes restored from the 24-hour cache appear at once; only freshly generated notes fade in.
  const [sawLoading, setSawLoading] = useState(false);
  useEffect(() => {
    if (isLoading) setSawLoading(true);
  }, [isLoading]);
  const requestInFlight = useRef(false);
  const currentCacheKey = useRef(cacheKey);
  currentCacheKey.current = cacheKey;
  const activeAdvice = cachedAdvice?.key === cacheKey ? cachedAdvice : null;
  const recommendations = activeAdvice?.advice ?? null;

  useEffect(() => {
    const stored = cacheKey ? readCachedAdvice(cacheKey) : null;
    setCachedAdvice(stored && cacheKey ? { ...stored, key: cacheKey } : null);
  }, [cacheKey]);

  useEffect(() => {
    if (!activeAdvice) return;
    const remaining = Math.max(0, cacheLifetime - (Date.now() - activeAdvice.savedAt));
    const timeout = window.setTimeout(() => {
      setCachedAdvice((current) => current?.key === activeAdvice.key ? null : current);
      try {
        const stored = JSON.parse(localStorage.getItem(activeAdvice.key) ?? 'null') as StoredAdvice | null;
        if (stored?.savedAt === activeAdvice.savedAt) localStorage.removeItem(activeAdvice.key);
      } catch {
        // Expire the visible notes even when storage cannot be cleared.
      }
    }, remaining);
    return () => window.clearTimeout(timeout);
  }, [activeAdvice]);

  const fetchRecommendations = async () => {
    if (requestInFlight.current) return;
    const requestKey = cacheKey;
    requestInFlight.current = true;
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const totalValue = investments.reduce((sum, investment) => sum + investment.totalValue, 0);
      const data = await getAIAdvice({
        query: 'Write a brief educational portfolio review using two Markdown headings and at most four bullets. Supplied holding values are allocation percentages, not currency. Discuss concentration, diversification, time horizon, and risk in plain language. Do not recommend securities or funds, predict returns, or tell the user to buy or sell. State that this is not personal financial advice.',
        context: {
          investments: investments.map((investment, index) => ({
            name: `Holding ${index + 1} allocation`,
            symbol: 'allocation-percent',
            value: totalValue > 0 ? Math.round((investment.totalValue / totalValue) * 100) : 0,
          })),
          riskProfile,
        },
      });
      const advice = data?.advice?.trim();
      if (!advice) throw new Error('The AI service returned an empty summary. Please try again.');
      if (currentCacheKey.current !== requestKey) return;
      const saved = { advice, savedAt: Date.now() };
      setCachedAdvice({ ...saved, key: requestKey ?? '' });
      if (requestKey) {
        try {
          localStorage.setItem(requestKey, JSON.stringify(saved));
        } catch {
          // Keep the summary visible for this session if browser storage is unavailable.
        }
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      const message = error instanceof Error ? error.message : 'Please try again later.';
      setErrorMessage(message);
      toast({ title: 'AI notes unavailable', description: message, variant: 'destructive' });
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
    }
  };

  return (
    <section aria-labelledby="learning-notes-title">
      <h2 id="learning-notes-title" className="text-xl text-foreground">AI-generated learning notes</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Explore general questions about diversification and risk using your holdings as context.
      </p>
      <div className="mt-4">
        {errorMessage && !isLoading && (
          <div role="alert" className="mb-5 flex flex-col gap-4 rounded-card border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 items-start gap-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
              <div>
                <p className="font-medium"><span className="text-error">Error:</span> Learning notes could not load</p>
                <p className="mt-1 break-words text-muted-foreground">{errorMessage}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={fetchRecommendations} disabled={isLoading} className="w-full shrink-0 sm:w-auto">
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
            </Button>
          </div>
        )}
        {!recommendations && !isLoading && (
          <div className="dose-plastic dose-plastic--investments rounded-card px-6 py-10 text-center">
            <h3 className="mx-auto text-lg text-foreground">No learning notes yet</h3>
            <p className="mx-auto mb-5 mt-2 max-w-md text-sm text-muted-foreground">Generate an educational summary. It may be incomplete or inaccurate and is not investment advice.</p>
            <Button onClick={fetchRecommendations} disabled={isLoading}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Generate learning notes
            </Button>
          </div>
        )}
        {isLoading && (
          <div role="status" aria-live="polite" className="space-y-3 rounded-card border border-border bg-card px-4 py-6 sm:px-6">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
              Preparing an educational summary of your portfolio context…
            </p>
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-full max-w-md" />
          </div>
        )}
        {recommendations && !isLoading && (
          <motion.div
            initial={sawLoading ? { opacity: 0, y: reduceMotion ? 0 : 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0.15 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            <section aria-label="Portfolio learning notes" className="rounded-card border border-border bg-card">
              <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex min-w-0 items-start gap-3">
                  <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <h3 className="text-base text-foreground">Portfolio learning brief</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">Ideas to help you review your portfolio</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="w-fit rounded-pill border border-border bg-secondary px-3 py-1 text-sm text-muted-foreground">Educational</span>
                  <span className="w-fit rounded-pill border border-border bg-secondary px-3 py-1 text-sm text-muted-foreground">AI generated</span>
                </div>
              </div>
              <div className="space-y-3 px-4 py-5 sm:px-6 sm:py-6">
                <AIResponseContent content={recommendations} />
              </div>
              <div className="border-t border-border px-4 py-3 sm:px-6">
                <AIDisclosure />
              </div>
            </section>
            <div className="flex flex-col gap-3 border-t border-border pt-4 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="space-y-1">
                <p className="leading-6">Saved for 24 hours on this device. AI notes can be incomplete or inaccurate and are not investment advice.</p>
                {activeAdvice && <p className="leading-6">Last updated <span className="font-figure text-sm text-foreground">{new Date(activeAdvice.savedAt).toLocaleString()}</span></p>}
              </div>
              <Button variant="secondary" onClick={fetchRecommendations} disabled={isLoading} className="w-full shrink-0 sm:w-auto">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh notes
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default InvestmentRecommendations;
