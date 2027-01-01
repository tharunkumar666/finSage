-- Faster stock and fund search. Matching "contains these words" used to read every row of both lists.
-- Trigram indexes let Postgres jump to the rows that contain the longest typed word, then check the rest.
-- The results and their order are unchanged.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS market_stock_universe_name_trgm_idx
  ON public.market_stock_universe USING gin (lower(company_name) extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS market_stock_universe_symbol_trgm_idx
  ON public.market_stock_universe USING gin (lower(symbol) extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS mutual_funds_name_trgm_idx
  ON public.mutual_funds USING gin (lower(name) extensions.gin_trgm_ops);

-- Same as before, plus one condition an index can answer: the name contains the longest typed word.
CREATE OR REPLACE FUNCTION public.search_listed_stocks(p_query text)
RETURNS TABLE (quote_symbol text, company_name text, exchange text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH q AS (SELECT lower(trim(left(p_query, 60))) AS text),
  words AS (
    SELECT array_agg('%' || w || '%' ORDER BY length(w) DESC) AS patterns, sum(length(w)) AS letters
    FROM regexp_split_to_table((SELECT text FROM q), '[^a-z0-9&]+') AS w WHERE w <> ''
  ),
  hits AS (
    SELECT DISTINCT ON (coalesce(s.isin, s.exchange || s.symbol))
      s.quote_symbol, s.company_name, s.exchange,
      CASE WHEN lower(s.symbol) = (SELECT text FROM q) THEN 0
           WHEN lower(s.symbol) LIKE (SELECT text FROM q) || '%' THEN 1
           WHEN lower(s.company_name) LIKE (SELECT text FROM q) || '%' THEN 2
           ELSE 3 END AS rank
    FROM public.market_stock_universe s
    WHERE s.active AND (SELECT letters FROM words) >= 2 AND s.company_name !~* '(mutual fund|\metf\M)'  -- ETFs come from Yahoo, with their real names
      AND (lower(s.symbol) LIKE (SELECT text FROM q) || '%'
           OR (lower(s.company_name) LIKE (SELECT patterns[1] FROM words)
               AND lower(s.company_name) LIKE ALL ((SELECT patterns FROM words)::text[])))
    ORDER BY coalesce(s.isin, s.exchange || s.symbol), (s.exchange = 'NSE') DESC
  )
  SELECT h.quote_symbol, h.company_name, h.exchange FROM hits h
  ORDER BY h.rank, (h.exchange = 'NSE') DESC, length(h.company_name), lower(h.company_name)
  LIMIT 4;
$$;
REVOKE ALL ON FUNCTION public.search_listed_stocks(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_listed_stocks(text) TO authenticated, service_role;

-- Same rules as searchFunds in _shared/amfi.ts: every word must appear; direct and growth plans come first.
CREATE OR REPLACE FUNCTION public.search_mutual_funds(p_query text)
RETURNS TABLE (code text, name text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH words AS (
    SELECT array_agg('%' || w || '%' ORDER BY length(w) DESC) AS patterns, sum(length(w)) AS letters
    FROM regexp_split_to_table(lower(left(p_query, 60)), '[^a-z0-9]+') AS w WHERE w <> ''
  )
  SELECT f.code, f.name FROM public.mutual_funds f
  WHERE (SELECT letters FROM words) >= 3
    AND lower(f.name) LIKE (SELECT patterns[1] FROM words)
    AND lower(f.name) LIKE ALL ((SELECT patterns FROM words)::text[])
  ORDER BY (CASE WHEN f.name ~* 'growth' THEN 0 ELSE 2 END) + (CASE WHEN f.name ~* 'direct' THEN 0 ELSE 1 END), length(f.name), lower(f.name)
  LIMIT 8;
$$;
REVOKE ALL ON FUNCTION public.search_mutual_funds(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_mutual_funds(text) TO authenticated, service_role;
