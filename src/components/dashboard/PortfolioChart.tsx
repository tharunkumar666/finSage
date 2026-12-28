import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import PartIcon from '@/components/dashboard/PartIcon';
import { buildPortfolioReport } from '@/lib/reportStats';
import { holdingLabel } from '@/lib/symbols';
import type { Investment } from '@/types';

const SHOWN = 5;
const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const formatUpdated = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const textLink =
  'inline-flex min-h-11 min-w-11 items-center rounded-control text-sm font-medium text-foreground underline decoration-border decoration-1 underline-offset-4 transition-[text-decoration-color,transform] duration-micro hover:decoration-signal hover:decoration-2 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** The largest holdings by name, each with its share of the whole. A row opens that holding on Investments. */
const PortfolioChart = ({ investments }: { investments: Investment[] }) => {
  if (investments.length === 0) {
    return (
      <section aria-labelledby="holdings-heading" className="dose-plastic dose-plastic--investments grid content-start justify-items-start gap-2 p-4 sm:p-6">
        <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
        <h3 className="mt-3 font-display text-lg text-foreground">No investments yet</h3>
        <p className="max-w-prose text-sm text-foreground">Start building your portfolio by adding your first investment.</p>
        <Button asChild variant="secondary" className="mt-2">
          <Link to="/investments" state={{ add: true }}>Add investment</Link>
        </Button>
      </section>
    );
  }

  const { holdings, returnPct, lastUpdated } = buildPortfolioReport(investments);
  const top = holdings.slice(0, SHOWN);
  const largest = top[0].value || 1;

  return (
    <section aria-labelledby="holdings-heading" className="rounded-card border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <PartIcon part="investments" icon={TrendingUp} />
          <div className="min-w-0">
            <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
            {lastUpdated && <p className="text-sm text-muted-foreground">Prices as of {formatUpdated.format(new Date(lastUpdated))}</p>}
          </div>
        </div>
        {returnPct !== null && <DeltaPill value={returnPct} format="percent" fractionDigits={1} className="mt-1 shrink-0" />}
      </div>

      <ul className="dose-focus-list mt-4">
        {top.map((holding, index) => (
          <li key={holding.id}>
            <Link
              to="/investments"
              state={{ show: holding.id }}
              className="block min-h-11 rounded-control py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm font-medium text-foreground">{holdingLabel(holding)}</span>
                <span className="shrink-0 whitespace-nowrap font-figure text-sm text-foreground">
                  {rupees(holding.value)} <span className="inline-block min-w-[3.25rem] text-right text-muted-foreground">{holding.share.toFixed(0)}%</span>
                </span>
              </span>
              <span className="mt-1.5 block h-2.5 overflow-hidden rounded-pill bg-muted" aria-hidden="true">
                <span className="dose-fill block h-full origin-left rounded-pill bg-data-investments" style={{ transform: `scaleX(${holding.value / largest})`, '--delay': `${index * 60}ms` } as CSSProperties} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/investments" className={textLink}>
        {holdings.length > SHOWN ? `See ${holdings.length - SHOWN} more` : 'See all details'}
      </Link>
    </section>
  );
};

export default PortfolioChart;
