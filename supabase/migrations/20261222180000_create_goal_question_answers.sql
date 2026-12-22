-- Remembers which goal questions a user has answered, snoozed or switched off.
-- hidden_until NULL means "don't ask again". Owner-only.
CREATE TABLE IF NOT EXISTS public.goal_question_answers (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  question_key text NOT NULL CHECK (question_key ~ '^[a-z-]{1,30}(:[0-9a-f-]{36})?$'),
  hidden_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, question_key)
);

ALTER TABLE public.goal_question_answers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage their own goal question answers" ON public.goal_question_answers;
CREATE POLICY "Users manage their own goal question answers"
  ON public.goal_question_answers FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.goal_question_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.goal_question_answers TO authenticated;
GRANT ALL ON public.goal_question_answers TO service_role;
