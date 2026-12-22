-- Lets the instrument-search function use the per-user rate limiter. Only the allowed names change.
ALTER TABLE public.rate_limits DROP CONSTRAINT IF EXISTS rate_limits_endpoint_check;
ALTER TABLE public.rate_limits ADD CONSTRAINT rate_limits_endpoint_check CHECK (endpoint IN (
  'ai-advisor_per_minute', 'ai-advisor_daily',
  'stock-insights_per_minute', 'stock-insights_daily',
  'financial-data_per_minute', 'financial-data_daily',
  'instrument-search_per_minute', 'instrument-search_daily'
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
    'instrument-search_per_minute', 'instrument-search_daily'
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
