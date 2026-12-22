import { supabase } from '@/integrations/supabase/client';
import type { AIAdvisorRequest, AIAdvisorResponse, Instrument, InstrumentQuote, StockInsightsRequest, StockInsightsResponse } from '@/types';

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

export async function searchInstruments(query: string): Promise<Instrument[]> {
  const { data, error } = await supabase.functions.invoke('instrument-search', { body: { query } });

  if (error) throw new Error(await getFunctionErrorMessage(error));
  return data.results as Instrument[];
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

