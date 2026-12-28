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
  /** Profit from sales written down by the end of this day. */
  realised?: number;
}

/** A sale's profit and the India day it was written down in FinSage. */
export interface RealisedEntry {
  day: string;
  profit: number;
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
 * Adds the profit from sales known on each day. A night's saved value already reflects every
 * trade written down that day, so a sale counts from the day it was entered, not the day it happened.
 */
export function withRealised(points: ValuePoint[], entries: RealisedEntry[]): ValuePoint[] {
  const sorted = [...entries].sort((a, b) => a.day.localeCompare(b.day));
  return points.map((point) => ({
    ...point,
    realised: sorted.reduce((sum, entry) => (point.live || entry.day <= point.date ? sum + entry.profit : sum), 0),
  }));
}

/**
 * How much the gain moved across the points: held gain plus profit from sales. Money added
 * is set aside, so buying more does not read as growth, and selling does not read as a loss.
 */
export function gainChange(points: ValuePoint[]): number | null {
  if (points.length < 2) return null;
  const gain = (point: ValuePoint) => point.value - point.invested + (point.realised ?? 0);
  return gain(points[points.length - 1]) - gain(points[0]);
}

/** "28 Dec", or "28 Dec 2026" when asked for the year. */
export function shortDate(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
}
