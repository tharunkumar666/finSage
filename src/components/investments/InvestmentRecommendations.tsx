import { useEffect, useRef, useState } from 'react';
import { AlertCircle, BookOpenCheck, RefreshCw, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import AIResponseContent from '@/components/AIResponseContent';
import { getAIAdvice } from '@/services/ai';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentRecommendationsProps {
  investments: InvestmentWithMetrics[];
  riskProfile?: string;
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

const InvestmentRecommendations = ({ investments, riskProfile = 'Moderate' }: InvestmentRecommendationsProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const cacheKey = user ? makeCacheKey(user.id, investments, riskProfile) : null;
  const [cachedAdvice, setCachedAdvice] = useState<CachedAdvice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Sparkles className="h-5 w-5 text-blue-600" />
          AI-generated learning notes
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Explore general questions about diversification and risk using your holdings as context.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {errorMessage && !isLoading && (
          <div role="alert" className="mb-5 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              <div>
                <p className="font-semibold">Learning notes could not load</p>
                <p className="mt-1 break-words text-muted-foreground">{errorMessage}</p>
              </div>
            </div>
            <Button variant="outline" onClick={fetchRecommendations} disabled={isLoading} className="w-full shrink-0 sm:w-auto">
              <RefreshCw className="mr-2 h-4 w-4" /> Try again
            </Button>
          </div>
        )}
        {!recommendations && !isLoading && (
          <div className="text-center py-12">
            <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Generate an educational summary. It may be incomplete or inaccurate and is not investment advice.</p>
            <Button onClick={fetchRecommendations} disabled={isLoading} className="bg-primary hover:bg-primary/90">
              <Sparkles className="h-4 w-4 mr-2" />
              Generate learning notes
            </Button>
          </div>
        )}
        {isLoading && (
          <div className="text-center py-12">
            <RefreshCw className="h-8 w-8 text-muted-foreground mx-auto mb-4 animate-spin" />
            <p className="text-muted-foreground">Preparing an educational summary of your portfolio context...</p>
          </div>
        )}
        {recommendations && !isLoading && (
          <div className="space-y-5">
            <section aria-label="Portfolio learning notes" className="overflow-hidden rounded-xl border border-border bg-gradient-to-br from-primary/[0.04] via-card to-card">
              <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Portfolio learning brief</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">Ideas to help you review your portfolio</p>
                  </div>
                </div>
                <span className="w-fit rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground">Educational · AI generated</span>
              </div>
              <div className="space-y-3 px-4 py-5 sm:px-6 sm:py-6">
                <AIResponseContent content={recommendations} />
              </div>
            </section>
            <div className="flex flex-col gap-3 border-l-2 border-amber-400/70 pl-3 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <p className="leading-6">Saved for 24 hours on this device{activeAdvice ? ` · Last updated ${new Date(activeAdvice.savedAt).toLocaleString()}` : ''}. AI notes can be incomplete or inaccurate and are not investment advice.</p>
              <Button variant="outline" onClick={fetchRecommendations} disabled={isLoading} className="w-full shrink-0 sm:w-auto">
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh notes
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default InvestmentRecommendations;
