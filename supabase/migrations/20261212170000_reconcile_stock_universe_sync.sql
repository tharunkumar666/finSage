-- Keep Exchange listings accessible to signed-in users and writable only by the sync worker.
GRANT SELECT, INSERT, UPDATE ON public.market_stock_universe TO service_role;
GRANT INSERT ON public.market_stock_sync_runs TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.market_stock_sync_runs_id_seq TO service_role;

CREATE OR REPLACE FUNCTION public.deactivate_missing_market_stocks(p_exchange TEXT, p_symbols TEXT[])
RETURNS INTEGER
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH updated AS (
    UPDATE public.market_stock_universe
    SET active = false, updated_at = now()
    WHERE exchange = p_exchange
      AND active
      AND NOT (symbol = ANY(COALESCE(p_symbols, ARRAY[]::TEXT[])))
    RETURNING 1
  )
  SELECT COUNT(*)::INTEGER FROM updated;
$$;
REVOKE ALL ON FUNCTION public.deactivate_missing_market_stocks(TEXT, TEXT[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deactivate_missing_market_stocks(TEXT, TEXT[]) TO service_role;
