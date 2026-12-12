-- Tables the app already queries (ProfileCompletion, Settings) but no migration
-- ever created: emergency_contacts, bank_accounts, login_sessions.
-- Owner-only RLS on all three. Bank accounts keep only the last four digits,
-- and users cannot mark their own account verified. Login sessions are written
-- only by trusted server code, so users may read them but never write them.
-- Safe to re-run.

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Emergency contacts -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  relationship text NOT NULL CHECK (char_length(relationship) BETWEEN 1 AND 50),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 5 AND 25),
  email text CHECK (email IS NULL OR char_length(email) <= 254),
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emergency_contacts_user_id_idx ON public.emergency_contacts (user_id);

ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage their own emergency contacts" ON public.emergency_contacts;
CREATE POLICY "Users manage their own emergency contacts"
  ON public.emergency_contacts FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.emergency_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_contacts TO authenticated;
GRANT ALL ON public.emergency_contacts TO service_role;

DROP TRIGGER IF EXISTS update_emergency_contacts_updated_at ON public.emergency_contacts;
CREATE TRIGGER update_emergency_contacts_updated_at
  BEFORE UPDATE ON public.emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Bank accounts (last four digits only) ------------------------------------
CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bank_name text NOT NULL CHECK (char_length(bank_name) BETWEEN 1 AND 100),
  account_type text NOT NULL CHECK (char_length(account_type) BETWEEN 1 AND 30),
  account_number_last_four text NOT NULL CHECK (account_number_last_four ~ '^[0-9]{4}$'),
  is_primary boolean NOT NULL DEFAULT false,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bank_accounts_user_id_idx ON public.bank_accounts (user_id);

ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage their own bank accounts" ON public.bank_accounts;
CREATE POLICY "Users manage their own bank accounts"
  ON public.bank_accounts FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Column grants keep is_verified out of the user's reach.
REVOKE ALL ON public.bank_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.bank_accounts TO authenticated;
GRANT INSERT (user_id, bank_name, account_type, account_number_last_four, is_primary) ON public.bank_accounts TO authenticated;
GRANT UPDATE (bank_name, account_type, account_number_last_four, is_primary) ON public.bank_accounts TO authenticated;
GRANT ALL ON public.bank_accounts TO service_role;

DROP TRIGGER IF EXISTS update_bank_accounts_updated_at ON public.bank_accounts;
CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON public.bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Login sessions (read-only for users) -------------------------------------
CREATE TABLE IF NOT EXISTS public.login_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_info text,
  ip_address text,
  location text,
  is_current boolean NOT NULL DEFAULT false,
  last_active timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_sessions_user_created_idx ON public.login_sessions (user_id, created_at DESC);

ALTER TABLE public.login_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read their own login sessions" ON public.login_sessions;
CREATE POLICY "Users read their own login sessions"
  ON public.login_sessions FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.login_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.login_sessions TO authenticated;
GRANT ALL ON public.login_sessions TO service_role;
