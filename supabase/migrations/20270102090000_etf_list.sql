-- ETFs listed on NSE join our own list, so they show straight away in search and no longer depend on Yahoo.
-- stock-universe-sync reads NSE's ETF list with each run and names every ETF from AMFI's list.
BEGIN;

-- Each row is a share or an ETF. Existing rows are all shares.
ALTER TABLE public.market_stock_universe
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'Stock' CHECK (kind IN ('Stock', 'ETF'));

-- Shares and ETFs come from different NSE files, so each is reconciled only against its own list.
-- Calls without p_kind (the sync job before this change) keep touching shares only.
DROP FUNCTION IF EXISTS public.deactivate_missing_market_stocks(text, text[]);
CREATE FUNCTION public.deactivate_missing_market_stocks(p_exchange text, p_symbols text[], p_kind text DEFAULT 'Stock')
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH updated AS (
    UPDATE public.market_stock_universe
    SET active = false, updated_at = now()
    WHERE exchange = p_exchange
      AND kind = p_kind
      AND active
      AND NOT (symbol = ANY(COALESCE(p_symbols, ARRAY[]::text[])))
    RETURNING 1
  )
  SELECT COUNT(*)::integer FROM updated;
$$;
REVOKE ALL ON FUNCTION public.deactivate_missing_market_stocks(text, text[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deactivate_missing_market_stocks(text, text[], text) TO service_role;

-- Search also returns each match's kind. Names containing "ETF" are still skipped for shares (the BSE list
-- carries ETFs under code names), but not for ETFs, whose AMFI names usually say ETF.
DROP FUNCTION IF EXISTS public.search_listed_stocks(text);
CREATE FUNCTION public.search_listed_stocks(p_query text)
RETURNS TABLE (quote_symbol text, company_name text, exchange text, kind text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH q AS (SELECT lower(trim(left(p_query, 60))) AS text),
  words AS (
    SELECT array_agg('%' || w || '%' ORDER BY length(w) DESC) AS patterns, sum(length(w)) AS letters
    FROM regexp_split_to_table((SELECT text FROM q), '[^a-z0-9&]+') AS w WHERE w <> ''
  ),
  hits AS (
    SELECT DISTINCT ON (coalesce(s.isin, s.exchange || s.symbol))
      s.quote_symbol, s.company_name, s.exchange, s.kind,
      CASE WHEN lower(s.symbol) = (SELECT text FROM q) THEN 0
           WHEN lower(s.symbol) LIKE (SELECT text FROM q) || '%' THEN 1
           WHEN lower(s.company_name) LIKE (SELECT text FROM q) || '%' THEN 2
           ELSE 3 END AS rank
    FROM public.market_stock_universe s
    WHERE s.active AND (SELECT letters FROM words) >= 2
      AND (s.kind = 'ETF' OR s.company_name !~* '(mutual fund|\metf\M)')
      AND (lower(s.symbol) LIKE (SELECT text FROM q) || '%'
           OR (lower(s.company_name) LIKE (SELECT patterns[1] FROM words)
               AND lower(s.company_name) LIKE ALL ((SELECT patterns FROM words)::text[])))
    ORDER BY coalesce(s.isin, s.exchange || s.symbol), (s.exchange = 'NSE') DESC
  )
  SELECT h.quote_symbol, h.company_name, h.exchange, h.kind FROM hits h
  ORDER BY h.rank, (h.exchange = 'NSE') DESC, length(h.company_name), lower(h.company_name)
  LIMIT 4;
$$;
REVOKE ALL ON FUNCTION public.search_listed_stocks(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_listed_stocks(text) TO authenticated, service_role;

COMMIT;
