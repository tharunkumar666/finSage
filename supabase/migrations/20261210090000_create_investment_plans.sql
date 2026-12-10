CREATE TABLE IF NOT EXISTS public.investment_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  frequency TEXT NOT NULL CHECK (frequency IN ('monthly', 'onetime')),
  risk_profile TEXT NOT NULL CHECK (risk_profile IN ('Conservative', 'Moderate', 'Aggressive')),
  selected_options JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.investment_plans
  DROP CONSTRAINT IF EXISTS investment_plans_selected_options_check;

ALTER TABLE public.investment_plans
  ADD CONSTRAINT investment_plans_selected_options_nonempty_array
  CHECK (
    CASE
      WHEN jsonb_typeof(selected_options) = 'array' THEN jsonb_array_length(selected_options) > 0
      ELSE FALSE
    END
  );

ALTER TABLE public.investment_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own investment plans" ON public.investment_plans;
CREATE POLICY "Users can view their own investment plans"
  ON public.investment_plans FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own investment plans" ON public.investment_plans;
CREATE POLICY "Users can create their own investment plans"
  ON public.investment_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON public.investment_plans TO authenticated;
