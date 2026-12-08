-- Run once in the Supabase SQL editor after setting Edge Function secrets.
-- Replace each placeholder before running. The ingest token must match NEWS_INGEST_SECRET.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

SELECT vault.create_secret('https://<project-ref>.supabase.co', 'finsage_project_url');
SELECT vault.create_secret('<publishable-key>', 'finsage_publishable_key');
SELECT vault.create_secret('<same-random-token-as-NEWS_INGEST_SECRET>', 'finsage_news_ingest_secret');

SELECT cron.schedule(
  'finsage-market-news-30m',
  '*/30 * * * *',
  $$
  WITH credentials AS (
    SELECT
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_project_url') AS project_url,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_publishable_key') AS publishable_key,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_news_ingest_secret') AS ingest_secret,
      floor(extract(epoch FROM clock_timestamp()))::bigint::text AS request_timestamp
  )
  SELECT net.http_post(
    url := credentials.project_url
      || '/functions/v1/market-news-ingest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', credentials.publishable_key,
      'x-news-timestamp', credentials.request_timestamp,
      'x-news-signature', encode(extensions.hmac(
        convert_to(credentials.request_timestamp, 'UTF8'),
        convert_to(credentials.ingest_secret, 'UTF8'),
        'sha256'
      ), 'hex')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) FROM credentials;
  $$
);
