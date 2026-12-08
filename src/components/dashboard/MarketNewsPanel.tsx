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
          .limit(10),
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
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Newspaper className="h-5 w-5 text-primary" aria-hidden="true" />
          Market news
        </CardTitle>
        <CardDescription>Google News and Yahoo Finance headlines, refreshed every 30 minutes</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {data?.digest && (
          <div className="rounded-lg bg-muted/50 p-4">
            <h4 className="mb-2 font-medium text-foreground">AI market brief</h4>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{data.digest}</p>
            <p className="mt-3 text-xs text-muted-foreground">News context only; not financial advice.</p>
          </div>
        )}

        {isLoading && <p className="text-sm text-muted-foreground">Loading market news…</p>}
        {error && <p role="alert" className="text-sm text-destructive">Market news is temporarily unavailable.</p>}
        {!isLoading && !error && data?.items.length === 0 && (
          <p className="text-sm text-muted-foreground">No headlines have been ingested yet.</p>
        )}

        {data?.items && data.items.length > 0 && (
          <ul className="space-y-3 pl-5">
            {data.items.map((item) => (
              <li key={item.id} className="text-sm">
                <a
                  href={item.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.title}
                  <ExternalLink className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.source === 'google_news' ? 'Google News' : `Yahoo Finance${item.symbol ? ` · ${item.symbol}` : ''}`}
                  {item.publisher ? ` · ${item.publisher}` : ''}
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
