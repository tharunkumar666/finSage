import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { loadFunds } from '../_shared/amfi.ts';
import { verifyCronSignature } from '../_shared/cronAuth.ts';
import { namesByIsin, NSE_ETF_URL, parseCsvRow, parseEtfList } from '../_shared/etfs.ts';

type StockRow = {
  exchange: 'NSE' | 'BSE';
  symbol: string;
  quote_symbol: string;
  company_name: string;
  isin: string | null;
  security_code: string | null;
  active: boolean;
  updated_at: string;
  kind: 'Stock' | 'ETF';
};

// Deactivating omitted symbols is only safe when an exchange returned a complete list.
const MIN_ROWS_FOR_RECONCILE: Record<'NSE' | 'BSE', number> = { NSE: 1000, BSE: 1000 };
const MIN_ETFS_FOR_RECONCILE = 100;

const response = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function getServiceRoleKey(): string | null {
  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacyKey) return legacyKey;
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!keys) return null;
  try { return JSON.parse(keys).default ?? null; } catch { return null; }
}

async function fetchNse(): Promise<StockRow[]> {
  const response = await fetch('https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv', {
    signal: AbortSignal.timeout(30_000),
    headers: { 'User-Agent': 'FinSage/1.0 (+listed-security reference sync)' },
  });
  if (!response.ok) throw new Error(`NSE source returned ${response.status}`);
  const rows = (await response.text()).split(/\r?\n/).filter(Boolean).map(parseCsvRow);
  const headers = rows.shift()?.map((header) => header.trim().toUpperCase()) ?? [];
  const col = (name: string) => headers.indexOf(name);
  const symbolCol = col('SYMBOL');
  const nameCol = col('NAME OF COMPANY');
  const isinCol = col('ISIN NUMBER');
  const seriesCol = col('SERIES');
  if (symbolCol < 0 || nameCol < 0 || isinCol < 0) throw new Error('Unexpected NSE equity CSV format');

  const now = new Date().toISOString();
  return rows.flatMap((values) => {
    const symbol = values[symbolCol]?.trim().toUpperCase();
    const name = values[nameCol]?.trim();
    const series = values[seriesCol]?.trim().toUpperCase();
    const isin = values[isinCol]?.trim();
    if (!symbol || !name || (series && !['EQ', 'BE', 'SM', 'ST'].includes(series))) return [];
    return [{ exchange: 'NSE', symbol, quote_symbol: `${symbol}.NS`, company_name: name, isin: isin || null, security_code: null, active: true, updated_at: now, kind: 'Stock' }];
  });
}

/** ETFs on NSE, named from AMFI's list. One file a run, read by this job only: people's searches never reach NSE. */
async function fetchNseEtfs(names: Map<string, string>): Promise<StockRow[]> {
  const response = await fetch(NSE_ETF_URL, {
    signal: AbortSignal.timeout(30_000),
    headers: { 'User-Agent': 'FinSage/1.0 (+listed-security reference sync)' },
  });
  if (!response.ok) throw new Error(`NSE ETF list returned ${response.status}`);
  const now = new Date().toISOString();
  return parseEtfList(await response.text(), names).map((etf) => ({
    exchange: 'NSE', symbol: etf.symbol, quote_symbol: `${etf.symbol}.NS`, company_name: etf.name, isin: etf.isin,
    security_code: null, active: true, updated_at: now, kind: 'ETF',
  }));
}

async function fetchBse(): Promise<StockRow[]> {
  const url = new URL('https://api.bseindia.com/BseIndiaAPI/api/ListofScripData/w');
  url.search = new URLSearchParams({ scripcode: '', Group: '', industry: '', segment: 'Equity', status: 'Active' }).toString();
  const response = await fetch(url, {
    signal: AbortSignal.timeout(30_000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FinSage/1.0)', 'Referer': 'https://www.bseindia.com/' },
  });
  if (!response.ok) throw new Error(`BSE source returned ${response.status}`);
  const data: Array<Record<string, unknown>> = await response.json();
  if (!Array.isArray(data)) throw new Error('Unexpected BSE scrip list format');
  const now = new Date().toISOString();
  return data.flatMap((row) => {
    const symbol = String(row.scrip_id ?? '').trim().toUpperCase();
    const name = String(row.Issuer_Name ?? row.Scrip_Name ?? '').trim();
    const isin = String(row.ISIN_NUMBER ?? '').trim();
    const code = String(row.SCRIP_CD ?? '').trim();
    if (!symbol || !name || String(row.Status ?? 'Active').toLowerCase() !== 'active') return [];
    return [{ exchange: 'BSE', symbol, quote_symbol: `${symbol}.BO`, company_name: name, isin: isin || null, security_code: code || null, active: true, updated_at: now, kind: 'Stock' }];
  });
}

serve(async (req) => {
  if (req.method !== 'POST') return response(405, { error: 'Method not allowed' });
  const secret = Deno.env.get('NEWS_INGEST_SECRET') || '';
  if (!await verifyCronSignature(req, secret)) return response(401, { error: 'Unauthorized' });

  const serviceRoleKey = getServiceRoleKey();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return response(500, { error: 'Sync service is not configured' });

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  // Mutual funds, for search. A failure keeps the last list and never holds up the stock lists.
  let funds = 0;
  let fundNames = new Map<string, string>();
  try {
    const list = [...(await loadFunds()).values()];
    fundNames = namesByIsin(list);
    const { data, error } = await supabase.rpc('save_mutual_funds', { p_funds: list });
    if (error) throw new Error(error.message);
    funds = data;
  } catch (caught) {
    console.error('Fund list was not updated:', caught);
  }

  // ETFs are saved and reconciled on their own, so a failed ETF list never touches the share lists, and the other way round.
  let etfs = 0;
  try {
    const rows = await fetchNseEtfs(fundNames);
    for (let index = 0; index < rows.length; index += 500) {
      const { error } = await supabase.from('market_stock_universe').upsert(rows.slice(index, index + 500), { onConflict: 'exchange,symbol' });
      if (error) throw new Error(error.message);
    }
    // Without AMFI's names every ETF would get a code name, so a list read without them is saved but not reconciled.
    if (rows.length >= MIN_ETFS_FOR_RECONCILE && fundNames.size > 0) {
      const { error } = await supabase.rpc('deactivate_missing_market_stocks', { p_exchange: 'NSE', p_symbols: rows.map((row) => row.symbol), p_kind: 'ETF' });
      if (error) throw new Error(error.message);
    }
    etfs = rows.length;
  } catch (caught) {
    console.error('ETF list was not updated:', caught);
  }

  const sources = await Promise.allSettled([fetchNse(), fetchBse()]);
  const stocks = sources.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  const sourceFailures = sources.flatMap((result, index) => result.status === 'rejected' ? [index === 0 ? 'NSE' : 'BSE'] : []);
  if (stocks.length < 100) {
    console.error('Stock universe sync failed or returned too few rows', sourceFailures);
    return response(502, { error: 'Exchange stock listing sources were unavailable', failedSources: sourceFailures });
  }

  const grouped = new Map<'NSE' | 'BSE', StockRow[]>();
  for (const stock of stocks) grouped.set(stock.exchange, [...(grouped.get(stock.exchange) ?? []), stock]);
  const counts: Record<string, number> = {};
  for (const [exchange, rows] of grouped) {
    for (let index = 0; index < rows.length; index += 500) {
      const { error } = await supabase.from('market_stock_universe').upsert(rows.slice(index, index + 500), { onConflict: 'exchange,symbol' });
      if (error) {
        console.error(`${exchange} stock listing upsert failed`, error.message);
        return response(500, { error: `Unable to save ${exchange} stock listings` });
      }
    }
    if (rows.length < MIN_ROWS_FOR_RECONCILE[exchange]) {
      console.error(`${exchange} returned ${rows.length} rows; skipping reconciliation to keep existing listings active`);
      sourceFailures.push(exchange);
      counts[exchange] = rows.length;
      continue;
    }
    const { error: reconcileError } = await supabase.rpc('deactivate_missing_market_stocks', {
      p_exchange: exchange,
      p_symbols: rows.map((stock) => stock.symbol),
      p_kind: 'Stock',
    });
    if (reconcileError) {
      console.error(`${exchange} stock listing reconciliation failed`, reconcileError.message);
      return response(500, { error: `Unable to reconcile ${exchange} stock listings` });
    }
    const { error: runError } = await supabase.from('market_stock_sync_runs').insert({ source: exchange, records_upserted: rows.length });
    if (runError) console.error(`${exchange} sync audit write failed`, runError.message);
    counts[exchange] = rows.length;
  }
  return response(200, { counts, funds, etfs, failedSources: sourceFailures, syncedAt: new Date().toISOString() });
});

