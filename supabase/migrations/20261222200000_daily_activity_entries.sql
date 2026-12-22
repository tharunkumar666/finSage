-- One history entry per area (investments, debts, goals...) per Indian calendar day. Each change is added to its list.

ALTER TABLE public.activity_history ADD COLUMN IF NOT EXISTS day date;
ALTER TABLE public.activity_history ADD COLUMN IF NOT EXISTS details text[] NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX IF NOT EXISTS activity_history_daily_idx ON public.activity_history (user_id, category, day) WHERE day IS NOT NULL;
GRANT SELECT (details) ON public.activity_history TO authenticated;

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
