# FinSage

FinSage is a personal-finance workspace for young investors in India. Track your stocks, debts and goals in rupees, see reports built from your own numbers, and get plain-language AI explanations of your portfolio and the market.

**Live app:** https://fin-sage-olive.vercel.app

> FinSage is for education and context. It is not investment, tax or legal advice.

## Features

- **Dashboard:** portfolio value, net position, debt, holdings by value, goals and a market briefing covering India, the US, Europe, Asia-Pacific, Latin America, the Middle East and Africa, refreshed every 15 minutes.
- **Investments:** find stocks, ETFs and Indian mutual funds by name; no exchange codes to know. Foreign prices are converted to rupees. Indian stocks also link to Moneycontrol and Sensibull.
- **Automatic prices:** every holding's price refreshes at 12:00 and 00:00 IST: stocks and ETFs from Yahoo Finance, Indian mutual funds from AMFI. Open pages re-read holdings a few minutes after each refresh, and show "prices as of" so you can see how fresh they are.
- **Reports:** portfolio return, return by holding, allocation and concentration, and a debt summary with payoff time, all computed from your own holdings and debts. No sample figures. Print or save as PDF.
- **Debt payoff:** avalanche and snowball plans with month-by-month projections.
- **Goals, calculators and risk quiz:** savings goals with one simple question at a time (pick a date, check the monthly amount, log what you saved), SIP and step-up SIP calculators, and a risk profile that feeds the investment journey.
- **AI help:** portfolio analysis, recommendations and the market summary use Google Gemini first, with OpenRouter as a fallback. AI output is labelled and educational only.
- **Activity history:** sign-ins and real changes to investments, debts, goals, profile and settings, with each day's changes gathered into one entry per area, written by the database so entries can't be made up from the browser.
- **Account:** Supabase sign-in, profile, preferences, and a light theme with an optional night theme.

## Architecture

```mermaid
flowchart LR
    U[Browser] --> W[React + Vite app on Vercel]
    W -->|Auth and user data| S[Supabase]
    S --> D[(PostgreSQL with RLS)]
    W -->|Signed-in calls| E[Supabase Edge Functions]
    C[pg_cron schedules] -->|HMAC-signed calls| E
    E -->|AI| G[Gemini, OpenRouter fallback]
    E -->|Prices| Y[Yahoo Finance chart API]
    E -->|Headlines| N[Google News and Yahoo Finance RSS]
    E --> D
```

| Edge Function | Called by | What it does |
| --- | --- | --- |
| `ai-advisor` | Signed-in user | Portfolio analysis and recommendations (Gemini first) |
| `stock-insights` | Signed-in user | Validates a symbol and returns price and insights |
| `instrument-search` | Signed-in user | Finds stocks, ETFs and mutual funds by name and prices the chosen one |
| `financial-data` | Signed-in user | Price history |
| `market-news-ingest` | Cron, every 15 min | Stores world headlines and refreshes the region-by-region market summary |
| `stock-universe-sync` | Cron, every 12 h | Refreshes the NSE/BSE stock list |
| `portfolio-price-refresh` | Cron, 12:00 and 00:00 IST | Updates `current_price` on every saved holding, in rupees |

User functions check the user's session, validate input and apply per-user rate limits. Cron functions accept only requests signed with `NEWS_INGEST_SECRET`. All rate-limit checks fail closed. A symbol that can't be priced keeps its last price; it is never set to zero.

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), TanStack Query, Recharts and Framer Motion on the front end; Supabase Auth, Postgres with row-level security and Deno Edge Functions on the back end; Vercel for hosting. The design system is documented in [DESIGN.md](DESIGN.md).

## Run locally

Requires Node.js 22.6 or later.

1. `npm install`
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. `npm run dev`

Checks:

- `npx tsc -p tsconfig.app.json --noEmit`: typecheck
- `npm run lint`
- `npm run test:regression`: payoff, stock-link, report, price-schedule, currency, market-news, name-search and goal-question tests
- `npm run build`

## Deploy

**Front end:** pushing to `main` deploys to Vercel production.

**Edge Functions:** `supabase functions deploy <name> --project-ref <ref>`. Server secrets (never commit them): `GEMINI_API_KEY`, `OPENROUTER_API_KEY` and `NEWS_INGEST_SECRET`. `GEMINI_MODEL` is optional.

**Database:** SQL lives in `supabase/migrations`. The production project's migration history is not tracked by the Supabase CLI, so do not run `supabase db push` there: it would replay every migration. Apply new migrations one at a time with `supabase db query` and check the result.

**Schedules:** enable `pg_cron`, `pg_net` and `supabase_vault`, create the three Vault secrets named in [`supabase/cron/market-news.sql`](supabase/cron/market-news.sql), then run each file in `supabase/cron/` once:

- `market-news.sql`: every 15 minutes
- `stock-universe.sql`: every 12 hours
- `portfolio-prices.sql`: 06:30 and 18:30 UTC (12:00 and 00:00 IST)

## Data sources and limits

- **Prices** come from Yahoo Finance's public chart endpoint. It has no official API or service guarantee, so it can change or limit requests without notice. Google Finance and Moneycontrol offer no public price API, and FinSage does not scrape them.
- **Mutual fund prices** (NAV) come from AMFI's official daily file, so they are for the last published day.
- **Price history** is not stored. FinSage keeps each holding's latest price, so Reports shows returns since purchase, not month by month.
- **Headlines** come from RSS feeds, which carry headlines and links, not full articles. A feed that fails is skipped.
- **AI** uses Gemini's low-cost Flash-Lite model with OpenRouter's free router as a fallback. Model availability and limits are set by the providers.

## Not yet built

- Premium subscriptions and payments
- Account deletion (the Settings option currently only records the request)
- A saved debt plan

## Licence

Copyright (c) 2025-2026 Tharun Kumar M. All rights reserved. The code is public to view, but you may not copy, modify, host or distribute it without written permission. See [LICENSE](LICENSE).
