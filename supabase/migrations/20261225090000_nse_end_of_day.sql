-- End-of-day NSE figures. One server job reads NSE slowly and saves the results; people only read what is saved.

-- 1. Pace, daily cap, back-off and the on/off switch. Starts switched off.
CREATE TABLE IF NOT EXISTS public.nse_feed_state (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT false,
  next_allowed_at timestamptz NOT NULL DEFAULT now(),
  failures integer NOT NULL DEFAULT 0,
  calls_day date NOT NULL DEFAULT current_date,
  calls_today integer NOT NULL DEFAULT 0,
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz
);
INSERT INTO public.nse_feed_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Working copy for each stock someone holds, and for the Nifty 50. Server only.
CREATE TABLE IF NOT EXISTS public.nse_stocks (
  symbol text PRIMARY KEY,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  days jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. What the app shows: one row per stock, and MARKET.
CREATE TABLE IF NOT EXISTS public.nse_snapshots (
  key text PRIMARY KEY,
  as_of date,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.nse_feed_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nse_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nse_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nse_feed_state, public.nse_stocks, public.nse_snapshots FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.nse_feed_state, public.nse_stocks, public.nse_snapshots TO service_role;
GRANT SELECT ON public.nse_snapshots TO authenticated;

-- A stock's row is visible only to people who hold it, so the table never reveals what others own.
DROP POLICY IF EXISTS "People read the market view and stocks they hold" ON public.nse_snapshots;
CREATE POLICY "People read the market view and stocks they hold"
  ON public.nse_snapshots FOR SELECT TO authenticated
  USING (key = 'MARKET' OR EXISTS (
    SELECT 1 FROM public.investments i
    WHERE i.user_id = (SELECT auth.uid()) AND upper(trim(i.symbol)) = nse_snapshots.key || '.NS'
  ));

-- Takes the single request slot before a call is made, so overlapping runs can never send two at once.
CREATE OR REPLACE FUNCTION public.claim_nse_request()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  UPDATE public.nse_feed_state SET
    next_allowed_at = now() + interval '45 seconds',
    calls_today = CASE WHEN calls_day = v_today THEN calls_today + 1 ELSE 1 END,
    calls_day = v_today
  WHERE id = 1 AND enabled AND next_allowed_at <= now()
    AND (calls_day <> v_today OR calls_today < 200);
  RETURN FOUND;
END;
$$;

-- After a refusal, waits 1 hour, then 2, 4… up to 24, or longer when NSE asks for longer (7 days at most).
CREATE OR REPLACE FUNCTION public.finish_nse_request(p_error text DEFAULT NULL, p_retry_after_seconds integer DEFAULT 0)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.nse_feed_state SET
    failures = CASE WHEN p_error IS NULL THEN 0 ELSE failures + 1 END,
    last_success_at = CASE WHEN p_error IS NULL THEN now() ELSE last_success_at END,
    last_error = CASE WHEN p_error IS NULL THEN last_error ELSE left(p_error, 200) END,
    last_error_at = CASE WHEN p_error IS NULL THEN last_error_at ELSE now() END,
    next_allowed_at = CASE WHEN p_error IS NULL THEN next_allowed_at ELSE now() + GREATEST(
      make_interval(hours => LEAST(24, power(2, LEAST(failures, 5))::integer)),
      make_interval(secs => LEAST(604800, GREATEST(0, COALESCE(p_retry_after_seconds, 0))))
    ) END
  WHERE id = 1;
$$;

REVOKE ALL ON FUNCTION public.claim_nse_request() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_nse_request(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_nse_request() TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_nse_request(text, integer) TO service_role;
