import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { verifyCronSignature } from '../_shared/cronAuth.ts';

// Refreshes current_price on every saved holding. Runs from pg_cron at 12:00 and 00:00 IST.
// Prices come from Yahoo Finance's chart endpoint, the same source stock-insights uses to
// validate a symbol when it is added. A symbol that fails to price is left untouched.

const CONCURRENCY = 5;

const response = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function getServiceRoleKey(): string | null {
  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacyKey) return legacyKey;
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!keys) return null;
  try { return JSON.parse(keys).default ?? null; } catch { return null; }
}

async function fetchPrice(symbol: string): Promise<number | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return null;
    const body = await res.json();
    const price = Number(body?.chart?.result?.[0]?.meta?.regularMarketPrice);
    return Number.isFinite(price) && price > 0 ? price : null;
  } catch {
    return null;
  }
}

serve(async (req) => {
  if (req.method !== 'POST') return response(405, { error: 'Method not allowed' });
  if (!await verifyCronSignature(req, Deno.env.get('NEWS_INGEST_SECRET') || '')) {
    return response(401, { error: 'Unauthorized' });
  }

  const serviceRoleKey = getServiceRoleKey();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return response(500, { error: 'Price refresh is not configured' });
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  const { data: allowed, error: limitError } = await supabase.rpc('check_system_rate_limit', {
    p_endpoint: 'portfolio-price-refresh_6h', p_max_requests: 1, p_window_seconds: 21600,
  });
  if (limitError) return response(503, { error: 'Rate limit unavailable' });
  if (!allowed) return response(429, { error: 'Prices were refreshed in the last 6 hours' });

  try {
    const symbols = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from('investments').select('symbol').range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) {
        const symbol = String(row.symbol ?? '').trim();
        if (symbol) symbols.add(symbol);
      }
      if (!data || data.length < 1000) break;
    }

    const queue = [...symbols];
    const updated: string[] = [];
    const skipped: string[] = [];
    const worker = async () => {
      for (let symbol = queue.shift(); symbol !== undefined; symbol = queue.shift()) {
        const price = await fetchPrice(symbol);
        if (price === null) { skipped.push(symbol); continue; }
        const { error } = await supabase.from('investments').update({ current_price: price }).eq('symbol', symbol);
        if (error) { console.error(`Price update failed for ${symbol}:`, error.message); skipped.push(symbol); }
        else updated.push(symbol);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    return response(200, { symbols: symbols.size, updated: updated.length, skipped });
  } catch (caught) {
    console.error('Price refresh failed:', caught);
    return response(500, { error: 'Price refresh failed' });
  }
});
