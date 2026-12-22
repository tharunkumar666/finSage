-- 1. Alerts shown in the app. The database writes them; people can read their own and mark them read.
CREATE TABLE IF NOT EXISTS public.alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('price', 'debt_due')),
  item text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Stops the same reminder being written twice.
  once_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  UNIQUE (user_id, once_key)
);
CREATE INDEX IF NOT EXISTS alerts_user_created_idx ON public.alerts (user_id, created_at DESC);
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own alerts" ON public.alerts;
DROP POLICY IF EXISTS "Users can mark their own alerts read" ON public.alerts;
CREATE POLICY "Users can view their own alerts" ON public.alerts FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can mark their own alerts read" ON public.alerts FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
REVOKE ALL ON public.alerts FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, user_id, kind, item, data, created_at, read_at), UPDATE (read_at) ON public.alerts TO authenticated;
GRANT ALL ON public.alerts TO service_role;

-- 2. Price alerts: a move of 5% or more since the last alert, or since tracking began.
ALTER TABLE public.investments ADD COLUMN IF NOT EXISTS alert_base_price numeric;

CREATE OR REPLACE FUNCTION public.alert_on_price_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  base numeric := COALESCE(NULLIF(NEW.alert_base_price, 0), NULLIF(OLD.current_price, 0));
BEGIN
  -- The owner typed this price or chose another investment: start counting from here, without an alert.
  IF auth.uid() IS NOT NULL OR NEW.symbol IS DISTINCT FROM OLD.symbol THEN
    NEW.alert_base_price := NEW.current_price;
    RETURN NEW;
  END IF;
  IF base IS NULL OR NEW.current_price IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.alert_base_price := base;
  IF abs(NEW.current_price / base - 1) >= 0.05 THEN
    IF COALESCE((SELECT p.investment_changes FROM public.notification_preferences p WHERE p.user_id = NEW.user_id), true) THEN
      INSERT INTO public.alerts (user_id, kind, item, data)
      VALUES (NEW.user_id, 'price', left(NEW.name, 100), jsonb_build_object('from', base, 'to', NEW.current_price));
    END IF;
    NEW.alert_base_price := NEW.current_price;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- An alert must never stop a price being saved.
  RAISE WARNING 'price alert not recorded: %', SQLERRM;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.alert_on_price_change() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS alert_on_price_change ON public.investments;
CREATE TRIGGER alert_on_price_change BEFORE UPDATE OF current_price, symbol ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.alert_on_price_change();

-- 3. Payment reminders: from three days before the payment day each month.
ALTER TABLE public.debts ADD COLUMN IF NOT EXISTS due_day smallint CHECK (due_day BETWEEN 1 AND 31);

CREATE OR REPLACE FUNCTION public.create_debt_reminders(p_today date DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  written integer;
BEGIN
  INSERT INTO public.alerts (user_id, kind, item, data, once_key)
  SELECT d.user_id, 'debt_due', left(d.name, 100),
    jsonb_build_object('due', due.on_day, 'minimum', d.minimum_payment), 'debt:' || d.id || ':' || due.on_day
  FROM public.debts d
  -- A payment day of 31 falls on the last day of shorter months.
  CROSS JOIN LATERAL (
    SELECT min(c.on_day) AS on_day FROM (
      SELECT LEAST(m.first + d.due_day - 1, (m.first + interval '1 month')::date - 1) AS on_day
      FROM (VALUES (date_trunc('month', p_today)::date), ((date_trunc('month', p_today) + interval '1 month')::date)) AS m(first)
    ) c WHERE c.on_day >= p_today
  ) due
  WHERE d.due_day IS NOT NULL AND d.balance > 0 AND due.on_day - p_today <= 3
    AND COALESCE((SELECT p.debt_reminders FROM public.notification_preferences p WHERE p.user_id = d.user_id), true)
  ON CONFLICT (user_id, once_key) DO NOTHING;
  GET DIAGNOSTICS written = ROW_COUNT;

  DELETE FROM public.alerts WHERE created_at < now() - interval '90 days';
  -- Contact messages are kept for one year.
  DELETE FROM public.contact_messages WHERE created_at < now() - interval '1 year';
  RETURN written;
END;
$$;
REVOKE ALL ON FUNCTION public.create_debt_reminders(date) FROM PUBLIC, anon, authenticated;

-- 4. Messages from the Contact form. Only the server can read or write them.
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  category text NOT NULL CHECK (char_length(category) <= 40),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 150),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  emailed_at timestamptz
);
CREATE INDEX IF NOT EXISTS contact_messages_created_idx ON public.contact_messages (created_at DESC);
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contact_messages FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.contact_messages TO service_role;

-- 5. Sharing the risk profile with AI is a choice, so it starts off. Nobody had chosen the old default.
ALTER TABLE public.user_preferences ALTER COLUMN privacy_allow_data_collection SET DEFAULT false;
UPDATE public.user_preferences SET privacy_allow_data_collection = false WHERE privacy_allow_data_collection;
