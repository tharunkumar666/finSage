-- Internal action codes and metadata are for the server only. Apply after the web app stops asking for them.
REVOKE SELECT ON public.activity_history FROM authenticated;
GRANT SELECT (id, user_id, description, category, created_at) ON public.activity_history TO authenticated;
