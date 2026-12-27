-- Work that was repeated for every visitor is now done once.

-- 1. Look up only the caller's own stocks, instead of testing every saved stock against them. Who can see what is unchanged.
DROP POLICY IF EXISTS "People read the market view and stocks they hold" ON public.nse_snapshots;
CREATE POLICY "People read the market view and stocks they hold"
  ON public.nse_snapshots FOR SELECT TO authenticated
  USING (key = ANY (ARRAY(
    SELECT 'MARKET'
    UNION ALL
    SELECT left(upper(trim(i.symbol)), -3) FROM public.investments i
    WHERE i.user_id = (SELECT auth.uid()) AND upper(trim(i.symbol)) LIKE '%.NS'
  )));

-- 2. The five headlines everyone sees, chosen once by the news job.
ALTER TABLE public.market_news_digest ADD COLUMN IF NOT EXISTS headlines jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 3. Indian mutual funds from AMFI, so a search never has to download the whole file.
CREATE TABLE IF NOT EXISTS public.mutual_funds (
  code text PRIMARY KEY CHECK (code ~ '^\d{1,10}$'),
  name text NOT NULL,
  nav numeric NOT NULL CHECK (nav > 0),
  nav_date text NOT NULL
);
ALTER TABLE public.mutual_funds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mutual_funds FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.mutual_funds TO authenticated;
GRANT ALL ON public.mutual_funds TO service_role;
DROP POLICY IF EXISTS "Signed-in people read fund prices" ON public.mutual_funds;
CREATE POLICY "Signed-in people read fund prices" ON public.mutual_funds FOR SELECT TO authenticated USING (true);

-- Writes only what changed, and drops funds AMFI no longer lists.
CREATE OR REPLACE FUNCTION public.save_mutual_funds(p_funds jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  written integer;
BEGIN
  IF jsonb_array_length(p_funds) < 1000 THEN RAISE EXCEPTION 'incomplete fund list' USING ERRCODE = '22023'; END IF;
  INSERT INTO public.mutual_funds AS f (code, name, nav, nav_date)
  SELECT n.code, n.name, n.nav, n.date FROM jsonb_to_recordset(p_funds) AS n(code text, name text, nav numeric, date text)
  ON CONFLICT (code) DO UPDATE SET name = excluded.name, nav = excluded.nav, nav_date = excluded.nav_date
  WHERE (f.name, f.nav, f.nav_date) IS DISTINCT FROM (excluded.name, excluded.nav, excluded.nav_date);
  GET DIAGNOSTICS written = ROW_COUNT;
  DELETE FROM public.mutual_funds WHERE code NOT IN (SELECT n.code FROM jsonb_to_recordset(p_funds) AS n(code text));
  RETURN written;
END;
$$;
REVOKE ALL ON FUNCTION public.save_mutual_funds(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_mutual_funds(jsonb) TO service_role;

-- Same rules as searchFunds in _shared/amfi.ts: every word must appear; direct and growth plans come first.
CREATE OR REPLACE FUNCTION public.search_mutual_funds(p_query text)
RETURNS TABLE (code text, name text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH words AS (
    SELECT array_agg('%' || w || '%') AS patterns, sum(length(w)) AS letters
    FROM regexp_split_to_table(lower(left(p_query, 60)), '[^a-z0-9]+') AS w WHERE w <> ''
  )
  SELECT f.code, f.name FROM public.mutual_funds f, words
  WHERE words.letters >= 3 AND lower(f.name) LIKE ALL (words.patterns)
  ORDER BY (CASE WHEN f.name ~* 'growth' THEN 0 ELSE 2 END) + (CASE WHEN f.name ~* 'direct' THEN 0 ELSE 1 END), length(f.name), lower(f.name)
  LIMIT 8;
$$;
REVOKE ALL ON FUNCTION public.search_mutual_funds(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_mutual_funds(text) TO authenticated, service_role;
