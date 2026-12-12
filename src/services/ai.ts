import { supabase } from '@/integrations/supabase/client';
import type { AIAdvisorRequest, AIAdvisorResponse, StockInsightsRequest, StockInsightsResponse } from '@/types';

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

async function getFunctionErrorMessage(error: Error & { context?: unknown }): Promise<string> {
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

