import { useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { DeltaPill } from '@/components/ui/delta-pill';
import { inr } from '@/components/investments/figures';
import { useDailyValues, useTrades } from '@/hooks/useInvestments';
import { enteredDay, replayTrades } from '@/lib/ledger';
import {
  SETTLED_DAYS, availableRanges, buildValuePoints, gainChange, indiaToday, pointsInRange, shortDate, spanDays, withRealised,
  type RealisedEntry, type ValuePoint, type ValueRange,
} from '@/lib/valueHistory';
import type { InvestmentWithMetrics } from '@/types';

interface ValueHistoryProps {
  investments: InvestmentWithMetrics[];
}

const compactRupees = (value: number) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact', maximumSignificantDigits: 3 })}`;
const tooltipStyle = { background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius-card)', color: 'hsl(var(--popover-foreground))', fontFamily: 'var(--font-figure)', fontVariantNumeric: 'tabular-nums' as const };
const axisTick = { fill: 'hsl(var(--muted-foreground))', fontSize: 12 };
const QUICK = 260;

const RANGE_LABEL: Record<ValueRange, string> = { '1M': 'Last month', '3M': 'Last 3 months', '1Y': 'Last year', All: 'Everything saved' };

/** Worth and money put in, one point a day, ending at today's total. */
const ValueHistory = ({ investments }: ValueHistoryProps) => {
  const reduceMotion = useReducedMotion();
  const { data: saved, isLoading, isError } = useDailyValues(investments.length > 0);
  const { data: trades } = useTrades(investments.length > 0);
  const [range, setRange] = useState<ValueRange>('All');

  const points = useMemo(() => {
    const value = investments.reduce((sum, inv) => sum + inv.totalValue, 0);
    const invested = investments.reduce((sum, inv) => sum + (inv.totalValue - inv.gainLoss), 0);
    // Each sale's profit, dated by when it was written down, so selling is not drawn as a loss.
    const entries: RealisedEntry[] = [];
    const byHolding = new Map<string, NonNullable<typeof trades>>();
    for (const trade of trades ?? []) byHolding.set(trade.investment_id, [...(byHolding.get(trade.investment_id) ?? []), trade]);
    for (const list of byHolding.values()) {
      try {
        const { sales } = replayTrades(list);
        for (const sale of sales) {
          const trade = list.find((t) => t.id === sale.tradeId);
          if (trade) entries.push({ day: enteredDay(trade), profit: sale.profit });
        }
      } catch { /* left out if its trades do not add up */ }
    }
    return withRealised(buildValuePoints(saved ?? [], { date: indiaToday(), value, invested }), entries);
  }, [saved, investments, trades]);

  const ranges = availableRanges(points);
  const activeRange = ranges.includes(range) ? range : 'All';
  const shown = pointsInRange(points, activeRange);
  const span = spanDays(points);
  const multiYear = shown.length > 0 && shown[0].date.slice(0, 4) !== shown[shown.length - 1].date.slice(0, 4);
  const change = gainChange(shown);
  const first = points[0];

  if (investments.length === 0) return null;

  const heading = (
    <div>
      <h2 id="value-history-title" className="text-xl text-foreground">Value over time</h2>
      <p className="mt-1 text-sm text-muted-foreground">What your holdings were worth each day, and what you put in</p>
    </div>
  );

  if (isLoading) {
    return (
      <section aria-labelledby="value-history-title" aria-busy="true" className="mb-8">
        {heading}
        <Skeleton className="mt-4 h-56 w-full" />
      </section>
    );
  }

  const label = (point: ValuePoint) => point.live ? 'Today' : shortDate(point.date, true);
  const summary = first
    ? `Value chart from ${shortDate(first.date, true)} to today. Worth ${inr(shown[shown.length - 1].value, 0)} now, with ${inr(shown[shown.length - 1].invested, 0)} put in.`
    : 'Value chart';

  return (
    <section aria-labelledby="value-history-title" className="mb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        {heading}
        {ranges.length > 0 && (
          <ToggleGroup type="single" size="sm" variant="outline" value={activeRange} onValueChange={(next) => next && setRange(next as ValueRange)} aria-label="Date range">
            {ranges.map((item) => (
              <ToggleGroupItem key={item} value={item} aria-label={RANGE_LABEL[item]} className="font-figure">{item}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </div>

      {change !== null && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Gain since {shortDate(shown[0].date, multiYear)}:</span>
          <DeltaPill value={change} />
        </p>
      )}

      <div className="mt-4 h-56 sm:h-64" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={shown} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tickFormatter={(date: string) => shortDate(date, multiYear)} minTickGap={24} stroke="hsl(var(--border))" tick={axisTick} tickLine={false} />
            <YAxis width={64} tickFormatter={compactRupees} axisLine={false} tickLine={false} tick={axisTick} domain={['auto', 'auto']} />
            <Tooltip
              formatter={(value: number) => inr(value)}
              labelFormatter={(_, payload) => (payload?.[0]?.payload ? label(payload[0].payload as ValuePoint) : '')}
              contentStyle={tooltipStyle}
              itemSorter={(item) => (item.dataKey === 'value' ? 0 : 1)}
            />
            <Line type="stepAfter" dataKey="invested" name="Put in" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={!reduceMotion} animationDuration={QUICK} />
            <Line type="monotone" dataKey="value" name="Worth" stroke="var(--d-investments)" strokeWidth={2.5} dot={shown.length <= 31 ? { r: 3, fill: 'var(--d-investments)', strokeWidth: 0 } : false} activeDot={{ r: 4 }} isAnimationActive={!reduceMotion} animationDuration={QUICK} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="h-0.5 w-4 rounded-pill bg-[var(--d-investments)]" />Worth</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="w-4 border-t-2 border-dashed border-muted-foreground" />Put in</span>
        {isError ? (
          <span>Past days could not load. Today's total is shown.</span>
        ) : first && span < SETTLED_DAYS ? (
          <span>Your chart started on {shortDate(first.date)}. A new point is added each night.</span>
        ) : null}
      </div>
    </section>
  );
};

export default ValueHistory;
