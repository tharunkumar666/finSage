-- Market news now loads every 15 minutes (96 runs a day). The 30-minute endpoint name stays
-- valid so the previously deployed function keeps working until it is replaced.
ALTER TABLE public.system_rate_limits DROP CONSTRAINT IF EXISTS system_rate_limits_endpoint_check;
ALTER TABLE public.system_rate_limits ADD CONSTRAINT system_rate_limits_endpoint_check
  CHECK (endpoint IN ('market-news-ingest_15m', 'market-news-ingest_30m', 'market-news-ingest_daily'));

CREATE OR REPLACE FUNCTION public.check_system_rate_limit(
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
  IF (p_endpoint, p_max_requests, p_window_seconds) NOT IN (
    ('market-news-ingest_15m', 1, 900),
    ('market-news-ingest_30m', 1, 1800),
    ('market-news-ingest_daily', 48, 86400),
    ('market-news-ingest_daily', 96, 86400)
  ) THEN
    RAISE EXCEPTION 'invalid system rate-limit configuration' USING ERRCODE = '22023';
  END IF;

  v_window_start := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);

  INSERT INTO public.system_rate_limits AS current_limit (endpoint, window_start, request_count)
  VALUES (p_endpoint, v_window_start, 1)
  ON CONFLICT (endpoint, window_start)
  DO UPDATE SET request_count = current_limit.request_count + 1
  RETURNING current_limit.request_count INTO v_request_count;

  DELETE FROM public.system_rate_limits WHERE window_start < now() - interval '2 days';

  RETURN v_request_count <= p_max_requests;
END;
$$;
