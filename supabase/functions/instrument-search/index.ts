import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { loadFunds, searchFunds } from '../_shared/amfi.ts';
import { authenticateRequest } from '../_shared/auth.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { errorResponse, handleEdgeFunctionError } from '../_shared/errors.ts';
import { indianBase, mergeInstruments, pickInstruments, preferListedEtfs, type ListedStock } from '../_shared/instruments.ts';
import { createRupeeRates, fetchChartMeta } from '../_shared/quotes.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';

// Finds stocks, ETFs and mutual funds by name, and prices the one that was picked.
const requestSchema = z.union([
  // only: 'web' asks for Yahoo's matches alone: the app reads our own lists straight from the database.
  z.object({ query: z.string().trim().min(2).max(60), only: z.literal('web').optional() }).strict(),
  z.object({ symbol: z.string().trim().min(1).max(20).regex(/^[A-Za-z0-9.&:-]+$/) }).strict(),
]);

type Client = Awaited<ReturnType<typeof authenticateRequest>>['supabaseClient'];

/** Funds come from our own copy of AMFI's list. The full file is downloaded only if that copy is empty or unreadable. */
async function findFunds(client: Client, query: string): Promise<{ code: string; name: string }[]> {
  const { data, error } = await client.rpc('search_mutual_funds', { p_query: query });
  if (!error && data?.length) return data;
  if (!error) {
    const { data: any, error: emptyError } = await client.from('mutual_funds').select('code').limit(1);
    if (!emptyError && any?.length) return [];
  }
  return searchFunds((await loadFunds()).values(), query);
}

async function findFund(client: Client, code: string) {
  const { data } = await client.from('mutual_funds').select('name, nav, nav_date').eq('code', code).maybeSingle();
  if (data) return { name: data.name as string, nav: Number(data.nav), date: data.nav_date as string };
  return (await loadFunds()).get(code);
}

async function searchYahoo(client: Client, query: string) {
  const url = new URL('https://query1.finance.yahoo.com/v1/finance/search');
  url.search = new URLSearchParams({ q: query, quotesCount: '12', newsCount: '0', region: 'IN', lang: 'en-IN' }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!response.ok) throw new Error(`Yahoo search returned ${response.status}`);
  const found = pickInstruments((await response.json()).quotes ?? []);
  // Indian ETFs we already list take our name and label. If that lookup fails, Yahoo's answer still stands.
  const bases = [...new Set(found.map((item) => indianBase(item.symbol)).filter((base): base is string => base !== null))];
  if (!bases.length) return found;
  const { data, error } = await client.from('market_stock_universe').select('symbol, company_name')
    .eq('exchange', 'NSE').eq('kind', 'ETF').eq('active', true).in('symbol', bases);
  if (error) console.error('ETF names were not read:', error.message);
  return preferListedEtfs(found, new Map((data ?? []).map((row) => [row.symbol as string, row.company_name as string])));
}

async function search(client: Client, query: string) {
  const [listed, stocks, funds] = await Promise.allSettled([
    client.rpc('search_listed_stocks', { p_query: query }).then(({ data, error }) => {
      if (error) throw new Error(error.message);
      return (data ?? []) as ListedStock[];
    }),
    searchYahoo(client, query),
    findFunds(client, query).then((funds) => funds.map((fund) => (
      { symbol: `MF:${fund.code}`, name: fund.name, exchange: 'India', type: 'Mutual fund' as const }))),
  ]);
  if (listed.status === 'rejected') console.error('Listed stock search failed:', listed.reason);
  if (stocks.status === 'rejected') console.error('Stock search failed:', stocks.reason);
  if (funds.status === 'rejected') console.error('Fund search failed:', funds.reason);
  if (listed.status === 'rejected' && stocks.status === 'rejected' && funds.status === 'rejected') throw { status: 502, message: 'Search is unavailable. Try again shortly.' };
  return [
    ...mergeInstruments(listed.status === 'fulfilled' ? listed.value : [], stocks.status === 'fulfilled' ? stocks.value : []),
    ...(funds.status === 'fulfilled' ? funds.value : []),
  ];
}

async function quote(client: Client, symbol: string) {
  if (symbol.startsWith('MF:')) {
    const fund = await findFund(client, symbol.slice(3));
    if (!fund) throw { status: 404, message: 'That fund has no current price at AMFI.' };
    return { symbol, name: fund.name, currentPrice: fund.nav, priceChangePercent: null, asOf: fund.date };
  }
  const meta = await fetchChartMeta(symbol);
  const price = Number(meta?.regularMarketPrice);
  if (!meta || !(price > 0)) throw { status: 404, message: 'No current price was found for that investment.' };
  const rate = await createRupeeRates()(meta.currency);
  if (rate === null) throw { status: 502, message: `The ${meta.currency} to rupee rate is unavailable. Try again shortly.` };
  const previous = Number(meta.previousClose ?? meta.chartPreviousClose);
  return {
    symbol,
    name: String(meta.longName ?? meta.shortName ?? symbol).slice(0, 100),
    currentPrice: Math.round(price * rate * 100) / 100,
    priceChangePercent: Number.isFinite(Number(meta.regularMarketChangePercent)) ? Number(meta.regularMarketChangePercent)
      : previous > 0 ? ((price - previous) / previous) * 100 : null,
    quotedPrice: price,
    quotedCurrency: meta.currency,
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Method not allowed', corsHeaders);
  try {
    const { user, supabaseClient } = await authenticateRequest(req);
    const rateCheck = await checkRateLimit(supabaseClient, user.id, 'instrument-search');
    if (!rateCheck.allowed) {
      return errorResponse(429, 'Too many searches. Wait a minute, then try again.', { ...corsHeaders, 'Retry-After': String(rateCheck.retryAfter || 60) });
    }
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorResponse(400, 'Type at least two letters of the name.', corsHeaders);
    const body = !('query' in parsed.data) ? await quote(supabaseClient, parsed.data.symbol)
      : parsed.data.only === 'web' ? { results: await searchYahoo(supabaseClient, parsed.data.query).catch((error) => {
        console.error('Stock search failed:', error);
        throw { status: 502, message: 'Search is unavailable. Try again shortly.' };
      }) }
      : { results: await search(supabaseClient, parsed.data.query) };
    return new Response(JSON.stringify(body), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Error in instrument-search:', error);
    return handleEdgeFunctionError(error, corsHeaders);
  }
});
