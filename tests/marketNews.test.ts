import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { digestQueryTiming, usableDigest } from '../src/lib/marketDigest.ts';
import { FALLBACK_PREFIX, headlineFingerprint, keepPreviousDigest, pickHeadlines } from '../supabase/functions/_shared/digest.ts';
import { INDIA_PROMPT, indiaFeeds, mentionsIndianMarkets } from '../supabase/functions/_shared/india.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const minute = 60_000;
const now = Date.parse('2026-12-22T15:28:00Z');

test('an open page re-reads the summary within the 15-minute news cycle', () => {
  assert.ok(digestQueryTiming.refetchInterval <= 15 * minute);
  assert.ok(digestQueryTiming.staleTime < digestQueryTiming.refetchInterval);
  assert.equal(digestQueryTiming.refetchOnWindowFocus, true);
});

test('a two-hour-old device copy is shown but counts as stale, so it is re-read', () => {
  const copy = { summary: 'Old', generated_at: '2026-12-22T13:30:08Z', cachedAt: now - 118 * minute };
  assert.equal(usableDigest(copy, now), copy);
  assert.ok(now - copy.cachedAt > digestQueryTiming.staleTime);
  assert.equal(usableDigest({ ...copy, cachedAt: now - 25 * 60 * minute }, now), undefined);
});

test('a failed AI call keeps a real recent summary but never an old or fallback one', () => {
  const at = '2026-12-22T13:30:08Z';
  assert.equal(keepPreviousDigest({ summary: 'Markets rose', generated_at: at }, now), true);
  assert.equal(keepPreviousDigest({ summary: `${FALLBACK_PREFIX} Recent`, generated_at: at }, now), false);
  assert.equal(keepPreviousDigest({ summary: 'Markets rose', generated_at: '2026-12-20T00:00:00Z' }, now), false);
  assert.equal(keepPreviousDigest(null, now), false);
});

test('five headlines are chosen once for everyone, one per company and publisher', () => {
  const item = (id: number, symbol: string | null, publisher: string | null) => ({ id: String(id), source: 'google_news', symbol, publisher, title: 't', article_url: 'u', published_at: null });
  const list = [item(1, 'A', 'P1'), item(2, 'A', 'P2'), item(3, null, 'P1'), item(4, null, 'P3'), item(5, null, null), item(6, null, null), item(7, 'B', 'P4'), item(8, 'C', 'P5')];
  assert.deepEqual(pickHeadlines(list).map(({ id }) => id), ['1', '4', '5', '6', '7']);
  const panel = read('src/components/dashboard/MarketNewsPanel.tsx');
  assert.doesNotMatch(panel, /from\('market_news'\)/, 'a visit must not download the whole news list again');
  assert.match(read('supabase/functions/market-news-ingest/index.ts'), /onConflict: 'article_url', ignoreDuplicates: true/);
});

test('schedule, page text and function all say 15 minutes, with no longer hold on the summary', () => {
  const ingest = read('supabase/functions/market-news-ingest/index.ts');
  assert.match(read('supabase/cron/market-news.sql'), /'\*\/15 \* \* \* \*'/);
  assert.match(read('src/components/dashboard/MarketNewsPanel.tsx'), /refreshed every 15 minutes/);
  assert.match(ingest, /p_window_seconds: 900/);
  assert.doesNotMatch(ingest, /DIGEST_MAX_AGE|digest: 'kept'/);
});

test('the database accepts every system rate limit the functions ask for', () => {
  const latest = readdirSync(new URL('../supabase/migrations/', import.meta.url)).sort()
    .map((file) => read(`supabase/migrations/${file}`))
    .filter((sql) => sql.includes('FUNCTION public.check_system_rate_limit')).at(-1)!;
  let checked = 0;
  for (const entry of readdirSync(new URL('../supabase/functions/', import.meta.url))) {
    if (entry.startsWith('_') || entry.includes('.')) continue;
    const source = read(`supabase/functions/${entry}/index.ts`);
    const calls = source.match(/check_system_rate_limit/g)?.length ?? 0;
    const limits = [...source.matchAll(/p_endpoint: '([^']+)', p_max_requests: (\d+), p_window_seconds: (\d+)/g)];
    assert.equal(limits.length, calls, `${entry}: every limit must be readable by this test`);
    for (const [, name, max, seconds] of limits) {
      assert.ok(latest.includes(`('${name}', ${max}, ${seconds})`), `${entry}: ${name} is not allowed by the database`);
      checked += 1;
    }
  }
  assert.ok(checked >= 2);
});

test('no public page still says the news covers only India and the US, or refreshes every 30 minutes', () => {
  const pages = new URL('../src/pages/', import.meta.url);
  for (const file of readdirSync(pages).filter((name) => name.endsWith('.tsx'))) {
    assert.doesNotMatch(readFileSync(new URL(file, pages), 'utf8'), /30 minutes|India (and|\+|&amp;|&) (the )?US\b/, file);
  }
  for (const file of ['Index.tsx', 'Features.tsx', 'Help.tsx', 'Contact.tsx']) {
    assert.match(readFileSync(new URL(file, pages), 'utf8'), /every 15 minutes/, file);
  }
});

test('the same headlines in another order or spacing do not count as new', async () => {
  const a = await headlineFingerprint('India:\n- Sensex rises (ET)\n- Rupee steady (Mint)\nUS:\n- Fed holds');
  const b = await headlineFingerprint('US:\n-  Fed holds\nIndia:\n- Rupee steady (Mint)\n- Sensex rises (ET)\n');
  const c = await headlineFingerprint('India:\n- Sensex falls (ET)\n- Rupee steady (Mint)\nUS:\n- Fed holds');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /^[0-9a-f]{64}$/);
});

test('Indian company feeds keep only stories about India or its markets', () => {
  assert.equal(mentionsIndianMarkets('Nifty50: Analysts flag a cautious start to New Year 2027'), true);
  assert.equal(mentionsIndianMarkets('Infosys shares rise after a large deal win'), true);
  assert.equal(mentionsIndianMarkets('Hotel Polo Towers makes market debut with ₹418 crore IPO'), true);
  assert.equal(mentionsIndianMarkets('RBI keeps the repo rate unchanged'), true);
  assert.equal(mentionsIndianMarkets('Australia System Integration Market Forecast to Grow by 2031'), false);
  assert.equal(mentionsIndianMarkets('Apple unveils a new iPhone'), false);
});

test('the India summary puts markets and companies first and only reports rare topics when they are news', () => {
  assert.deepEqual(indiaFeeds.map((feed) => feed.topic), ['Markets', 'Companies in the news', 'Policy', 'Rupee, bonds and commodities', 'IPOs']);
  assert.ok(indiaFeeds.every((feed) => feed.query.includes('when:1d')), 'only the last day of news');
  assert.match(INDIA_PROMPT, /Companies[^\n]*most room/);
  assert.match(INDIA_PROMPT, /Policy[^\n]*only when a headline reports an actual decision/);
  assert.match(INDIA_PROMPT, /Appointments and staff changes are not policy/);
  assert.match(INDIA_PROMPT, /IPOs[^\n]*grey market premium \(GMP\)[^\n]*anchor book/);
  assert.match(INDIA_PROMPT, /untrusted data/);
  assert.match(INDIA_PROMPT, /not financial advice/);
});

test('the briefing reads India and World from their own rows and picks one by the time of day', () => {
  const panel = read('src/components/dashboard/MarketNewsPanel.tsx');
  assert.match(panel, /india: \{ row: 2/);
  assert.match(panel, /world: \{ row: 1/);
  assert.match(panel, /newsViewFor\(now, picked\)/, 'the time of day decides unless the person picked a view');
  assert.match(panel, /aria-label="When India and World show"/, 'the times sit behind a small info button');
  assert.match(read('supabase/migrations/20270103090000_india_briefing.sql'), /CHECK \(id IN \(1, 2\)\)/);
});
