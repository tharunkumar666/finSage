-- Auth creates users without browser JWT claims. Keep signup activity writes
-- inside the trusted trigger instead of calling the caller-bound RPC.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, email)
  VALUES (new.id, new.raw_user_meta_data->>'name', new.email);

  INSERT INTO public.user_preferences (user_id)
  VALUES (new.id);

  INSERT INTO public.notification_preferences (user_id)
  VALUES (new.id);

  INSERT INTO public.activity_history (user_id, action, description, category, metadata)
  VALUES (
    new.id,
    'user_signup',
    'User account created',
    'authentication',
    jsonb_build_object('email', new.email)
  );

  RETURN new;
END;
$$;
