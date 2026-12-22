import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { PayoffStrategy } from '@/lib/payoffPlan';

export interface DebtPlan { strategy: PayoffStrategy; extraPayment: number }
export interface SavedDebtPlan extends DebtPlan { savedAt: string }

/** The payoff order and extra amount the user chose. The schedule itself is worked out from today's balances. */
export function useDebtPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['debt-plan', user?.id];

  const saved = useQuery({
    queryKey,
    queryFn: async (): Promise<SavedDebtPlan | null> => {
      const { data, error } = await supabase.from('debt_plans').select('strategy, extra_payment, updated_at').maybeSingle();
      if (error) throw new Error(error.message);
      return data && { strategy: data.strategy as PayoffStrategy, extraPayment: Number(data.extra_payment), savedAt: data.updated_at };
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
    enabled: Boolean(user),
  });

  const save = useMutation({
    mutationFn: async (plan: DebtPlan): Promise<SavedDebtPlan> => {
      const updated_at = new Date().toISOString();
      const { error } = await supabase
        .from('debt_plans')
        .upsert({ user_id: user!.id, strategy: plan.strategy, extra_payment: plan.extraPayment, updated_at }, { onConflict: 'user_id' });
      if (error) throw new Error(error.message);
      return { ...plan, savedAt: updated_at };
    },
    onSuccess: (plan) => { queryClient.setQueryData(queryKey, plan); },
  });

  return { saved, save };
}
