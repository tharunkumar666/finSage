export interface MarketDigest {
  summary: string;
  generated_at: string | null;
  cachedAt: number;
}

/** News and its summary are rewritten every 15 minutes; an open page checks three times as often. */
export const DIGEST_CHECK_MS = 5 * 60 * 1000;
/** The device copy only covers the moment before, or a failure of, the network read. */
export const DIGEST_KEEP_MS = 24 * 60 * 60 * 1000;

export const digestQueryTiming = {
  staleTime: DIGEST_CHECK_MS - 60 * 1000,
  refetchInterval: DIGEST_CHECK_MS,
  refetchOnWindowFocus: true,
} as const;

export function usableDigest(cached: MarketDigest | null, now: number = Date.now()): MarketDigest | undefined {
  return cached?.summary && cached.cachedAt <= now && now - cached.cachedAt < DIGEST_KEEP_MS ? cached : undefined;
}
