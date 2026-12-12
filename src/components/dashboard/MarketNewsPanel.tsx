import { useEffect, useMemo } from 'react';
import { ExternalLink, Newspaper, RefreshCw } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

  return (
    <Card className="h-full overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/70 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <Newspaper className="h-4 w-4 text-primary" aria-hidden="true" /> Market briefing
          </CardTitle>
          <CardDescription className="mt-1 text-xs leading-5">Google News and Yahoo Finance · refreshed every 30 minutes</CardDescription>
        </div>
        <Button type="button" variant="ghost" size="icon" className="-mr-2 -mt-1 h-10 w-10 shrink-0" onClick={() => void refresh()} disabled={isRefreshing} aria-label="Refresh market news and summary">
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 px-4 py-4 sm:px-5">
        <section aria-label="AI market summary" className="rounded-lg border border-primary/15 bg-primary/[0.045] p-3.5 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Market summary</h3>
            {updatedLabel && <span className="text-xs text-muted-foreground">Updated {updatedLabel}</span>}
          </div>
          {digest?.summary ? (
            <AIResponseContent content={digest.summary} />
          ) : digestQuery.isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">Loading the latest summary…</p>
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">The latest AI summary is not available yet. Tap refresh to try again.</p>
          )}
          <p className="mt-3 border-t border-border/70 pt-2.5 text-xs leading-5 text-muted-foreground">Saved on this device for up to 24 hours. Refresh any time for the latest summary. News context only; not investment advice.</p>
        </section>

        {digestQuery.isError && digest?.summary && <p role="status" className="text-xs text-muted-foreground">Showing your saved summary while the latest version is unavailable.</p>}
        {digestQuery.isError && !digest?.summary && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">The market summary could not be loaded. Use refresh to try again.</p>}
        {newsQuery.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading headlines…</p>}
        {newsQuery.isError && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">Market headlines are temporarily unavailable. Use refresh to try again.</p>}
        {!newsQuery.isLoading && !newsQuery.isError && newsQuery.data?.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-3.5 text-sm text-muted-foreground">No headlines are available yet. Check back after the next feed refresh.</p>
        )}

        {newsQuery.data && newsQuery.data.length > 0 && (
          <ul className="divide-y divide-border/70">
            {newsQuery.data.map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <a href={item.article_url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2 rounded-sm text-sm font-medium leading-5 text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 break-words">{item.title}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </a>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-medium text-primary">{item.source === 'google_news' ? 'Google News' : 'Yahoo Finance'}</span>
                  {item.symbol && <span>{item.symbol}</span>}
                  {item.publisher && <span>{item.publisher}</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default MarketNewsPanel;

