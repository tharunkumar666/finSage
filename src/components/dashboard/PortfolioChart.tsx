import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { TooltipProps } from 'recharts';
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

const axisTick = { fontSize: 12, fill: 'var(--color-muted)' };

const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) return null;
  const holding = payload[0].payload as { name: string; value: number };
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2">
      <p className="text-sm font-medium text-foreground">{holding.name}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">Value: <span className="font-semibold tabular-nums text-foreground">{formatCurrency.format(holding.value)}</span></p>
    </div>
  );
};

const PortfolioChart = ({ investments }: PortfolioChartProps) => {
  if (investments.length === 0) {
    return (
      <section aria-labelledby="holdings-heading">
        <h2 id="holdings-heading" className="text-lg font-semibold text-foreground">Holdings by value</h2>
        <div className="mt-4 rounded-xl bg-secondary px-5 py-6">
          <p className="text-base font-medium text-foreground">No investments yet</p>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">Start building your portfolio by adding your first investment.</p>
          <Link
            to="/investments"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-[background-color,transform] duration-[var(--dur-micro)] hover:bg-primary/90 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Add investment
          </Link>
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
  const chartHeight = Math.max(190, Math.min(chartData.length * 38 + 32, 320));

  return (
    <section aria-labelledby="holdings-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="holdings-heading" className="text-lg font-semibold text-foreground">Holdings by value</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{chartData.length === 1 ? 'Current portfolio holding' : `Top ${chartData.length} holdings`}</p>
        </div>
        <p className="shrink-0 text-base font-semibold tabular-nums text-foreground">{formatCurrency.format(portfolioValue)}</p>
      </div>
      <div className="mt-4" aria-hidden="true" style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 14, left: 0, bottom: 4 }}>
            <CartesianGrid horizontal={false} stroke="var(--color-rule)" />
            <XAxis
              type="number"
              domain={[0, 'dataMax']}
              tick={axisTick}
              className="tabular-nums"
              tickFormatter={formatAxisValue}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={88}
              tick={axisTick}
              className="tabular-nums"
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={false} isAnimationActive={false} />
            <Bar dataKey="value" fill="var(--color-seal)" radius={[0, 2, 2, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only" aria-label="Holdings chart values">
        {chartData.map((holding) => <li key={holding.name}>{holding.name}: {formatCurrency.format(holding.value)}</li>)}
      </ul>
      {investments.length > chartData.length && <p className="mt-2 text-xs text-muted-foreground">Showing the 8 largest holdings by current value.</p>}
    </section>
  );
};

export default PortfolioChart;
