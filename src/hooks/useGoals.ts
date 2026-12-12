import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchGoals, createGoal, updateGoal, deleteGoal } from '@/services/goals';
import { useAuth } from '@/contexts/AuthContext';
import type { CreateGoalDTO, UpdateGoalDTO } from '@/types';

export function useGoals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['goals', user?.id],
    queryFn: fetchGoals,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user),
  });
}

export function useCreateGoal() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: CreateGoalDTO) => createGoal(dto, user!.id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['goals', user?.id] }); },
  });
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (dto: UpdateGoalDTO) => updateGoal(dto),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['goals', user?.id] }); },
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => deleteGoal(id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['goals', user?.id] }); },
  });
}
