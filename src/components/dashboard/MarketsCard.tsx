import MarketNewsPanel from '@/components/dashboard/MarketNewsPanel';
import MarketView from '@/components/dashboard/MarketView';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNseSnapshots } from '@/hooks/useNseSnapshots';

/** Everything about the market in one card, below the person's own money. */
const MarketsCard = () => {
  const { market } = useNseSnapshots();
  return (
    <section aria-labelledby="markets-heading" className="min-w-0 rounded-card border border-border bg-card p-4 sm:p-6">
      <Tabs key={market ? 'both' : 'news'} defaultValue={market ? 'close' : 'news'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="markets-heading" className="font-display text-xl text-foreground">Markets</h2>
          {market && (
            <TabsList className="max-sm:w-full">
              <TabsTrigger value="close" className="max-sm:flex-1">Last close</TabsTrigger>
              <TabsTrigger value="news" className="max-sm:flex-1">Briefing and news</TabsTrigger>
            </TabsList>
          )}
        </div>
        {market && <TabsContent value="close" className="mt-4"><MarketView market={market} /></TabsContent>}
        <TabsContent value="news" className="mt-4"><MarketNewsPanel /></TabsContent>
      </Tabs>
    </section>
  );
};

export default MarketsCard;
