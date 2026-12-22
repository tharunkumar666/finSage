import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { goalQuestions, type GoalQuestionAnswer } from '@/lib/goalQuestions';
import type { FinancialGoal } from '@/types';

/** Questions to ask now. Empty until saved answers load, so a dismissed question never flashes back. */
export function useGoalQuestions(goals: FinancialGoal[]) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['goal-question-answers', user?.id];
  const { data: answers } = useQuery({
    queryKey,
    queryFn: async (): Promise<GoalQuestionAnswer[]> => {
      const { data, error } = await supabase.from('goal_question_answers').select('question_key, hidden_until');
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user),
  });
  const questions = useMemo(() => (answers ? goalQuestions(goals, answers) : []), [answers, goals]);

  const hide = useMutation({
    mutationFn: async ({ keys, until }: { keys: string[]; until: string | null }) => {
      const updated_at = new Date().toISOString();
      const { error } = await supabase
        .from('goal_question_answers')
        .upsert(keys.map((question_key) => ({ user_id: user!.id, question_key, hidden_until: until, updated_at })), { onConflict: 'user_id,question_key' });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_result, { keys, until }) => {
      queryClient.setQueryData<GoalQuestionAnswer[]>(queryKey, (current = []) => [
        ...current.filter((answer) => !keys.includes(answer.question_key)),
        ...keys.map((question_key) => ({ question_key, hidden_until: until })),
      ]);
    },
  });

  return { questions, hide };
}
