-- Refreshes holding prices at 12:00 and 00:00 IST. pg_cron runs in UTC: 06:30 and 18:30 UTC.
-- Requires the existing finsage_project_url, finsage_publishable_key and
-- finsage_news_ingest_secret Vault secrets created for market-news.sql.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

SELECT cron.schedule(
  'finsage-portfolio-prices-ist-noon-midnight',
  '30 6,18 * * *',
  $$
  WITH credentials AS (
    SELECT
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_project_url') AS project_url,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_publishable_key') AS publishable_key,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_news_ingest_secret') AS ingest_secret,
      floor(extract(epoch FROM clock_timestamp()))::bigint::text AS request_timestamp
  )
  SELECT net.http_post(
    url := credentials.project_url || '/functions/v1/portfolio-price-refresh',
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

