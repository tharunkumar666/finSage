-- Reads NSE end-of-day figures, one request a minute at most, 19:30 to 23:29 IST on weekdays (14:00 to 17:59 UTC).
-- Does nothing while nse_feed_state.enabled is false. Needs the same Vault secrets as market-news.sql.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

SELECT cron.schedule(
  'finsage-nse-end-of-day',
  '* 14-17 * * 1-5',
  $$
  WITH credentials AS (
    SELECT
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_project_url') AS project_url,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_publishable_key') AS publishable_key,
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'finsage_news_ingest_secret') AS ingest_secret,
      floor(extract(epoch FROM clock_timestamp()))::bigint::text AS request_timestamp
  )
  SELECT net.http_post(
    url := credentials.project_url || '/functions/v1/nse-refresh',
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
    timeout_milliseconds := 60000
  ) FROM credentials;
  $$
);

