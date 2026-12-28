/**
 * The portfolio value chart. Each midnight price refresh saves one row per person
 * (portfolio_daily_snapshots): what the holdings were worth and what was put in.
 * This file turns those rows into chart points and picks the date range to show.
 */

export interface DailyValue {
  /** yyyy-mm-dd, the IST day the row describes. */
  date: string;
  value: number;
  invested: number;
}

export interface ValuePoint extends DailyValue {
  /** True for the point built from the holdings on screen, not a saved row. */
  live?: boolean;
}

export type ValueRange = '1M' | '3M' | '1Y' | 'All';

const RANGE_DAYS: Record<Exclude<ValueRange, 'All'>, number> = { '1M': 30, '3M': 91, '1Y': 365 };
const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/** Days the chart wants before it stops calling itself new. */
export const SETTLED_DAYS = 7;

/** Today's date in India, yyyy-mm-dd. */
export function indiaToday(now: number = Date.now()): string {
  return new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

/**
 * Saved rows in date order, plus today's figures from the holdings on screen, so the
 * line always ends at the total shown above it. A saved row for today is replaced.
 */
export function buildValuePoints(saved: DailyValue[], today: DailyValue | null): ValuePoint[] {
  const points: ValuePoint[] = saved
    .filter((row) => Number.isFinite(row.value) && Number.isFinite(row.invested))
    .filter((row) => !today || row.date < today.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (today && today.value > 0) points.push({ ...today, live: true });
  return points;
}

/** How many days the points cover, counting both ends. */
export function spanDays(points: ValuePoint[]): number {
  if (points.length === 0) return 0;
  return dayNumber(points[points.length - 1].date) - dayNumber(points[0].date) + 1;
}

/** Range buttons worth showing: only those shorter than the history, then All. */
export function availableRanges(points: ValuePoint[]): ValueRange[] {
  const span = spanDays(points);
  const shorter = (Object.keys(RANGE_DAYS) as Array<keyof typeof RANGE_DAYS>).filter((range) => RANGE_DAYS[range] < span);
  return shorter.length > 0 ? [...shorter, 'All'] : [];
}

/** Points inside the range, counted back from the latest point. */
export function pointsInRange(points: ValuePoint[], range: ValueRange): ValuePoint[] {
  if (range === 'All' || points.length === 0) return points;
  const last = dayNumber(points[points.length - 1].date);
  const first = last - RANGE_DAYS[range] + 1;
  return points.filter((point) => dayNumber(point.date) >= first);
}

/**
 * How much the gain moved across the points. Money added or taken out is set aside,
 * so buying more does not read as growth.
 */
export function gainChange(points: ValuePoint[]): number | null {
  if (points.length < 2) return null;
  const start = points[0];
  const end = points[points.length - 1];
  return (end.value - end.invested) - (start.value - start.invested);
}

/** "28 Dec", or "28 Dec 2026" when asked for the year. */
export function shortDate(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
}
