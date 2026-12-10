CREATE TABLE public.market_stock_universe (
  exchange TEXT NOT NULL CHECK (exchange IN ('NSE', 'BSE')),
  symbol TEXT NOT NULL,
  quote_symbol TEXT NOT NULL,
  company_name TEXT NOT NULL,
  isin TEXT,
  security_code TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (exchange, symbol)
);

CREATE INDEX market_stock_universe_name_idx ON public.market_stock_universe (company_name);
CREATE INDEX market_stock_universe_isin_idx ON public.market_stock_universe (isin);
ALTER TABLE public.market_stock_universe ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read listed stocks"
  ON public.market_stock_universe FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.market_stock_universe FROM anon, authenticated;
GRANT SELECT ON public.market_stock_universe TO authenticated;

CREATE TABLE public.market_stock_sync_runs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source TEXT NOT NULL CHECK (source IN ('NSE', 'BSE')),
  records_upserted INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.market_stock_sync_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.market_stock_sync_runs FROM PUBLIC, anon, authenticated;


