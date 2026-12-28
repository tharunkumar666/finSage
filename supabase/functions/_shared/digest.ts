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

export interface Headline { id: string; source: string; symbol: string | null; title: string; publisher: string | null; article_url: string; published_at: string | null }

/** Newest first, one per company and publisher, so a single busy market does not fill the list. Chosen once for everyone. */
export function pickHeadlines(newestFirst: Headline[], count = 5): Headline[] {
  const seen = new Set<string>();
  return newestFirst.filter((item) => {
    const keys = [item.symbol, item.publisher].filter((key): key is string => Boolean(key));
    if (keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  }).slice(0, count);
}

/**
 * A fingerprint of the headlines the summary is written from. Order and spacing don't count, so the same
 * headlines reshuffled by a feed don't cost another AI call. Works in Deno and Node (Web Crypto).
 */
export async function headlineFingerprint(headlines: string): Promise<string> {
  const lines = headlines.split('\n').map((line) => line.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean).sort((a, b) => a.localeCompare(b));
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(lines.join('\n')));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
