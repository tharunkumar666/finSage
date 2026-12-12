-- Restore the settings tables required by Settings, ThemeContext, and the
-- auth.users provisioning trigger. Safe to re-run on environments where the
-- tables already exist.
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  currency text DEFAULT 'INR',
  language text DEFAULT 'en',
  theme text DEFAULT 'light',
  dashboard_show_calculator boolean DEFAULT true,
  dashboard_show_debt boolean DEFAULT true,
  dashboard_show_investment boolean DEFAULT true,
  dashboard_show_news boolean DEFAULT true,
  privacy_allow_data_collection boolean DEFAULT true,
  privacy_allow_marketing boolean DEFAULT false,
  privacy_show_activity_history boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  market_updates boolean DEFAULT true,
  investment_changes boolean DEFAULT true,
  debt_reminders boolean DEFAULT true,
  newsletters boolean DEFAULT false,
  email_frequency text DEFAULT 'important',
  push_frequency text DEFAULT 'all',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own preferences" ON public.user_preferences;
CREATE POLICY "Users can manage their own preferences"
  ON public.user_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage their own notification preferences" ON public.notification_preferences;
CREATE POLICY "Users can manage their own notification preferences"
  ON public.notification_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
GRANT ALL ON public.notification_preferences TO service_role;
