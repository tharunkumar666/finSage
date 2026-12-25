import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/** Written by the nse-refresh job (supabase/functions/_shared/nse.ts). Opening a page only reads what is saved. */
export interface StockInsights {
  unavailable?: 'not-listed' | 'price-jump';
  close: number;
  changePercent?: number;
  average50?: number;
  average200?: number;
  volume?: { latest: number; usual: number };
  range?: { high: number; highDate: string; low: number; lowDate: string };
  year?: { from: string; to: string; stock: number; nifty: number };
  events: { date: string; text: string }[];
  reshaped?: boolean;
}

export interface MarketSnapshot {
  date: string;
  indices: { name: string; close: number; change: number }[];
  stocks?: { up: number; down: number };
  vix?: { level: number; change?: number };
  sectors?: { name: string; change: number }[];
  pe?: { now: number; low: number; high: number };
}

export interface StockSnapshot { asOf: string | null; data: StockInsights }

/** "TCS" for "TCS.NS"; null for anything not listed on NSE. */
export const nseKey = (symbol: string): string | null => /^(.+)\.NS$/.exec(symbol.trim().toUpperCase())?.[1] ?? null;

/** "24 Dec 2026", from a plain date. */
export const dayLabel = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function useNseSnapshots() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['nse-snapshots', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('nse_snapshots').select('key, as_of, data');
      if (error) throw error;
      return data;
    },
    enabled: Boolean(user),
    staleTime: 15 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
  const market = data?.find((row) => row.key === 'MARKET')?.data as unknown as MarketSnapshot | undefined;
  const stocks = new Map<string, StockSnapshot>((data ?? []).map((row) => [row.key, { asOf: row.as_of, data: row.data as unknown as StockInsights }]));
  return { market, stocks };
}
