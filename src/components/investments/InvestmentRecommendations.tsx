import { useState } from 'react';
import { BookOpenCheck, CircleHelp, RefreshCw, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAIAdvice } from '@/services/ai';
import type { InvestmentWithMetrics } from '@/types';

interface InvestmentRecommendationsProps {
  investments: InvestmentWithMetrics[];
  riskProfile?: string;
}

const InvestmentRecommendations = ({ investments, riskProfile = 'Moderate' }: InvestmentRecommendationsProps) => {
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const noteLines = recommendations?.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) ?? [];

  const renderNoteLine = (line: string, index: number) => {
    const heading = line.match(/^#{1,3}\s+(.+)$/) ?? line.match(/^([A-Z][A-Z\s:&-]{2,48})$/);
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);

    if (heading) {
      return <h3 key={index} className="border-b border-border pb-2 pt-3 text-base font-semibold tracking-tight text-foreground first:pt-0 sm:text-lg">{heading[1]}</h3>;
    }

    if (bullet) {
      return (
        <div key={index} className="flex gap-3 rounded-lg border border-border/70 bg-background/70 p-3 sm:p-4">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleHelp className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="min-w-0 text-sm leading-6 text-foreground/90 sm:text-[15px]">{bullet[1]}</p>
        </div>
      );
    }

    return <p key={index} className="text-sm leading-7 text-muted-foreground sm:text-[15px]">{line.replace(/^\*\*(.+)\*\*$/, '$1')}</p>;
  };

  const fetchRecommendations = async () => {
    setIsLoading(true);
    try {
      const data = await getAIAdvice({
            query: 'Explain general factors a learner could compare when reviewing this portfolio, such as concentration, diversification, time horizon, and risk. Do not recommend specific securities or funds, predict returns, or tell the user to buy or sell. Clearly state uncertainty and that the response is educational, not financial advice.',
            context: {
              investments: investments.map(inv => ({ name: inv.name, symbol: inv.symbol, value: inv.totalValue })),
              riskProfile,
            },
          });
      setRecommendations(data.advice);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast({ title: 'AI notes unavailable', description: error instanceof Error ? error.message : 'Please try again later.', variant: 'destructive' });
    } finally {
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
        {!recommendations && !isLoading && (
          <div className="text-center py-12">
            <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Generate an educational summary. It may be incomplete or inaccurate and is not investment advice.</p>
            <Button onClick={fetchRecommendations} className="bg-primary hover:bg-primary/90">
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
                {noteLines.map(renderNoteLine)}
              </div>
            </section>
            <div className="flex flex-col gap-3 border-l-2 border-amber-400/70 pl-3 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <p className="leading-6">AI notes can be incomplete or inaccurate. Use them for learning, not as investment advice.</p>
              <Button variant="outline" onClick={fetchRecommendations} className="w-full shrink-0 sm:w-auto">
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

