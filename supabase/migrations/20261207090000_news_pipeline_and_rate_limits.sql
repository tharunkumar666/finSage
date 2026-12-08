CREATE TABLE public.rate_limits (
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL CHECK (endpoint IN (
    'ai-advisor_per_minute', 'ai-advisor_daily',
    'stock-insights_per_minute', 'stock-insights_daily',
    'financial-data_per_minute', 'financial-data_daily'
  )),
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count > 0),
  PRIMARY KEY (user_id, endpoint, window_start)
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX rate_limits_window_start_idx ON public.rate_limits (window_start);
REVOKE ALL ON public.rate_limits FROM anon, authenticated;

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
    'financial-data_per_minute', 'financial-data_daily'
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

REVOKE ALL ON FUNCTION public.check_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(UUID, TEXT, INTEGER, INTEGER) TO authenticated;

CREATE TABLE public.market_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('google_news', 'yahoo_finance')),
  symbol TEXT,
  title TEXT NOT NULL,
  publisher TEXT,
  article_url TEXT NOT NULL UNIQUE,
  published_at TIMESTAMPTZ,
  summary TEXT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX market_news_published_at_idx ON public.market_news (published_at DESC NULLS LAST);
CREATE INDEX market_news_fetched_at_idx ON public.market_news (fetched_at);
ALTER TABLE public.market_news ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read market news"
  ON public.market_news FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.market_news FROM anon, authenticated;
GRANT SELECT ON public.market_news TO authenticated;

CREATE TABLE public.market_news_digest (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  summary TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.market_news_digest ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read the latest market digest"
  ON public.market_news_digest FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.market_news_digest FROM anon, authenticated;
GRANT SELECT ON public.market_news_digest TO authenticated;

CREATE TABLE public.system_rate_limits (
  endpoint TEXT NOT NULL CHECK (endpoint IN ('market-news-ingest_30m', 'market-news-ingest_daily')),
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count > 0),
  PRIMARY KEY (endpoint, window_start)
);
ALTER TABLE public.system_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX system_rate_limits_window_start_idx ON public.system_rate_limits (window_start);
REVOKE ALL ON public.system_rate_limits FROM anon, authenticated;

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
  IF p_endpoint NOT IN ('market-news-ingest_30m', 'market-news-ingest_daily') THEN
    RAISE EXCEPTION 'invalid system rate-limit endpoint' USING ERRCODE = '22023';
  END IF;

  IF (p_endpoint = 'market-news-ingest_30m' AND (p_max_requests <> 1 OR p_window_seconds <> 1800))
    OR (p_endpoint = 'market-news-ingest_daily' AND (p_max_requests <> 48 OR p_window_seconds <> 86400)) THEN
    RAISE EXCEPTION 'invalid system rate-limit configuration' USING ERRCODE = '22023';
  END IF;

  v_window_start := to_timestamp(
    floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds
  );

  INSERT INTO public.system_rate_limits AS current_limit (endpoint, window_start, request_count)
  VALUES (p_endpoint, v_window_start, 1)
  ON CONFLICT (endpoint, window_start)
  DO UPDATE SET request_count = current_limit.request_count + 1
  RETURNING current_limit.request_count INTO v_request_count;

  DELETE FROM public.system_rate_limits WHERE window_start < now() - interval '2 days';

  RETURN v_request_count <= p_max_requests;
END;
$$;

REVOKE ALL ON FUNCTION public.check_system_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_system_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
