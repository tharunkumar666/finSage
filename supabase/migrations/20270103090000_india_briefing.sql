-- The briefing has two views: world (row 1, as before) and India (row 2).
-- market-news-ingest writes both; signed-in people read them as before.
ALTER TABLE public.market_news_digest DROP CONSTRAINT IF EXISTS market_news_digest_id_check;
ALTER TABLE public.market_news_digest ADD CONSTRAINT market_news_digest_id_check CHECK (id IN (1, 2));
COMMENT ON COLUMN public.market_news_digest.id IS '1: world briefing, 2: India briefing';
