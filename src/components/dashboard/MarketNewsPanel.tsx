import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { AIDisclosure } from '@/components/ui/ai-disclosure';
import { FieldError } from '@/components/ui/field-error';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { supabase } from '@/integrations/supabase/client';
import AIResponseContent from '@/components/AIResponseContent';
import { describeSymbol } from '@/lib/symbols';
import { DIGEST_KEEP_MS as digestCacheLifetime, digestQueryTiming, usableDigest, type MarketDigest } from '@/lib/marketDigest';

interface Headline { id: string; source: string; symbol: string | null; title: string; publisher: string | null; article_url: string }

type NewsView = 'india' | 'world';
/** The news job writes the world briefing to row 1 and the India one to row 2. */
const VIEWS: Record<NewsView, { row: number; cacheKey: string; summaryTitle: string }> = {
  india: { row: 2, cacheKey: 'finsage:market-digest:india:v1', summaryTitle: 'Indian market summary' },
  world: { row: 1, cacheKey: 'finsage:market-digest:v1', summaryTitle: 'World market summary' },
};
const viewKey = 'finsage:news-view';

function readView(): NewsView {
  try {
    return localStorage.getItem(viewKey) === 'world' ? 'world' : 'india';
  } catch {
    return 'india';
  }
}

// The model often opens with "Here is a concise summary of…:", which only repeats the heading above it.
const withoutLeadIn = (summary: string) => summary.replace(/^\s*here(?: is|’s|'s| are)\b[^\n]*:\s*\n+/i, '');

function readCachedDigest(digestCacheKey: string): MarketDigest | undefined {
  try {
    const cached = usableDigest(JSON.parse(localStorage.getItem(digestCacheKey) ?? 'null') as MarketDigest | null);
    if (cached) return cached;
    localStorage.removeItem(digestCacheKey);
  } catch {
    // The network-backed query remains available when browser storage is blocked.
  }
  return undefined;
}

const MarketNewsPanel = () => {
  const queryClient = useQueryClient();
  // India first; the choice is remembered on this device.
  const [view, setView] = useState<NewsView>(readView);
  const { row, cacheKey: digestCacheKey, summaryTitle } = VIEWS[view];
  const chooseView = (next: string) => {
    if (next !== 'india' && next !== 'world') return;
    setView(next);
    try {
      localStorage.setItem(viewKey, next);
    } catch {
      // The choice still holds for this visit.
    }
  };
  const cachedDigest = useMemo(() => readCachedDigest(digestCacheKey), [digestCacheKey]);
  const newsQuery = useQuery({
    queryKey: ['market-news', view],
    // The news job picks the same five for everyone, so a visit downloads only what it shows.
    queryFn: async () => {
      const { data, error } = await supabase.from('market_news_digest').select('headlines').eq('id', row).maybeSingle();
      if (error) throw error;
      return (data?.headlines ?? []) as unknown as Headline[];
    },
    staleTime: 4 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
  const digestQuery = useQuery({
    queryKey: ['market-news-digest', view],
    queryFn: async (): Promise<MarketDigest | null> => {
      const { data, error } = await supabase
        .from('market_news_digest')
        .select('summary, generated_at')
        .eq('id', row)
        .maybeSingle();
      if (error) throw error;
      return data?.summary ? { ...data, cachedAt: Date.now() } : null;
    },
    initialData: cachedDigest,
    initialDataUpdatedAt: cachedDigest?.cachedAt,
    ...digestQueryTiming,
  });

  useEffect(() => {
    const digest = digestQuery.data;
    try {
      if (!digest?.summary) {
        const stored = JSON.parse(localStorage.getItem(digestCacheKey) ?? 'null') as MarketDigest | null;
        if (!stored?.cachedAt || stored.cachedAt + digestCacheLifetime <= Date.now()) localStorage.removeItem(digestCacheKey);
        return;
      }
      if (digest.cachedAt <= 0) return;
      localStorage.setItem(digestCacheKey, JSON.stringify(digest));
    } catch {
      // Keep the React Query cache usable for this session if storage is unavailable.
    }
  }, [digestQuery.data, digestCacheKey]);

  useEffect(() => {
    const digest = digestQuery.data;
    if (!digest?.summary || digest.cachedAt <= 0) return;

    const expireAt = digest.cachedAt + digestCacheLifetime;
    const expire = () => {
      queryClient.setQueryData<MarketDigest | null>(['market-news-digest', view], (current) =>
        current?.cachedAt === digest.cachedAt ? null : current,
      );
      try {
        const stored = JSON.parse(localStorage.getItem(digestCacheKey) ?? 'null') as MarketDigest | null;
        if (stored?.cachedAt === digest.cachedAt) localStorage.removeItem(digestCacheKey);
      } catch {
        // The in-memory cache has already expired even if storage is unavailable.
      }
    };
    const remaining = expireAt - Date.now();
    if (remaining <= 0) {
      expire();
      return;
    }
    const timeout = window.setTimeout(expire, remaining);
    return () => window.clearTimeout(timeout);
  }, [digestQuery.data, queryClient, view, digestCacheKey]);

  const refresh = async () => {
    await Promise.all([newsQuery.refetch(), digestQuery.refetch()]);
  };
  const isRefreshing = newsQuery.isFetching || digestQuery.isFetching;
  const digest = digestQuery.data;
  const updatedLabel = digest?.generated_at
    ? new Date(digest.generated_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : null;
  const sourceLabel = (source: string) => (source === 'google_news' ? 'Google News' : 'Yahoo Finance');
  const bar = 'rounded-md bg-muted';
  const fadeIn = 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-short';
  const hasError = newsQuery.isError || (digestQuery.isError && !digest?.summary);

  return (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={chooseView} aria-label="Which news to show" glide="news-view">
            <ToggleGroupItem value="india">India</ToggleGroupItem>
            <ToggleGroupItem value="world">World</ToggleGroupItem>
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">From Google News and Yahoo Finance, refreshed every 15 minutes</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-2 -mt-3 shrink-0 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed"
          onClick={() => void refresh()}
          disabled={isRefreshing}
          aria-label="Refresh market news and summary"
        >
          <RefreshCw className={isRefreshing ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-3 grid gap-5 lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:gap-8">
      <section aria-label="AI market summary">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-base text-foreground">{summaryTitle}</h3>
          {updatedLabel && <span className="text-sm text-muted-foreground">Updated <span className="font-figure">{updatedLabel}</span></span>}
        </div>
        {digest?.summary ? (
          <div className={fadeIn}>
            <div className="rounded-control bg-secondary p-4">
              <AIResponseContent content={withoutLeadIn(digest.summary)} />
            </div>
            <AIDisclosure className="mt-2" />
          </div>
        ) : digestQuery.isLoading ? (
          <div role="status" className="space-y-2.5 rounded-control bg-secondary p-4">
            <span className="sr-only">Loading the latest summary…</span>
            <div className={`h-4 w-full ${bar}`} />
            <div className={`h-4 w-11/12 ${bar}`} />
            <div className={`h-4 w-3/4 ${bar}`} />
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">The latest AI summary is not available yet. Tap refresh to try again.</p>
        )}
        <p className="mt-3 text-sm leading-5 text-muted-foreground">New summaries appear here by themselves. A copy stays on this device for up to 24 hours in case you go offline. News context only; not investment advice.</p>
      </section>

      <div className="space-y-3 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
        <h3 className="text-base text-foreground">Headlines</h3>
        {digestQuery.isError && digest?.summary && <p role="status" className="text-sm text-muted-foreground">Showing your saved summary while the latest version is unavailable.</p>}
        {digestQuery.isError && !digest?.summary && <FieldError role="alert">The market summary could not be loaded.</FieldError>}
        {newsQuery.isLoading && (
          <div role="status" className="space-y-4">
            <span className="sr-only">Loading headlines…</span>
            {[0, 1, 2].map((index) => (
              <div key={index} className="space-y-2">
                <div className={`h-4 w-full ${bar}`} />
                <div className={`h-3.5 w-1/3 ${bar}`} />
              </div>
            ))}
          </div>
        )}
        {newsQuery.isError && <FieldError role="alert">Market headlines are temporarily unavailable.</FieldError>}
        {hasError && (
          <Button type="button" size="sm" variant="secondary" onClick={() => void refresh()} loading={isRefreshing}>
            {!isRefreshing && <RefreshCw aria-hidden="true" />}
            Try again
          </Button>
        )}
        {!newsQuery.isLoading && !newsQuery.isError && newsQuery.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">No headlines are available yet. Check back after the next feed refresh.</p>
        )}

        {newsQuery.data && newsQuery.data.length > 0 && (
          <ul className={`divide-y divide-border ${fadeIn}`}>
            {newsQuery.data.map((item) => (
              <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                <a
                  href={item.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-start gap-2 rounded-control py-2 text-sm font-medium leading-5 text-foreground underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color,transform] duration-micro hover:decoration-signal hover:decoration-2 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 break-words">
                    {item.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </a>
                <p className="text-sm text-muted-foreground">
                  {[sourceLabel(item.source), item.symbol && describeSymbol(item.symbol).ticker, item.publisher].filter(Boolean).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      </div>
    </div>
  );
};

export default MarketNewsPanel;
