-- 1. Account deletion attempts use the per-user rate limiter. Only the allowed names change.
ALTER TABLE public.rate_limits DROP CONSTRAINT IF EXISTS rate_limits_endpoint_check;
ALTER TABLE public.rate_limits ADD CONSTRAINT rate_limits_endpoint_check CHECK (endpoint IN (
  'ai-advisor_per_minute', 'ai-advisor_daily',
  'stock-insights_per_minute', 'stock-insights_daily',
  'financial-data_per_minute', 'financial-data_daily',
  'instrument-search_per_minute', 'instrument-search_daily',
    'delete-account_per_minute', 'delete-account_daily'
));

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_user_id UUID,
  p_endpoint TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_window_start TIMESTAMPTZ;
  v_request_count INTEGER;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'rate limit user mismatch' USING ERRCODE = '42501';
  END IF;

  IF p_endpoint NOT IN (
    'ai-advisor_per_minute', 'ai-advisor_daily',
    'stock-insights_per_minute', 'stock-insights_daily',
    'financial-data_per_minute', 'financial-data_daily',
    'instrument-search_per_minute', 'instrument-search_daily',
    'delete-account_per_minute', 'delete-account_daily'
  ) THEN
    RAISE EXCEPTION 'invalid rate-limit endpoint' USING ERRCODE = '22023';
  END IF;

  IF p_max_requests < 1 OR p_max_requests > 1000
    OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'invalid rate-limit configuration' USING ERRCODE = '22023';
  END IF;

  v_window_start := to_timestamp(
    floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds
  );

  INSERT INTO public.rate_limits AS current_limit (user_id, endpoint, window_start, request_count)
  VALUES (p_user_id, p_endpoint, v_window_start, 1)
  ON CONFLICT (user_id, endpoint, window_start)
  DO UPDATE SET request_count = current_limit.request_count + 1
  RETURNING current_limit.request_count INTO v_request_count;

  DELETE FROM public.rate_limits WHERE window_start < now() - interval '2 days';

  RETURN v_request_count <= p_max_requests;
END;
$$;

-- 2. The payoff order and extra amount each person chose. Owner-only.
CREATE TABLE IF NOT EXISTS public.debt_plans (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  strategy text NOT NULL CHECK (strategy IN ('avalanche', 'snowball')),
  extra_payment numeric NOT NULL DEFAULT 0 CHECK (extra_payment >= 0 AND extra_payment <= 1000000000000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.debt_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage their own debt plan" ON public.debt_plans;
CREATE POLICY "Users manage their own debt plan"
  ON public.debt_plans FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
REVOKE ALL ON public.debt_plans FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.debt_plans TO authenticated;
GRANT ALL ON public.debt_plans TO service_role;

-- 3. Saving a plan is recorded in that day's debt entry. The rest of the function is unchanged.
CREATE OR REPLACE FUNCTION public.record_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- Changes to these alone are not something the person did.
  ignored constant text[] := ARRAY['updated_at', 'theme'];
  max_details constant int := 50;
  was jsonb := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) - ignored END;
  is_now jsonb := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) - ignored END;
  item jsonb := CASE WHEN TG_OP = 'DELETE' THEN was ELSE is_now END;
  owner uuid := (item ->> 'user_id')::uuid;
  label text := COALESCE(left(item ->> 'name', 100), '');
  verb text := CASE TG_OP WHEN 'INSERT' THEN 'Added' WHEN 'DELETE' THEN 'Removed' ELSE 'Updated' END;
  today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  kind text;
  title text;      -- shown when this is the day's only change
  day_title text;  -- shown once there are several
  detail text;
  entry_id uuid;
  list text[];
BEGIN
  -- Only the signed-in owner's own changes: scheduled price updates and account clean-up are not theirs.
  IF auth.uid() IS DISTINCT FROM owner OR was = is_now THEN
    RETURN NULL;
  END IF;

  CASE TG_TABLE_NAME
    WHEN 'investments' THEN
      kind := 'investment'; day_title := 'Investments updated';
      title := 'Investment ' || lower(verb); detail := verb || ' ' || label;
    WHEN 'investment_plans' THEN
      kind := 'investment'; day_title := 'Investments updated';
      title := 'Investment plan ' || CASE TG_OP WHEN 'INSERT' THEN 'saved' ELSE lower(verb) END;
      detail := CASE TG_OP WHEN 'INSERT' THEN 'Saved' ELSE verb END || ' an investment plan';
    WHEN 'debts' THEN
      kind := 'debt'; day_title := 'Debts updated';
      title := 'Debt ' || lower(verb); detail := verb || ' ' || label;
    WHEN 'debt_plans' THEN
      kind := 'debt'; day_title := 'Debts updated';
      title := 'Payoff plan saved'; detail := 'Saved payoff plan';
    WHEN 'financial_goals' THEN
      kind := 'goals'; day_title := 'Goals updated';
      title := 'Goal ' || CASE TG_OP WHEN 'INSERT' THEN 'saved' ELSE lower(verb) END; detail := verb || ' ' || label;
      IF TG_OP = 'UPDATE' AND (was - 'current_amount') = (is_now - 'current_amount')
        AND (is_now ->> 'current_amount')::numeric > COALESCE((was ->> 'current_amount')::numeric, 0) THEN
        IF (is_now ->> 'current_amount')::numeric >= (is_now ->> 'target_amount')::numeric THEN
          title := 'Goal reached'; detail := 'Reached ' || label;
        ELSE
          title := 'Savings added'; detail := 'Added savings to ' || label;
        END IF;
      END IF;
    WHEN 'profiles' THEN
      kind := 'profile'; day_title := 'Profile updated'; title := day_title;
      detail := CASE WHEN (was - 'risk_profile') = (is_now - 'risk_profile') THEN 'Updated risk profile' ELSE 'Updated personal details' END;
    WHEN 'emergency_contacts' THEN
      kind := 'profile'; day_title := 'Profile updated'; title := 'Emergency contact ' || lower(verb);
      detail := verb || ' an emergency contact';
    WHEN 'user_preferences' THEN
      kind := 'settings'; day_title := 'Settings updated'; title := day_title; detail := 'Updated preferences';
    WHEN 'notification_preferences' THEN
      kind := 'settings'; day_title := 'Settings updated'; title := day_title; detail := 'Updated notifications';
    WHEN 'bank_accounts' THEN
      kind := 'account'; day_title := 'Bank accounts updated'; title := 'Bank account ' || lower(verb);
      detail := verb || ' a bank account';
    ELSE RETURN NULL;
  END CASE;

  -- Two changes at the same moment take turns, so neither is lost.
  PERFORM pg_advisory_xact_lock(hashtextextended('activity:' || owner::text, 0));
  SELECT h.id, h.details INTO entry_id, list
  FROM public.activity_history h WHERE h.user_id = owner AND h.category = kind AND h.day = today;

  -- A repeat of the same change moves to the end instead of being listed twice.
  list := array_remove(COALESCE(list, '{}'), detail) || detail;
  list := list[greatest(1, cardinality(list) - max_details + 1):];

  IF entry_id IS NULL THEN
    INSERT INTO public.activity_history (user_id, action, description, category, day, details)
    VALUES (owner, 'daily_' || kind, title, kind, today, list);
  ELSE
    UPDATE public.activity_history
    SET details = list, description = CASE WHEN cardinality(list) > 1 THEN day_title ELSE title END, created_at = now()
    WHERE id = entry_id;
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- History must never stop someone saving their data.
  RAISE WARNING 'activity not recorded for %: %', TG_TABLE_NAME, SQLERRM;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.record_activity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS record_activity ON public.debt_plans;
CREATE TRIGGER record_activity AFTER INSERT OR UPDATE ON public.debt_plans
  FOR EACH ROW EXECUTE FUNCTION public.record_activity();

-- 4. New accounts start with India and rupees. Accounts that never chose a country had the old default, not a choice.
ALTER TABLE public.profiles ALTER COLUMN currency SET DEFAULT 'INR';
ALTER TABLE public.profiles ALTER COLUMN country SET DEFAULT 'India';
UPDATE public.profiles SET currency = 'INR' WHERE currency = 'USD' AND country IS NULL;
UPDATE public.profiles SET country = 'India' WHERE country IS NULL AND currency = 'INR';
