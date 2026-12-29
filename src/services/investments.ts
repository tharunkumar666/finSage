import { supabase } from '@/integrations/supabase/client';
import type { Investment, CreateInvestmentDTO, UpdateInvestmentDTO } from '@/types';
import type { DailyValue } from '@/lib/valueHistory';
import type { Trade } from '@/lib/ledger';

/** Holdings with units still held. Fully sold ones are kept for their records; see fetchSoldInvestments. */
export async function fetchInvestments(): Promise<Investment[]> {
  const { data, error } = await supabase
    .from('investments')
    .select('*')
    .gt('shares', 0)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as Investment[];
}

export async function createInvestment(dto: CreateInvestmentDTO, userId: string): Promise<Investment> {
  const { data, error } = await supabase
    .from('investments')
    .insert({ ...dto, user_id: userId })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Investment;
}

export async function updateInvestment(dto: UpdateInvestmentDTO): Promise<Investment> {
  const { id, ...fields } = dto;
  const { data, error } = await supabase
    .from('investments')
    .update(fields)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Investment;
}

export async function deleteInvestment(id: string): Promise<void> {
  const { error } = await supabase
    .from('investments')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

/**
 * The API hands back at most 1000 rows a request, so long lists are read a page at a time.
 * Stops at the first short page.
 */
const PAGE = 1000;
async function readAllPages<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** What the holdings were worth each day, saved by the midnight price refresh. Oldest first. */
export async function fetchDailyValues(): Promise<DailyValue[]> {
  const rows = await readAllPages((from, to) => supabase
    .from('portfolio_daily_snapshots')
    .select('snapshot_date, value_inr, invested_inr')
    .order('snapshot_date', { ascending: true })
    .range(from, to));
  return rows.map((row) => ({ date: row.snapshot_date, value: Number(row.value_inr), invested: Number(row.invested_inr) }));
}

/** Holdings that were sold in full. */
export async function fetchSoldInvestments(): Promise<Investment[]> {
  const { data, error } = await supabase
    .from('investments')
    .select('*')
    .eq('shares', 0)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as Investment[];
}

const tradeColumns = 'id, investment_id, side, trade_date, units, price, charges, note, created_at';
const toTrade = (row: Record<string, unknown>): Trade => ({
  id: String(row.id),
  investment_id: String(row.investment_id),
  side: row.side === 'sell' ? 'sell' : 'buy',
  trade_date: String(row.trade_date),
  units: Number(row.units),
  price: Number(row.price),
  charges: Number(row.charges ?? 0),
  note: (row.note as string | null) ?? null,
  created_at: String(row.created_at),
});

/** Every buy and sell the person has written down, oldest first. */
export async function fetchTrades(): Promise<Trade[]> {
  const rows = await readAllPages((from, to) => supabase
    .from('investment_trades')
    .select(tradeColumns)
    .order('trade_date', { ascending: true })
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .range(from, to));
  return rows.map((row) => toTrade(row as Record<string, unknown>));
}

export interface TradeInput {
  investment_id: string;
  side: Trade['side'];
  trade_date: string;
  units: number;
  price: number;
  charges: number;
  note: string | null;
}

export async function addTrade(input: TradeInput): Promise<Trade> {
  const { data, error } = await supabase.from('investment_trades').insert(input).select(tradeColumns).single();
  if (error) throw new Error(error.message);
  return toTrade(data);
}

export async function updateTrade(id: string, input: Omit<TradeInput, 'investment_id'>): Promise<Trade> {
  const { data, error } = await supabase.from('investment_trades').update(input).eq('id', id).select(tradeColumns).single();
  if (error) throw new Error(error.message);
  return toTrade(data);
}

export async function deleteTrade(id: string): Promise<void> {
  const { error } = await supabase.from('investment_trades').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
