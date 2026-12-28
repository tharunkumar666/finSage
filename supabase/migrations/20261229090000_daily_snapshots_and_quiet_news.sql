-- 1. One row per person per day with what their holdings were worth, so a performance chart can be drawn later.
--    Written by portfolio-price-refresh after each run. The 12:00 IST run fills in the day and the 00:00 IST run
--    overwrites it with the day's close, because a run belongs to the IST day that was one hour earlier.
CREATE TABLE IF NOT EXISTS public.portfolio_daily_snapshots (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot_date date NOT NULL,
  value_inr numeric NOT NULL CHECK (value_inr >= 0),
  invested_inr numeric NOT NULL CHECK (invested_inr >= 0),
  holdings integer NOT NULL CHECK (holdings >= 0),
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, snapshot_date)
);
ALTER TABLE public.portfolio_daily_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portfolio_daily_snapshots FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.portfolio_daily_snapshots TO authenticated;
GRANT ALL ON public.portfolio_daily_snapshots TO service_role;
DROP POLICY IF EXISTS "People read their own daily values" ON public.portfolio_daily_snapshots;
CREATE POLICY "People read their own daily values" ON public.portfolio_daily_snapshots
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Totals the same way Reports does: value is shares x current price; invested uses the purchase price,
-- or the current price when none was entered. Safe to run again: the day's row is replaced.
CREATE OR REPLACE FUNCTION public.save_portfolio_snapshots()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  written integer;
  day date := ((now() AT TIME ZONE 'Asia/Kolkata') - interval '1 hour')::date;
BEGIN
  INSERT INTO public.portfolio_daily_snapshots AS s (user_id, snapshot_date, value_inr, invested_inr, holdings, saved_at)
  SELECT i.user_id, day,
         round(sum(i.shares * i.current_price), 2),
         round(sum(i.shares * coalesce(i.purchase_price, i.current_price)), 2),
         count(*), now()
  FROM public.investments i
  GROUP BY i.user_id
  ON CONFLICT (user_id, snapshot_date) DO UPDATE
    SET value_inr = excluded.value_inr, invested_inr = excluded.invested_inr,
        holdings = excluded.holdings, saved_at = excluded.saved_at;
  GET DIAGNOSTICS written = ROW_COUNT;
  RETURN written;
END $$;
REVOKE ALL ON FUNCTION public.save_portfolio_snapshots() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_portfolio_snapshots() TO service_role;

-- 2. The news job remembers which headlines its summary was written from, and asks the AI again only when they change.
ALTER TABLE public.market_news_digest ADD COLUMN IF NOT EXISTS source_hash text;

-- 3. Indian shares are found in our own copy of the NSE and BSE lists (kept fresh by stock-universe-sync),
--    so search still answers when Yahoo is slow or down. One row per company (same ISIN), NSE first.
CREATE OR REPLACE FUNCTION public.search_listed_stocks(p_query text)
RETURNS TABLE (quote_symbol text, company_name text, exchange text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH q AS (SELECT lower(trim(left(p_query, 60))) AS text),
  words AS (
    SELECT array_agg('%' || w || '%') AS patterns, sum(length(w)) AS letters
    FROM regexp_split_to_table((SELECT text FROM q), '[^a-z0-9&]+') AS w WHERE w <> ''
  ),
  hits AS (
    SELECT DISTINCT ON (coalesce(s.isin, s.exchange || s.symbol))
      s.quote_symbol, s.company_name, s.exchange,
      CASE WHEN lower(s.symbol) = q.text THEN 0
           WHEN lower(s.symbol) LIKE q.text || '%' THEN 1
           WHEN lower(s.company_name) LIKE q.text || '%' THEN 2
           ELSE 3 END AS rank
    FROM public.market_stock_universe s, q, words
    WHERE s.active AND words.letters >= 2 AND s.company_name !~* '(mutual fund|\metf\M)'  -- ETFs come from Yahoo, with their real names
      AND (lower(s.symbol) LIKE q.text || '%' OR lower(s.company_name) LIKE ALL (words.patterns))
    ORDER BY coalesce(s.isin, s.exchange || s.symbol), (s.exchange = 'NSE') DESC
  )
  SELECT h.quote_symbol, h.company_name, h.exchange FROM hits h
  ORDER BY h.rank, (h.exchange = 'NSE') DESC, length(h.company_name), lower(h.company_name)
  LIMIT 4;
$$;
REVOKE ALL ON FUNCTION public.search_listed_stocks(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_listed_stocks(text) TO authenticated, service_role;
