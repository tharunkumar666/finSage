import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchInvestments, createInvestment, updateInvestment, deleteInvestment } from '@/services/investments';
import { useAuth } from '@/contexts/AuthContext';
import { msUntilNextPriceRefresh } from '@/lib/priceSchedule';
import type { CreateInvestmentDTO, UpdateInvestmentDTO } from '@/types';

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
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['investments', user?.id] }); },
  });
}

export function useUpdateInvestment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: UpdateInvestmentDTO) => updateInvestment(dto),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['investments', user?.id] }); },
  });
}

export function useDeleteInvestment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => deleteInvestment(id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['investments', user?.id] }); },
  });
}
