export const FALLBACK_PREFIX = 'AI summary temporarily unavailable.';
const KEEP_MS = 24 * 60 * 60 * 1000;

export interface StoredDigest { summary: string | null; generated_at: string | null }

/**
 * When the AI is unavailable, a recent real summary is more useful than a bare headline list.
 * Returns true to leave the stored summary, and its true time, as they are.
 */
export function keepPreviousDigest(previous: StoredDigest | null, now: number = Date.now()): boolean {
  if (!previous?.summary || !previous.generated_at || previous.summary.startsWith(FALLBACK_PREFIX)) return false;
  const age = now - Date.parse(previous.generated_at);
  return Number.isFinite(age) && age < KEEP_MS;
}
