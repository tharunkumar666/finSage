import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { TooltipProps } from 'recharts';
import { Button } from '@/components/ui/button';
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

const formatAxisValue = (value: number) =>
  `₹${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;

// Bars are neutral ink-green (the quiet text token): one series, so no hue is needed, and the signal stays reserved.
const barFill = 'var(--color-muted)';
const valueTick = { fontSize: 14, fill: 'var(--color-muted)', fontFamily: 'var(--font-figure)' };
const nameTick = { fontSize: 14, fill: 'var(--color-ink)', fontFamily: 'var(--font-body)' };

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
      <section aria-labelledby="holdings-heading">
        <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
        <div className="dose-plastic dose-plastic--investments mt-4 grid justify-items-start gap-2 px-5 py-6 sm:px-6">
          <h3 className="font-display text-lg text-foreground">No investments yet</h3>
          <p className="max-w-prose text-sm text-foreground">Start building your portfolio by adding your first investment.</p>
          <Button asChild className="mt-2">
            <Link to="/investments">Add investment</Link>
          </Button>
        </div>
      </section>
    );
  }

  const chartData = investments
    .map((investment) => ({
      name: investment.symbol,
      value: Number(investment.shares) * Number(investment.current_price),
    }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 8);
  const portfolioValue = investments.reduce((sum, investment) => sum + Number(investment.shares) * Number(investment.current_price), 0);
  const chartHeight = Math.max(190, Math.min(chartData.length * 40 + 36, 340));

  return (
    <section aria-labelledby="holdings-heading" className="rounded-card border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="holdings-heading" className="font-display text-xl text-foreground">Holdings by value</h2>
          <p className="mt-1 text-sm text-muted-foreground">{chartData.length === 1 ? 'Current portfolio holding' : `Top ${chartData.length} holdings`}</p>
        </div>
        <p className="shrink-0 font-figure text-lg font-medium text-foreground">{formatCurrency.format(portfolioValue)}</p>
      </div>
      <div className="mt-5" aria-hidden="true" style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid horizontal={false} stroke="var(--color-rule)" />
            <XAxis
              type="number"
              domain={[0, 'dataMax']}
              tick={valueTick}
              tickFormatter={formatAxisValue}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={104}
              tick={nameTick}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={false} isAnimationActive={false} />
            <Bar dataKey="value" fill={barFill} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />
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
