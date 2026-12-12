import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchDebts, createDebt, updateDebt, deleteDebt } from '@/services/debts';
import { useAuth } from '@/contexts/AuthContext';
import type { CreateDebtDTO, UpdateDebtDTO } from '@/types';

export function useDebts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['debts', user?.id],
    queryFn: fetchDebts,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user),
  });
}

export function useCreateDebt() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: CreateDebtDTO) => createDebt(dto, user!.id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['debts', user?.id] }); },
  });
}

export function useUpdateDebt() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: UpdateDebtDTO) => updateDebt(dto),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['debts', user?.id] }); },
  });
}

export function useDeleteDebt() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => deleteDebt(id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['debts', user?.id] }); },
  });
}
