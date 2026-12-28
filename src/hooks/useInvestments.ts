import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  fetchInvestments, fetchDailyValues, fetchSoldInvestments, fetchTrades, createInvestment, updateInvestment, deleteInvestment,
  addTrade, updateTrade, deleteTrade, type TradeInput,
} from '@/services/investments';
import { useAuth } from '@/contexts/AuthContext';
import { msUntilNextPriceRefresh } from '@/lib/priceSchedule';
import type { CreateInvestmentDTO, UpdateInvestmentDTO } from '@/types';

/** Holdings, sold holdings and trades move together: a trade changes its holding's units and buy price. */
function refreshHoldings(queryClient: QueryClient) {
  for (const key of ['investments', 'sold-investments', 'trades']) void queryClient.invalidateQueries({ queryKey: [key] });
}

export function useInvestments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['investments', user?.id],
    queryFn: fetchInvestments,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user),
    // Re-read just after each scheduled price update (12:00 and 00:00 IST), and whenever
    // the tab regains focus after 5 minutes, so totals never sit on an old price.
    refetchInterval: () => msUntilNextPriceRefresh(),
    refetchOnWindowFocus: true,
  });
}

export function useCreateInvestment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: CreateInvestmentDTO) => createInvestment(dto, user!.id),
    onSuccess: () => refreshHoldings(queryClient),
  });
}

export function useUpdateInvestment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateInvestmentDTO) => updateInvestment(dto),
    onSuccess: () => refreshHoldings(queryClient),
  });
}

export function useDeleteInvestment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteInvestment(id),
    onSuccess: () => refreshHoldings(queryClient),
  });
}

/** Saved daily totals for the value chart. A new row lands once a day, at midnight IST. */
export function useDailyValues(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['daily-values', user?.id],
    queryFn: fetchDailyValues,
    staleTime: 30 * 60 * 1000,
    enabled: Boolean(user) && enabled,
    refetchInterval: () => msUntilNextPriceRefresh(),
  });
}

export function useSoldInvestments(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['sold-investments', user?.id],
    queryFn: fetchSoldInvestments,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user) && enabled,
  });
}

export function useTrades(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trades', user?.id],
    queryFn: fetchTrades,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user) && enabled,
  });
}

export function useAddTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TradeInput) => addTrade(input),
    onSuccess: () => refreshHoldings(queryClient),
  });
}

export function useUpdateTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Omit<TradeInput, 'investment_id'> & { id: string }) => updateTrade(id, input),
    onSuccess: () => refreshHoldings(queryClient),
  });
}

export function useDeleteTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTrade(id),
    onSuccess: () => refreshHoldings(queryClient),
  });
}
