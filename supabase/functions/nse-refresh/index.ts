import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { verifyCronSignature } from '../_shared/cronAuth.ts';
import {
  applyActions, applyHistory, applyQuote, askNse, MARKET, marketView, nextTask, NIFTY, niftyDays, NseRefusal, nseSymbol,
  readMood, readSectors, requestFor, stockInsights, type Day, type Json, type MarketState, type StockState,
} from '../_shared/nse.ts';

// Runs once a minute on weekday evenings and sends NSE at most one request per run. People never trigger a request:
// the app reads nse_snapshots. The database hands out the slot, counts the day's requests and holds the pause after a refusal.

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
  if (!await verifyCronSignature(req, Deno.env.get('NEWS_INGEST_SECRET') || '')) return response(401, { error: 'Unauthorized' });
  const serviceRoleKey = getServiceRoleKey();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return response(500, { error: 'NSE refresh is not configured' });
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const must = <T>({ data, error }: { data: T; error: { message: string } | null }): T => { if (error) throw new Error(error.message); return data; };

  try {
    const now = Date.now();
    const feed = must(await supabase.from('nse_feed_state').select('enabled, next_allowed_at').eq('id', 1).single());
    if (!feed!.enabled) return response(200, { did: 'nothing', reason: 'switched off' });
    if (Date.parse(feed!.next_allowed_at) > now) return response(200, { did: 'nothing', reason: 'waiting' });

    const held = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const rows = must(await supabase.from('investments').select('symbol').order('id').range(from, from + 999)) ?? [];
      for (const row of rows) { const symbol = nseSymbol(String(row.symbol ?? '')); if (symbol) held.add(symbol); }
      if (rows.length < 1000) break;
    }
    const states = new Map<string, StockState>();
    for (const row of must(await supabase.from('nse_stocks').select('symbol, state')) ?? []) states.set(row.symbol, row.state);

    // A stock nobody holds any more is not kept.
    const dropped = [...states.keys()].filter((symbol) => symbol !== NIFTY && symbol !== MARKET && !held.has(symbol));
    if (dropped.length) {
      must(await supabase.from('nse_snapshots').delete().in('key', dropped));
      must(await supabase.from('nse_stocks').delete().in('symbol', dropped));
    }

    const market = (states.get(MARKET) ?? {}) as MarketState;
    const task = nextTask(now, [...held].sort((a, b) => a.localeCompare(b)), states, market);
    if (!task) return response(200, { did: 'nothing', reason: 'up to date' });
    if (!must(await supabase.rpc('claim_nse_request'))) return response(200, { did: 'nothing', reason: 'no request allowed now' });

    const { tool, args } = requestFor(task, 'symbol' in task ? states.get(task.symbol) ?? {} : {}, now);
    let payload: Json;
    try {
      payload = await askNse(tool, args);
    } catch (caught) {
      const refusal = caught instanceof NseRefusal ? caught : new NseRefusal('Unexpected failure');
      must(await supabase.rpc('finish_nse_request', { p_error: `${tool}: ${refusal.message}`, p_retry_after_seconds: refusal.retryAfter }));
      console.error('NSE refused, pausing:', tool, refusal.message);
      return response(200, { did: 'paused', reason: refusal.message });
    }
    must(await supabase.rpc('finish_nse_request'));

    const at = new Date(now).toISOString();
    const save = async (symbol: string, state: StockState | MarketState, days?: Day[]) =>
      must(await supabase.from('nse_stocks').upsert({ symbol, state, ...(days && { days }), updated_at: at }));
    const daysOf = async (symbols: string[]) => new Map<string, Day[]>(
      (must(await supabase.from('nse_stocks').select('symbol, days').in('symbol', symbols)) ?? []).map((row) => [row.symbol, row.days]));
    const publish = async (key: string, asOf: string | null, data: unknown) =>
      must(await supabase.from('nse_snapshots').upsert({ key, as_of: asOf, data, updated_at: at }));

    if (task.kind === 'nifty') {
      const days = niftyDays(payload);
      const old = (await daysOf([NIFTY])).get(NIFTY) ?? [];
      const best = days.length ? days : old;
      await save(NIFTY, { lastDate: best.at(-1)?.[0], checkedAt: at }, best);
      const view = marketView(market, best);
      if (view) await publish(MARKET, view.date, view);
    } else if (task.kind === 'mood' || task.kind === 'sectors') {
      const next: MarketState = task.kind === 'mood'
        ? { ...market, mood: readMood(payload) ?? market.mood, moodCheckedAt: at }
        : { ...market, sectors: readSectors(payload) ?? market.sectors, sectorsCheckedAt: at };
      await save(MARKET, next);
      const view = marketView(next, (await daysOf([NIFTY])).get(NIFTY) ?? []);
      if (view) await publish(MARKET, view.date, view);
    } else {
      const symbols = task.kind === 'quotes' ? task.symbols : [task.symbol];
      const saved = await daysOf([...symbols, NIFTY]);
      const nifty = saved.get(NIFTY) ?? [];
      for (const symbol of symbols) {
        const state = states.get(symbol) ?? {};
        const days = saved.get(symbol) ?? [];
        const next = task.kind === 'quotes'
          ? applyQuote(state, days, payload?.quotes?.find?.((quote: Json) => quote?.symbol === symbol), now)
          : task.kind === 'history' ? applyHistory(state, days, payload, now)
          : { state: applyActions(state, payload, now), days };
        await save(symbol, next.state, next.days);
        const insights = stockInsights(next.state, next.days, nifty);
        if (insights) await publish(symbol, next.state.lastDate ?? null, insights);
      }
    }
    return response(200, { did: task.kind });
  } catch (caught) {
    console.error('NSE refresh failed:', caught);
    return response(500, { error: 'NSE refresh failed' });
  }
});
