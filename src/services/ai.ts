import { supabase } from '@/integrations/supabase/client';
import type { AIAdvisorRequest, AIAdvisorResponse, InstrumentQuote, StockInsightsRequest, StockInsightsResponse } from '@/types';
import type { Instrument as FoundInstrument, ListedStock } from '../../supabase/functions/_shared/instruments';

export async function getAIAdvice(request: AIAdvisorRequest): Promise<AIAdvisorResponse> {
  const { data, error } = await supabase.functions.invoke('ai-advisor', { body: request });

  if (error) throw new Error(await getFunctionErrorMessage(error));
  return data as AIAdvisorResponse;
}

export async function getStockInsights(request: StockInsightsRequest): Promise<StockInsightsResponse> {
  const { data, error } = await supabase.functions.invoke('stock-insights', { body: request });

  if (error) throw new Error(await getFunctionErrorMessage(error));
  return data as StockInsightsResponse;
}

export interface OwnMatches { listed: ListedStock[]; funds: FoundInstrument[] }

/** NSE and BSE shares and Indian mutual funds from our own lists, read straight from the database. */
export async function searchOwnLists(query: string, signal: AbortSignal): Promise<OwnMatches> {
  const [listed, funds] = await Promise.all([
    supabase.rpc('search_listed_stocks', { p_query: query }).abortSignal(signal),
    supabase.rpc('search_mutual_funds', { p_query: query }).abortSignal(signal),
  ]);
  if (listed.error && funds.error) throw new Error('Search is unavailable. Try again shortly.');
  return {
    listed: listed.data ?? [],
    funds: (funds.data ?? []).map((fund) => ({ symbol: `MF:${fund.code}`, name: fund.name, exchange: 'India', type: 'Mutual fund' })),
  };
}

/** ETFs and shares listed abroad, from Yahoo Finance. Slower, so the list shows our own matches first. */
export async function searchWeb(query: string, signal: AbortSignal): Promise<FoundInstrument[]> {
  const { data, error } = await supabase.functions.invoke('instrument-search', { body: { query, only: 'web' }, signal });

  if (error) throw new Error(await getFunctionErrorMessage(error));
  return data.results as FoundInstrument[];
}

export async function getInstrumentQuote(symbol: string): Promise<InstrumentQuote> {
  const { data, error } = await supabase.functions.invoke('instrument-search', { body: { symbol } });

  if (error) throw new Error(await getFunctionErrorMessage(error));
  return data as InstrumentQuote;
}

export async function getFunctionErrorMessage(error: Error & { context?: unknown }): Promise<string> {
  if (error.context instanceof Response) {
    try {
      const body = await error.context.clone().json();
      if (typeof body?.error === 'string') return body.error;
    } catch {
      // Keep the Supabase error message when the function did not return JSON.
    }
  }
  return error.message;
}

export async function getFinancialData(symbol: string, period?: string, interval?: string) {
  const { data, error } = await supabase.functions.invoke('financial-data', {
    body: { symbol, period, interval },
  });

  if (error) throw new Error(error.message);
  return data;
}

