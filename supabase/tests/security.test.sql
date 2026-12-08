CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

BEGIN;
SELECT extensions.plan(11);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

SELECT extensions.ok(
  public.check_rate_limit(auth.uid(), 'ai-advisor_per_minute', 1, 60),
  'the first request in a window is allowed'
);
SELECT extensions.ok(
  NOT public.check_rate_limit(auth.uid(), 'ai-advisor_per_minute', 1, 60),
  'requests over the configured limit are denied'
);
SELECT extensions.ok(
  public.check_rate_limit(auth.uid(), 'ai-advisor_daily', 1, 86400),
  'the first request in a daily window is allowed'
);
SELECT extensions.ok(
  NOT public.check_rate_limit(auth.uid(), 'ai-advisor_daily', 1, 86400),
  'requests over the daily limit are denied'
);
SELECT extensions.throws_ok(
  $$SELECT public.check_rate_limit('22222222-2222-4222-8222-222222222222', 'ai-advisor_per_minute', 1, 60)$$,
  '42501', 'rate limit user mismatch', 'a user cannot consume another user''s quota'
);
SELECT extensions.throws_ok(
  $$SELECT public.check_rate_limit(auth.uid(), 'ai-advisor_per_minute''; DROP TABLE public.market_news; --', 1, 60)$$,
  '22023', 'invalid rate-limit endpoint', 'SQL-shaped endpoint input is rejected as data'
);
SELECT extensions.throws_ok(
  $$SELECT public.check_rate_limit(auth.uid(), 'ai-advisor_per_minute', 1001, 60)$$,
  '22023', 'invalid rate-limit configuration', 'callers cannot inflate their own quota'
);
SELECT extensions.ok(
  to_regclass('public.market_news') IS NOT NULL,
  'the injection-shaped request did not drop the news table'
);

SET LOCAL ROLE service_role;
SELECT extensions.ok(
  public.check_system_rate_limit('market-news-ingest_30m', 1, 1800),
  'the first scheduled ingestion in a window is allowed'
);
SELECT extensions.ok(
  NOT public.check_system_rate_limit('market-news-ingest_30m', 1, 1800),
  'duplicate scheduled ingestion is rate limited'
);
SELECT extensions.throws_ok(
  $$SELECT public.check_system_rate_limit('market-news-ingest_30m''; DROP TABLE public.market_news; --', 1, 1800)$$,
  '22023', 'invalid system rate-limit endpoint', 'SQL-shaped scheduler input is rejected'
);

RESET ROLE;
SELECT * FROM extensions.finish();
ROLLBACK;
