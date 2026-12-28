import { DeltaPill } from '@/components/ui/delta-pill';
import { dayLabel, type MarketSnapshot } from '@/hooks/useNseSnapshots';

const number = (value: number, digits = 2) => value.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Hidden until the first figures arrive. After that the last saved day stays, with its date, whenever NSE is unavailable. */
const MarketView = ({ market }: { market: MarketSnapshot }) => {
  const { indices, stocks, vix, sectors, pe } = market;
  // Best to worst, drawn either side of zero so a fall never looks like a rise.
  const ranked = [...(sectors ?? [])].sort((a, b) => b.change - a.change);
  const widest = Math.max(...ranked.map((sector) => Math.abs(sector.change)), 0.01);

  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">At the close on {dayLabel(market.date)}. Source: NSE India.</p>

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

        {ranked.length > 0 && (
          <div className="border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h3 className="text-base text-foreground">Sectors that day</h3>
            <ul className="mt-3 space-y-2">
              {ranked.map((sector) => (
                <li key={sector.name} className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span className="text-muted-foreground">{sector.name}</span>
                  <span className="relative h-2.5 before:absolute before:-inset-y-0.5 before:left-1/2 before:w-px before:bg-[var(--color-field-edge)]" aria-hidden="true">
                    <span className={`dose-fill absolute inset-y-0 ${sector.change < 0 ? 'right-1/2 !origin-right rounded-l-pill bg-loss' : 'left-1/2 rounded-r-pill bg-gain'}`} style={{ width: `${(Math.abs(sector.change) / widest) * 50}%` }} />
                  </span>
                  <DeltaPill value={sector.change} format="percent" className="justify-self-end" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="mt-5 text-sm text-muted-foreground">For learning only, not financial advice.</p>
    </div>
  );
};

export default MarketView;
