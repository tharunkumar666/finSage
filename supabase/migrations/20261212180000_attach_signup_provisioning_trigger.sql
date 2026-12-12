-- Provision profile, preference and notification rows for every new auth user.
-- Signup must never fail because of provisioning: existing rows are kept and any
-- error is logged as a warning (the app's upserts create missing rows later).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles (user_id, name, email)
    VALUES (new.id, new.raw_user_meta_data->>'name', new.email)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.notification_preferences (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.activity_history (user_id, action, description, category, metadata)
    VALUES (
      new.id,
      'user_signup',
      'User account created',
      'authentication',
      jsonb_build_object('email', new.email)
    );
  EXCEPTION WHEN others THEN
    RAISE WARNING 'handle_new_user provisioning failed for %: %', new.id, SQLERRM;
  END;

  RETURN new;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill users created while no trigger existed. Never overwrites existing rows.
INSERT INTO public.profiles (user_id, name, email)
SELECT u.id, u.raw_user_meta_data->>'name', u.email
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.user_preferences (user_id)
SELECT u.id FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.notification_preferences (user_id)
SELECT u.id FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;
