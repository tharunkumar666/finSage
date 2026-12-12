# FinSage

FinSage is a React web app for tracking investments, debts, and financial goals. It includes portfolio and debt tools, calculators, a risk quiz, and AI-assisted market insights for Indian investors.

## Current architecture

```mermaid
flowchart LR
    U[Browser] --> W[React + Vite app]
    W -->|Auth and user data| S[Supabase]
    S --> A[Supabase Auth]
    S --> D[(PostgreSQL with RLS)]
    W -->|Authenticated function calls| E[Supabase Edge Functions]
    E -->|AI requests| O[OpenRouter free model router]
    E -->|Financial prices| Y[Yahoo Finance chart API]
    E -->|News RSS| N[Google News and Yahoo Finance]
    E --> D
```

The browser uses Supabase Auth and the Supabase client. User investment, debt, and goal records are stored in PostgreSQL with row-level security policies. The `ai-advisor`, `stock-insights`, and `financial-data` Edge Functions authenticate requests, validate input, and apply per-user rate limits before calling external services. The `market-news-ingest` Edge Function runs on a 30-minute schedule, ingests fixed India and US market feeds, stores normalized items, and refreshes the latest news brief.

AI requests use OpenRouter's `openrouter/free` router from server-side Edge Functions; the API key is never exposed to the browser. The router selects an available free model, so the model and availability can vary. Market prices and history are requested from Yahoo Finance by the Edge Functions.

## Implemented features

- Dashboard and portfolio tracking
- Investment, debt, and financial goal CRUD
- Risk quiz, calculators, reports, and account settings
- Supabase authentication and protected application routes
- AI advisor and stock insights through Supabase Edge Functions
- OpenRouter market brief generated from Google News and Yahoo Finance RSS headlines
- Scheduled, deduplicated market-news ingestion with read-only access for signed-in users
- Stock price history through Yahoo Finance
- Request validation, authentication, and database-backed rate limits that fail closed

## Profile, dashboard, and AI summary behavior

- The dashboard focuses on portfolio value, net position, debt, holdings, goals, and the market briefing. Recent activity is shown on the Profile page.
- Profile reads support users without an existing profile row and show a retryable error when the database request fails. Saving uses an upsert keyed by `user_id`.
- `supabase/migrations/20261212120000_restore_profiles_table.sql` creates/repairs the profile table, enforces one row per user, and applies own-row RLS policies. It has been applied to production project `Finsagev1`; apply it to other environments before deploying the profile repair there.
- Portfolio learning notes are cached in that user’s browser for up to 24 hours or until manually refreshed. The market digest uses the same 24-hour browser cache and can also be refreshed manually. Browser storage may be unavailable in private/restricted contexts, in which case caching lasts only in the current app session/query cache.
- AI summaries render headings, emphasis, lists, and Markdown tables as readable responsive content. Tables use semantic table markup on wider screens and labeled row cards on phones. AI output is treated as text; raw HTML is not injected.
- The holdings chart uses the theme’s primary color, readable value labels, and exact currency values in its tooltip.

## Not yet implemented

- Premium subscriptions and payment processing: the premium page says Stripe integration is coming soon; there is no Stripe integration in the current source.

## Run locally

Requirements: Node.js 22.6 or later and npm. The regression command uses Node's `--experimental-strip-types` flag.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Start the Vite development server with `npm run dev`.

Deploying the Edge Functions also requires server-side secrets, including `OPENROUTER_API_KEY` for AI features. Do not commit secret values.

## Deploy the news pipeline

1. With Docker running, start the local Supabase stack with `supabase start` and run `supabase test db`. The SQL injection and quota proof is in `supabase/tests/security.test.sql`.
2. Push the tested migrations to the project with `supabase db push`.
3. In Supabase Edge Function secrets, set `OPENROUTER_API_KEY` and a long random `NEWS_INGEST_SECRET`.
4. Deploy the updated functions: `ai-advisor`, `stock-insights`, and `market-news-ingest`. The ingestion function validates a timestamped HMAC signed with `NEWS_INGEST_SECRET` and writes with the server-side Supabase service key.
5. Enable `pg_cron`, `pg_net`, and `supabase_vault`, then run [`supabase/cron/market-news.sql`](supabase/cron/market-news.sql) once in the SQL editor. Replace the placeholders and store the same random token in Vault as `finsage_news_ingest_secret`.

The scheduler collects a fixed starter list of India and US tickers from the Edge Function. Update that list in `market-news-ingest/index.ts` to change coverage. Old RSS rows are pruned after 14 days. The database enforces one ingestion per 30-minute window and 48 per day; existing user-facing AI and market-data functions also use per-user quotas. If the rate-limit database call fails, requests are denied.

RSS feeds contain headlines and links, not full article text. Google News search feeds and Yahoo Finance's symbol feeds can change or become unavailable; failed feeds are skipped and reported in the ingestion result. The OpenRouter free router costs $0 per token at the time of writing, but its free model availability and request limits are provider-controlled. Run `deno test --config supabase/functions/market-news-ingest/deno.json supabase/functions/_shared/rss_test.ts supabase/functions/_shared/cronAuth_test.ts` for parser and cron-auth checks.

