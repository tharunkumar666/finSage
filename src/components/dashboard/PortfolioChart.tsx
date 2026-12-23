import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { TooltipProps } from 'recharts';
import { Button } from '@/components/ui/button';
import { holdingLabel } from '@/lib/symbols';
import type { Investment } from '@/types';

interface PortfolioChartProps {
  investments: Investment[];
}

const formatCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatUpdated = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const formatAxisValue = (value: number) =>
  `₹${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;

// Bars are neutral ink-green (the quiet text token): one series, so no hue is needed, and the signal stays reserved.
const barFill = 'var(--color-muted)';
const valueTick = { fontSize: 14, fill: 'var(--color-muted)', fontFamily: 'var(--font-figure)' };

const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) return null;
  const holding = payload[0].payload as { name: string; value: number };
  return (
    <div className="rounded-control border border-border bg-popover px-3 py-2">
      <p className="text-sm font-medium text-foreground">{holding.name}</p>
      <p className="mt-0.5 font-figure text-sm font-medium text-foreground">{formatCurrency.format(holding.value)}</p>
    </div>
  );
};

const PortfolioChart = ({ investments }: PortfolioChartProps) => {
  if (investments.length === 0) {
    return (
      <section aria-labelledby="holdings-heading" className="dose-plastic dose-plastic--investments grid content-start justify-items-start gap-2 p-4 sm:p-6">
        <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
        <h3 className="mt-3 font-display text-lg text-foreground">No investments yet</h3>
        <p className="max-w-prose text-sm text-foreground">Start building your portfolio by adding your first investment.</p>
        <Button asChild className="mt-2">
          <Link to="/investments" state={{ add: true }}>Add investment</Link>
        </Button>
      </section>
    );
  }

  const chartData = investments
    .map((investment) => ({
      name: holdingLabel(investment),
      value: Number(investment.shares) * Number(investment.current_price),
    }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 8);
  const portfolioValue = investments.reduce((sum, investment) => sum + Number(investment.shares) * Number(investment.current_price), 0);
  const lastUpdated = investments.map((investment) => investment.updated_at).filter((stamp): stamp is string => Boolean(stamp)).sort().at(-1);

  return (
    <section aria-labelledby="holdings-heading" className="rounded-card border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
          <p className="mt-1 text-sm text-muted-foreground">{chartData.length === 1 ? 'Current portfolio holding' : `Top ${chartData.length} holdings`}
            {lastUpdated && <> · prices as of {formatUpdated.format(new Date(lastUpdated))}</>}
          </p>
        </div>
        <p className="shrink-0 font-figure text-lg font-medium text-foreground">{formatCurrency.format(portfolioValue)}</p>
      </div>
      {/* Names stay off the axis: hover, tap or the arrow keys show a bar's name and value.
          The highlight is CSS because recharts' activeBar remounts the bar mid-tap, which cancels the tap on phones. */}
      <div className="mt-5 h-60 [&_.recharts-bar-rectangle:hover_path]:fill-foreground [&_svg:focus-visible]:rounded-control [&_svg:focus-visible]:outline [&_svg:focus-visible]:outline-2 [&_svg:focus-visible]:outline-ring [&_svg]:outline-none">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer
            aria-label="Holdings by value. Use the arrow keys to read each bar."
            data={chartData}
            margin={{ top: 12, right: 4, left: 0, bottom: 12 }}
          >
            <CartesianGrid vertical={false} stroke="var(--color-rule)" />
            <XAxis dataKey="name" tick={false} tickLine={false} height={1} stroke="var(--color-muted)" />
            <YAxis width={64} interval={0} tick={valueTick} tickFormatter={formatAxisValue} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={false} isAnimationActive={false} />
            <Bar dataKey="value" fill={barFill} radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only" aria-label="Holdings chart values">
        {chartData.map((holding) => <li key={holding.name}>{holding.name}: {formatCurrency.format(holding.value)}</li>)}
      </ul>
      {investments.length > chartData.length && <p className="mt-3 text-sm text-muted-foreground">Showing the 8 largest holdings by current value.</p>}
    </section>
  );
};

export default PortfolioChart;
