-- Activity history is written by the database when something really changes.
-- The browser can only report a few sign-in and account events, by name; the wording is fixed here.

CREATE OR REPLACE FUNCTION public.record_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- Changes to these alone are not something the person did.
  ignored constant text[] := ARRAY['updated_at', 'theme'];
  was jsonb := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) - ignored END;
  is_now jsonb := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) - ignored END;
  item jsonb := CASE WHEN TG_OP = 'DELETE' THEN was ELSE is_now END;
  owner uuid := (item ->> 'user_id')::uuid;
  label text := left(item ->> 'name', 100);
  verb text := CASE TG_OP WHEN 'INSERT' THEN 'Added' WHEN 'DELETE' THEN 'Removed' ELSE 'Updated' END;
  what text;
  kind text;
BEGIN
  -- Only the signed-in owner's own changes: scheduled price updates and account clean-up are not theirs.
  IF auth.uid() IS DISTINCT FROM owner OR was = is_now THEN
    RETURN NULL;
  END IF;

  CASE TG_TABLE_NAME
    WHEN 'investments' THEN kind := 'investment'; what := verb || ' investment: ' || label;
    WHEN 'debts' THEN kind := 'debt'; what := verb || ' debt: ' || label;
    WHEN 'financial_goals' THEN
      kind := 'goals';
      what := verb || ' goal: ' || label;
      IF TG_OP = 'UPDATE' AND (was - 'current_amount') = (is_now - 'current_amount')
        AND (is_now ->> 'current_amount')::numeric > COALESCE((was ->> 'current_amount')::numeric, 0) THEN
        what := CASE WHEN (is_now ->> 'current_amount')::numeric >= (is_now ->> 'target_amount')::numeric
          THEN 'Reached goal: ' ELSE 'Added savings to goal: ' END || label;
      END IF;
    WHEN 'investment_plans' THEN kind := 'investment'; what := verb || ' an investment plan';
    WHEN 'profiles' THEN
      kind := 'profile';
      what := CASE WHEN (was - 'risk_profile') = (is_now - 'risk_profile') THEN 'Updated risk profile' ELSE 'Updated profile' END;
    WHEN 'user_preferences' THEN kind := 'settings'; what := 'Updated preferences';
    WHEN 'notification_preferences' THEN kind := 'settings'; what := 'Updated notification settings';
    WHEN 'emergency_contacts' THEN kind := 'profile'; what := verb || ' an emergency contact';
    WHEN 'bank_accounts' THEN kind := 'account'; what := verb || ' a bank account';
    ELSE RETURN NULL;
  END CASE;

  INSERT INTO public.activity_history (user_id, action, description, category)
  VALUES (owner, TG_TABLE_NAME || '_' || lower(TG_OP), COALESCE(what, verb), kind);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- History must never stop someone saving their data.
  RAISE WARNING 'activity not recorded for %: %', TG_TABLE_NAME, SQLERRM;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.record_activity() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['investments', 'debts', 'financial_goals', 'investment_plans', 'emergency_contacts', 'bank_accounts'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS record_activity ON public.%I', name);
    EXECUTE format('CREATE TRIGGER record_activity AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_activity()', name);
  END LOOP;
  -- These rows are created at sign-up, which has its own entry.
  FOREACH name IN ARRAY ARRAY['profiles', 'user_preferences', 'notification_preferences'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS record_activity ON public.%I', name);
    EXECUTE format('CREATE TRIGGER record_activity AFTER UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_activity()', name);
  END LOOP;
END;
$$;

-- Same signature as before, so pages opened before this change keep working.
-- p_description, p_category and p_metadata are ignored: a caller cannot choose what history says.
CREATE OR REPLACE FUNCTION public.log_activity(p_user_id uuid, p_action text, p_description text, p_category text, p_metadata jsonb DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  activity_id uuid;
  session text := auth.jwt() ->> 'session_id';
  what text;
  kind text := 'authentication';
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'activity user mismatch' USING ERRCODE = '42501';
  END IF;

  CASE p_action
    WHEN 'user_login' THEN what := 'Logged in';
    WHEN 'user_logout' THEN what := 'Logged out';
    WHEN 'password_changed' THEN what := 'Changed password';
    WHEN 'logout_all_devices' THEN what := 'Logged out of all other devices';
    WHEN 'account_deletion_requested' THEN what := 'Requested account deletion'; kind := 'account';
    ELSE RETURN NULL;
  END CASE;

  -- One at a time per person, so repeated calls cannot slip past the checks below.
  PERFORM pg_advisory_xact_lock(hashtextextended('activity:' || p_user_id::text, 0));
  IF p_action IN ('user_login', 'user_logout') THEN
    -- One of each per real session.
    IF NOT EXISTS (SELECT 1 FROM auth.sessions s WHERE s.id::text = session AND s.user_id = p_user_id)
      OR EXISTS (SELECT 1 FROM public.activity_history a WHERE a.user_id = p_user_id AND a.action = p_action AND a.metadata ->> 'session_id' = session) THEN
      RETURN NULL;
    END IF;
  ELSIF EXISTS (SELECT 1 FROM public.activity_history a WHERE a.user_id = p_user_id AND a.action = p_action AND a.created_at > now() - interval '1 minute') THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.activity_history (user_id, action, description, category, metadata)
  VALUES (p_user_id, p_action, what, kind, jsonb_build_object('session_id', session))
  RETURNING id INTO activity_id;
  RETURN activity_id;
END;
$$;
REVOKE ALL ON FUNCTION public.log_activity(uuid, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_activity(uuid, text, text, text, jsonb) TO authenticated, service_role;

-- Old page-view entries stay in the table but are no longer shown.
DROP POLICY IF EXISTS "Users can view their own activity" ON public.activity_history;
CREATE POLICY "Users can view their own activity" ON public.activity_history FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id AND action NOT IN ('history_viewed', 'profile_completion_viewed'));
