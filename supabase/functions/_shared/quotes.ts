// Yahoo Finance quotes, with every price convertible to rupees. FinSage stores and shows
// holdings in INR, so a price in another currency must never be saved unconverted.

// Yahoo quotes some exchanges in a hundredth of the main currency (pence, cents, agorot).
const MINOR_UNITS: Record<string, string> = { GBp: 'GBP', GBX: 'GBP', ZAc: 'ZAR', ILA: 'ILS' };

export interface ChartMeta {
  regularMarketPrice?: number;
  currency?: string;
  [key: string]: unknown;
}

export async function fetchChartMeta(symbol: string): Promise<ChartMeta | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!response.ok) return null;
    const body = await response.json();
    return body?.chart?.result?.[0]?.meta ?? null;
  } catch {
    return null;
  }
}

const positive = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

/** Returns a lookup for "rupees per one quoted unit"; each currency is fetched once. */
export function createRupeeRates(getMeta: (symbol: string) => Promise<ChartMeta | null> = fetchChartMeta) {
  const cache = new Map<string, Promise<number | null>>();
  return (quoted: string | undefined): Promise<number | null> => {
    if (!quoted) return Promise.resolve(null);
    if (quoted === 'INR') return Promise.resolve(1);
    const major = MINOR_UNITS[quoted] ?? quoted;
    if (!cache.has(major)) {
      cache.set(major, getMeta(`${major}INR=X`).then((meta) => positive(meta?.regularMarketPrice)));
    }
    return cache.get(major)!.then((rate) => rate === null ? null : major === quoted ? rate : rate / 100);
  };
}

/** Latest price in rupees, or null when the price or its exchange rate is unavailable. */
export async function rupeePrice(
  symbol: string,
  rates: (quoted: string | undefined) => Promise<number | null>,
  getMeta: (symbol: string) => Promise<ChartMeta | null> = fetchChartMeta,
): Promise<number | null> {
  const meta = await getMeta(symbol);
  const price = positive(meta?.regularMarketPrice);
  if (price === null) return null;
  const rate = await rates(meta?.currency);
  return rate === null ? null : Math.round(price * rate * 100) / 100;
}
