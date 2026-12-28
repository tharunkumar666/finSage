import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { loadFunds } from '../_shared/amfi.ts';
import { verifyCronSignature } from '../_shared/cronAuth.ts';
import { createRupeeRates, rupeePrice } from '../_shared/quotes.ts';

// Refreshes current_price on every saved holding. Runs from pg_cron at 12:00 and 00:00 IST.
// Every distinct saved symbol is priced: stocks and ETFs from Yahoo Finance, converted to rupees,
// Indian mutual funds (MF:<scheme code>) from AMFI. Hand-added items (OWN:) have no public price. Only signed cron calls are accepted
// and a repeat run just writes the latest price again, so there is no rate limit. A symbol that fails to price is left untouched.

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

serve(async (req) => {
  if (req.method !== 'POST') return response(405, { error: 'Method not allowed' });
  if (!await verifyCronSignature(req, Deno.env.get('NEWS_INGEST_SECRET') || '')) {
    return response(401, { error: 'Unauthorized' });
  }

  const serviceRoleKey = getServiceRoleKey();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return response(500, { error: 'Price refresh is not configured' });
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  try {
    const symbols = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from('investments').select('symbol').range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) {
        const symbol = String(row.symbol ?? '').trim();
        if (symbol && !symbol.startsWith('OWN:')) symbols.add(symbol);
      }
      if (!data || data.length < 1000) break;
    }

    const rates = createRupeeRates();
    const priceOf = async (symbol: string): Promise<number | null> => {
      if (!symbol.startsWith('MF:')) return rupeePrice(symbol, rates);
      try {
        return (await loadFunds()).get(symbol.slice(3))?.nav ?? null;
      } catch (caught) {
        console.error('Fund prices unavailable:', caught);
        return null;
      }
    };
    const queue = [...symbols];
    const updated: string[] = [];
    const skipped: string[] = [];
    const worker = async () => {
      for (let symbol = queue.shift(); symbol !== undefined; symbol = queue.shift()) {
        const price = await priceOf(symbol);
        if (price === null) { skipped.push(symbol); continue; }
        const { error } = await supabase.from('investments').update({ current_price: price }).eq('symbol', symbol);
        if (error) { console.error(`Price update failed for ${symbol}:`, error.message); skipped.push(symbol); }
        else updated.push(symbol);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    if (skipped.length) console.error('Symbols left at their last price:', skipped.join(', '));

    // Each person's total for the day, for a performance chart. A failure here never undoes the prices above.
    const { data: snapshots, error: snapshotError } = await supabase.rpc('save_portfolio_snapshots');
    if (snapshotError) console.error('Daily values could not be saved:', snapshotError.message);
    return response(200, { symbols: symbols.size, updated: updated.length, skipped, snapshots: snapshotError ? null : snapshots });
  } catch (caught) {
    console.error('Price refresh failed:', caught);
    return response(500, { error: 'Price refresh failed' });
  }
});
