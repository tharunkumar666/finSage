import { useEffect, useMemo } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import AIResponseContent from '@/components/AIResponseContent';

interface MarketDigest {
  summary: string;
  generated_at: string | null;
  cachedAt: number;
}

const digestCacheKey = 'finsage:market-digest:v1';
const digestCacheLifetime = 24 * 60 * 60 * 1000;

function readCachedDigest(): MarketDigest | undefined {
  try {
    const cached = JSON.parse(localStorage.getItem(digestCacheKey) ?? 'null') as MarketDigest | null;
    if (cached && cached.summary && cached.cachedAt <= Date.now() && Date.now() - cached.cachedAt < digestCacheLifetime) return cached;
    localStorage.removeItem(digestCacheKey);
  } catch {
    // The network-backed query remains available when browser storage is blocked.
  }
  return undefined;
}

const MarketNewsPanel = () => {
  const queryClient = useQueryClient();
  const cachedDigest = useMemo(readCachedDigest, []);
  const newsQuery = useQuery({
    queryKey: ['market-news'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('market_news')
        .select('id, source, symbol, title, publisher, article_url, published_at')
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
    staleTime: 4 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
  const digestQuery = useQuery({
    queryKey: ['market-news-digest'],
    queryFn: async (): Promise<MarketDigest | null> => {
      const { data, error } = await supabase
        .from('market_news_digest')
        .select('summary, generated_at')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return data?.summary ? { ...data, cachedAt: Date.now() } : null;
    },
    initialData: cachedDigest,
    initialDataUpdatedAt: cachedDigest?.cachedAt,
    staleTime: digestCacheLifetime,
    refetchInterval: digestCacheLifetime,
    refetchOnWindowFocus: false,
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
  }, [digestQuery.data]);

  useEffect(() => {
    const digest = digestQuery.data;
    if (!digest?.summary || digest.cachedAt <= 0) return;

    const expireAt = digest.cachedAt + digestCacheLifetime;
    const expire = () => {
      queryClient.setQueryData<MarketDigest | null>(['market-news-digest'], (current) =>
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
  }, [digestQuery.data, queryClient]);

  const refresh = async () => {
    await Promise.all([newsQuery.refetch(), digestQuery.refetch()]);
  };
  const isRefreshing = newsQuery.isFetching || digestQuery.isFetching;
  const digest = digestQuery.data;
  const updatedLabel = digest?.generated_at
    ? new Date(digest.generated_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : null;
  const sourceLabel = (source: string) => (source === 'google_news' ? 'Google News' : 'Yahoo Finance');
  const lineBone = 'h-4 rounded-md motion-reduce:animate-none';

  return (
    <section aria-labelledby="market-briefing-heading" className="h-fit min-w-0 rounded-xl bg-secondary p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="market-briefing-heading" className="text-lg font-semibold text-foreground">Market briefing</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">From Google News and Yahoo Finance, refreshed every 30 minutes</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative -mr-2 -mt-1 h-10 w-10 shrink-0 rounded-lg text-muted-foreground before:absolute before:-inset-0.5 before:content-[''] hover:bg-muted hover:text-foreground active:translate-y-px focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55]"
          onClick={() => void refresh()}
          disabled={isRefreshing}
          aria-label="Refresh market news and summary"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
        </Button>
      </div>

      <section aria-label="AI market summary" className="mt-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-sm font-semibold text-foreground">Market summary</h3>
          {updatedLabel && <span className="text-xs tabular-nums text-muted-foreground">Updated {updatedLabel}</span>}
        </div>
        {digest?.summary ? (
          <AIResponseContent content={digest.summary} />
        ) : digestQuery.isLoading ? (
          <div role="status" className="space-y-2.5">
            <span className="sr-only">Loading the latest summary…</span>
            <Skeleton className={`w-full ${lineBone}`} />
            <Skeleton className={`w-11/12 ${lineBone}`} />
            <Skeleton className={`w-3/4 ${lineBone}`} />
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">The latest AI summary is not available yet. Tap refresh to try again.</p>
        )}
        <p className="mt-3 text-xs leading-5 text-muted-foreground">Saved on this device for up to 24 hours. Refresh any time for the latest summary. News context only; not investment advice.</p>
      </section>

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        {digestQuery.isError && digest?.summary && <p role="status" className="text-xs text-muted-foreground">Showing your saved summary while the latest version is unavailable.</p>}
        {digestQuery.isError && !digest?.summary && <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">The market summary could not be loaded. Use refresh to try again.</p>}
        {newsQuery.isLoading && (
          <div role="status" className="space-y-4">
            <span className="sr-only">Loading headlines…</span>
            {[0, 1, 2].map((index) => (
              <div key={index} className="space-y-2">
                <Skeleton className={`w-full ${lineBone}`} />
                <Skeleton className={`h-3 w-1/3 rounded-md motion-reduce:animate-none`} />
              </div>
            ))}
          </div>
        )}
        {newsQuery.isError && <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">Market headlines are temporarily unavailable. Use refresh to try again.</p>}
        {!newsQuery.isLoading && !newsQuery.isError && newsQuery.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">No headlines are available yet. Check back after the next feed refresh.</p>
        )}

        {newsQuery.data && newsQuery.data.length > 0 && (
          <ul className="divide-y divide-border">
            {newsQuery.data.map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <a href={item.article_url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2 rounded-sm py-1.5 text-sm font-medium leading-5 text-foreground underline-offset-4 transition-colors duration-[var(--dur-micro)] hover:text-primary hover:underline active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 break-words">{item.title}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </a>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[sourceLabel(item.source), item.symbol, item.publisher].filter(Boolean).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default MarketNewsPanel;
