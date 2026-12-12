import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { TooltipProps } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3 } from 'lucide-react';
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

const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) return null;
  const holding = payload[0].payload as { name: string; value: number };
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 shadow-md">
      <p className="text-sm font-medium text-foreground">{holding.name}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">Value: <span className="font-semibold tabular-nums text-foreground">{formatCurrency.format(holding.value)}</span></p>
    </div>
  );
};

const PortfolioChart = ({ investments }: PortfolioChartProps) => {
  if (investments.length === 0) return null;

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
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5 sm:pt-5">
        <div>
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
            Holdings by value
          </CardTitle>
          <CardDescription className="mt-1 text-xs">{chartData.length === 1 ? 'Current portfolio holding' : `Top ${chartData.length} holdings`}</CardDescription>
        </div>
        <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{formatCurrency.format(portfolioValue)}</p>
      </CardHeader>
      <CardContent className="px-2 pb-3 sm:px-4 sm:pb-4">
        <div aria-hidden="true" style={{ height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 14, left: 0, bottom: 4 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                type="number"
                domain={[0, 'dataMax']}
                tick={{ fontSize: 11 }}
                tickFormatter={formatAxisValue}
                className="fill-muted-foreground"
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={88}
                tick={{ fontSize: 11 }}
                className="fill-muted-foreground"
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={false} />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 5, 5, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="sr-only" aria-label="Holdings chart values">
          {chartData.map((holding) => <li key={holding.name}>{holding.name}: {formatCurrency.format(holding.value)}</li>)}
        </ul>
        {investments.length > chartData.length && <p className="px-2 text-xs text-muted-foreground">Showing the 8 largest holdings by current value.</p>}
      </CardContent>
    </Card>
  );
};

export default PortfolioChart;

