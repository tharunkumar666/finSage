import { DeltaPill } from '@/components/ui/delta-pill';
import { dayLabel, useNseSnapshots } from '@/hooks/useNseSnapshots';

const number = (value: number, digits = 2) => value.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Hidden until the first figures arrive. After that the last saved day stays, with its date, whenever NSE is unavailable. */
const MarketView = () => {
  const { market } = useNseSnapshots();
  if (!market) return null;
  const { indices, stocks, vix, sectors, pe } = market;
  const widest = Math.max(...(sectors ?? []).map((sector) => Math.abs(sector.change)), 0.01);

  return (
    <section aria-labelledby="market-view-heading" className="min-w-0 rounded-card border border-border bg-card p-4 sm:p-6">
      <h2 id="market-view-heading" className="font-display text-xl text-foreground">Market view</h2>
      <p className="mt-1 text-sm text-muted-foreground">At the close on {dayLabel(market.date)}. Source: NSE India.</p>

      <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
        {indices.map((index) => (
          <div key={index.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-4 sm:block sm:border-b-0 sm:pb-0">
            <dt className="text-sm text-muted-foreground">{index.name}</dt>
            <dd className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:mt-1 sm:justify-start">
              <span className="font-figure text-lg text-foreground">{number(index.close)}</span>
              <DeltaPill value={index.change} format="percent" />
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-6 sm:border-t sm:border-border sm:pt-5 lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:gap-8">
        <dl className="space-y-4 text-sm">
          {stocks && (
            <div>
              <dt className="text-foreground">Stocks up and down</dt>
              <dd className="mt-1 text-muted-foreground"><span className="font-figure text-foreground">{number(stocks.up, 0)}</span> rose and <span className="font-figure text-foreground">{number(stocks.down, 0)}</span> fell.</dd>
            </div>
          )}
          {vix && (
            <div>
              <dt className="text-foreground">Expected ups and downs (India VIX)</dt>
              <dd className="mt-1 text-muted-foreground">
                <span className="font-figure text-foreground">{number(vix.level)}</span>
                {vix.change !== undefined && <>, {vix.change < 0 ? 'down' : 'up'} <span className="font-figure text-foreground">{number(Math.abs(vix.change))}%</span> on the day</>}. A higher number means traders expect bigger swings.
              </dd>
            </div>
          )}
          {pe && (
            <div>
              <dt className="text-foreground">Nifty 50 price to earnings</dt>
              <dd className="mt-1 text-muted-foreground"><span className="font-figure text-foreground">{number(pe.now)}</span>. Over the past year it ranged from <span className="font-figure text-foreground">{number(pe.low)}</span> to <span className="font-figure text-foreground">{number(pe.high)}</span>.</dd>
            </div>
          )}
        </dl>

        {sectors && sectors.length > 0 && (
          <div className="border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h3 className="text-base text-foreground">Sectors that day</h3>
            <ul className="mt-3 space-y-2">
              {sectors.map((sector) => (
                <li key={sector.name} className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span className="text-muted-foreground">{sector.name}</span>
                  <span className="h-2 overflow-hidden rounded-pill bg-muted" aria-hidden="true">
                    <span className={`block h-full rounded-pill ${sector.change < 0 ? 'bg-loss' : 'bg-gain'}`} style={{ width: `${(Math.abs(sector.change) / widest) * 100}%` }} />
                  </span>
                  <DeltaPill value={sector.change} format="percent" className="justify-self-end" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="mt-5 text-sm text-muted-foreground">For learning only, not financial advice.</p>
    </section>
  );
};

export default MarketView;
