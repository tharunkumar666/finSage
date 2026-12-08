import { ExternalLink, Newspaper } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

const MarketNewsPanel = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['market-news'],
    queryFn: async () => {
      const [newsResult, digestResult] = await Promise.all([
        supabase
          .from('market_news')
          .select('id, source, symbol, title, publisher, article_url, published_at')
          .order('published_at', { ascending: false, nullsFirst: false })
          .limit(5),
        supabase.from('market_news_digest').select('summary').eq('id', 1).maybeSingle(),
      ]);

      if (newsResult.error) throw newsResult.error;
      if (digestResult.error) throw digestResult.error;
      return { items: newsResult.data, digest: digestResult.data?.summary ?? null };
    },
    staleTime: 4 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  return (
    <Card className="h-full overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Newspaper className="h-5 w-5 text-primary" aria-hidden="true" />
          Market briefing
        </CardTitle>
        <CardDescription>India and US market headlines from Google News and Yahoo Finance. The feed updates every 30 minutes.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        {data?.digest && (
          <div className="rounded-xl border border-primary/15 bg-primary/[0.045] p-4 sm:p-5">
            <h3 className="mb-2 text-sm font-semibold text-foreground">Market summary</h3>
            <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{data.digest}</p>
            <p className="mt-3 border-t border-border/70 pt-3 text-xs leading-5 text-muted-foreground">Summarized from recent headlines for context only. This is not investment advice.</p>
          </div>
        )}

        {isLoading && <p role="status" className="text-sm text-muted-foreground">Loading market headlines…</p>}
        {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">Market headlines are temporarily unavailable. They’ll be checked again shortly.</p>}
        {!isLoading && !error && data?.items.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No headlines are available yet. Check back after the next feed refresh.</p>
        )}

        {data?.items && data.items.length > 0 && (
          <ul className="divide-y divide-border/70">
            {data.items.map((item) => (
              <li key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                <a
                  href={item.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-start gap-2 rounded-sm font-medium leading-5 text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{item.title}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </a>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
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
