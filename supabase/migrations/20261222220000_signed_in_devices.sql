-- Signed-in devices, read from Supabase's own session records. IP addresses are never returned.
CREATE OR REPLACE FUNCTION public.list_my_sessions()
RETURNS TABLE (id uuid, signed_in_at timestamptz, last_active timestamptz, user_agent text, is_current boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.created_at, GREATEST(s.updated_at, s.created_at), left(s.user_agent, 300),
    COALESCE(s.id::text = auth.jwt() ->> 'session_id', false)
  FROM auth.sessions s
  WHERE s.user_id = auth.uid() AND (s.not_after IS NULL OR s.not_after > now())
  ORDER BY 5 DESC, 3 DESC
  LIMIT 50;
$$;

-- Signs out one other device of the caller. Its refresh tokens go with it, so it cannot renew its sign-in.
CREATE OR REPLACE FUNCTION public.end_my_session(p_session_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_session_id::text = auth.jwt() ->> 'session_id' THEN
    RAISE EXCEPTION 'Use Sign out for this device' USING ERRCODE = '22023';
  END IF;
  DELETE FROM auth.sessions s WHERE s.id = p_session_id AND s.user_id = auth.uid();
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  INSERT INTO public.activity_history (user_id, action, description, category)
  VALUES (auth.uid(), 'session_ended', 'Signed out another device', 'authentication');
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.list_my_sessions() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.end_my_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_sessions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_my_session(uuid) TO authenticated;
