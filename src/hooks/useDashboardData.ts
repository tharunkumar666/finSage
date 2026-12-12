import { useInvestments } from './useInvestments';
import { useDebts } from './useDebts';
import { useGoals } from './useGoals';
import type { DashboardData } from '@/types';

export function useDashboardData() {
  const investments = useInvestments();
  const debts = useDebts();
  const goals = useGoals();
  const isLoading = investments.isLoading || debts.isLoading || goals.isLoading;
  const error = investments.error || debts.error || goals.error;

  const data: DashboardData | undefined =
    !isLoading && !error
      ? {
          investments: investments.data ?? [],
          debts: debts.data ?? [],
          goals: goals.data ?? [],
        }
      : undefined;

  return { data, isLoading, error };
}

