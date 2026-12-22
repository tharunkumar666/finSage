/**
 * Holding prices are refreshed by the portfolio-price-refresh cron job at 12:00 and
 * 00:00 IST (06:30 and 18:30 UTC). Pages re-read holdings a few minutes after each run
 * so an open tab never keeps showing the previous price.
 */
const RUN_MINUTES_UTC = [6 * 60 + 30, 18 * 60 + 30];
/** Time allowed for the job to finish before the app re-reads. */
const SETTLE_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function msUntilNextPriceRefresh(now: number = Date.now()): number {
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const slots = [0, 1].flatMap((day) => RUN_MINUTES_UTC.map((minutes) => dayStart + day * DAY_MS + minutes * 60_000 + SETTLE_MS));
  const next = slots.find((slot) => slot > now)!;
  return Math.max(60_000, next - now);
}
