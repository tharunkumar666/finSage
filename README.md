# FinSage

FinSage is a personal-finance workspace for young investors in India. Track your stocks, debts and goals in rupees, see reports built from your own numbers, and get plain-language AI explanations of your portfolio and the market.

**Live app:** https://fin-sage-olive.vercel.app

> FinSage is for education and context. It is not investment, tax or legal advice.

## Features

- **Dashboard:** portfolio value, net position, debt, holdings by value, goals and a market briefing with two views, refreshed every 15 minutes, which opens on India from 8:30 am to 4 pm IST and on World otherwise (a view the person picks holds until the next switch): India (Sensex and Nifty, companies in the news, and policy, rupee, bond, commodity and IPO news when there is any) and World (the US, Europe, Asia-Pacific, Latin America, the Middle East and Africa).
- **Investments:** find stocks, ETFs and Indian mutual funds by name; no exchange codes to know. Foreign prices are converted to rupees. Indian stocks also link to Moneycontrol and Sensibull. A chart shows what your holdings were worth each day against what you put in. Each holding keeps its buys and sells: units and buy price follow from them (oldest units sold first), with profit from sales, long-term or short-term, and a yearly return (XIRR) once the first trade is a year old.
- **Automatic prices:** every holding's price refreshes at 12:00 and 00:00 IST: stocks and ETFs from Yahoo Finance, Indian mutual funds from AMFI. Open pages re-read holdings a few minutes after each refresh, and show "prices as of" so you can see how fresh they are.
- **Market view and stock insights:** end-of-day figures from NSE India: main indices, sectors, India VIX, and for each NSE stock you hold its past year's range, average prices, comparison with the Nifty 50, shares traded, dividends, splits and bonuses. Both stay hidden until the job has collected figures.
- **Reports:** portfolio return, return by holding, allocation and concentration, and a debt summary with payoff time, all computed from your own holdings and debts. No sample figures. Print or save as PDF.
- **Debt payoff:** avalanche and snowball plans with month-by-month projections. Your chosen order and extra amount can be saved.
- **Goals, calculators and risk quiz:** savings goals with one simple question at a time (pick a date, check the monthly amount, log what you saved), SIP and step-up SIP calculators, and a risk profile that feeds the investment journey.
- **AI help:** the portfolio review and the market summary use Google Gemini first, then Groq, Cerebras and OpenRouter as fallbacks; stock notes use OpenRouter. FinSage explains and never recommends what to buy or sell. AI output is labelled and educational only.
- **Alerts:** a bell in the header for price moves of 5% or more and debt payments coming up. Each can be turned off in Settings.
- **Activity history:** sign-ins and real changes to investments, debts, goals, profile and settings, with each day's changes gathered into one entry per area, written by the database so entries can't be made up from the browser.
- **Account:** Supabase sign-in, profile (India and rupees by default), preferences, a light theme with an optional night theme, a list of signed-in devices with sign-out, and permanent account deletion confirmed with your password. For people aged 18 or over.

## Architecture

**When someone uses the app**

```mermaid
flowchart LR
    W[React + Vite app on Vercel]
    A[Supabase Auth: accounts and sessions]
    D[(PostgreSQL with RLS)]
    E[User Edge Functions]
    Y[Yahoo Finance: search, prices, exchange rates]
    M[AMFI: Indian fund search and prices]
    G[Gemini, then Groq / Cerebras / OpenRouter: AI explanations]
    O[Resend: contact messages to the owner]

    W -->|Sign in and out| A
    W -->|Own rows, news and saved NSE figures| D
    W -->|Signed-in calls| E
    E --> Y
    E --> M
    E --> G
    E --> O
```

Edge Functions check the session with Supabase Auth and count each person's requests in the database. Database triggers write the activity history. Deleting an account in Auth removes all of its rows.

**What runs on a schedule**

```mermaid
flowchart LR
    C[pg_cron] -->|Every 15 min| N[market-news-ingest]
    C -->|12:00 and 00:00 IST| P[portfolio-price-refresh]
    C -->|Every 12 h| S[stock-universe-sync]
    C -->|Weekday evenings, 1 request a minute at most| Q[nse-refresh]
    C -->|08:00 IST| R[Debt payment reminders]
    NS[Google News and Yahoo headlines] --> N
    AI[Gemini, then fallbacks: summary] --> N
    PS[Yahoo and AMFI prices] --> P
    X[NSE and BSE lists, AMFI funds] --> S
    NM[NSE MCP server: end-of-day data] --> Q
    N --> D[(PostgreSQL)]
    P --> D
    S --> D
    Q --> D
    R --> D
```

Reminders run inside the database. Every other scheduled call is signed with a shared secret (HMAC), and the functions refuse anything unsigned.

| Edge Function | Called by | What it does |
| --- | --- | --- |
| `ai-advisor` | Signed-in user | Educational portfolio review (Gemini first). Receives holdings as percentages without names, and the risk profile only if the person allows it |
| `stock-insights` | Signed-in user | Price in rupees and AI notes for one stock (OpenRouter) |
| `instrument-search` | Signed-in user | Finds stocks, ETFs and mutual funds by name and prices the chosen one |
| `delete-account` | Signed-in user | Checks the password, then permanently deletes the caller's account and data |
| `financial-data` | Signed-in user | Price history for one stock. Kept for future price charts; the twice-daily prices come from `portfolio-price-refresh` |
| `contact-message` | Anyone, limited | Saves a Contact form message, then emails it to the owner through Resend |
| `market-news-ingest` | Cron, every 15 min | Stores headlines and refreshes two summaries: India by topic (row 2 of `market_news_digest`) and World by region (row 1). Asks the AI again only when the headlines behind a summary have changed |
| `stock-universe-sync` | Cron, every 12 h | Refreshes the mutual fund list, the NSE/BSE share lists and NSE's ETF list (named from AMFI's list) that search reads, so search still answers when Yahoo is down |
| `portfolio-price-refresh` | Cron, 12:00 and 00:00 IST | Updates `current_price` on every saved stock, ETF and mutual fund, in rupees, then saves each person's total for the day in `portfolio_daily_snapshots`, which draws the "Value over time" chart on the Investments page |
| `nse-refresh` | Cron, every minute 19:30 to 23:29 IST on weekdays | Sends NSE at most one request per run and saves the results. Has its own pacing and on/off switch: see [docs/nse-data.md](docs/nse-data.md) |

User functions check the user's session, validate input and apply per-user rate limits. Cron functions accept only requests signed with `NEWS_INGEST_SECRET`. The rate limits fail closed, and the database accepts only the limit names listed in its migrations. `portfolio-price-refresh` has no limit because it is signed and safe to repeat. A symbol that can't be priced keeps its last price; it is never set to zero.

### How the main flows work

- **Adding an investment:** you search by name. The app reads Indian shares and NSE-listed ETFs from our own copy of the exchange lists and Indian mutual funds from our own copy of AMFI's list straight from the database (`search_listed_stocks` and `search_mutual_funds`, with trigram indexes), so those show first. `instrument-search` asks Yahoo Finance for foreign shares and anything our lists lack, whose matches join the list when they arrive, and returns the chosen one's price in rupees. The app saves the code its price source needs (`TCS.NS`, `MF:<AMFI scheme code>`, or `OWN:…` for items added by hand) and shows people a plain name instead.
- **Keeping prices fresh:** twice a day the price job reads every distinct saved code, fetches each price, converts it to rupees and updates the holdings. Items added by hand are left alone.
- **Market briefing:** every 15 minutes the news job reads six world searches and 10 world company feeds, plus five Google News India searches (markets, companies, policy, rupee and commodities, IPOs) and 10 large NSE company feeds, whose items count only if they mention India or its markets. It saves the new headlines, picks the five that everyone sees in each view, and rewrites each summary only when the headlines behind it have changed. The India summary gives companies the most room and mentions policy, the rupee or IPOs only when there is real news; otherwise the summary is kept and its time moves on. If both AI providers fail, the last good summary stays with its own time.
- **NSE figures:** on weekday evenings `nse-refresh` asks NSE for one thing at a time and saves the answer. Opening a page only reads what is saved. If NSE refuses, the job pauses for hours and the last saved figures stay on screen with their date. NSE data is never sent to an AI provider. Limits, calculations and the off switch are in [docs/nse-data.md](docs/nse-data.md).
- **Alerts:** the database compares each new price with the price at the last alert, and writes payment reminders every morning from three days before a debt's payment day. Alerts are shown in the app only; FinSage does not email people.
- **Contact form:** every message is saved first, then emailed to the owner. If the email fails, it is tried again with the next message. Limits: 3 messages a day per sender and 30 an hour in total.
- **Privacy choices:** the AI portfolio review includes the risk profile only when the person turns that on in Settings.
- **Goal questions:** fixed rules in the browser pick one question at a time from your goals. No AI is involved, and a goal changes only when you confirm.
- **Activity history:** database triggers record real changes, gathered into one entry per area per day (Indian time). The browser can only report sign-in and account events by name; it cannot choose the wording or read internal codes.
- **Signed-in devices:** Settings lists the sessions Supabase Auth already keeps, through two database functions that only see the caller's own sessions and never return IP addresses.
- **Signing up:** people confirm they are 18 or over and agree to the Terms and Privacy Policy. The version and time are saved with the account. The page then waits for the email link, can send it again, and moves on by itself when the link is opened in the same browser.
- **New releases:** each page is a separate file that a release replaces. A tab left open reloads itself once when its file is gone (`src/lib/loadPage.ts`).
- **Deleting an account:** `delete-account` takes the account from the verified session, never from the request. Every table with personal data cascades from the sign-in record, so one delete removes everything together.

### Data

All 27 tables have row-level security. The database is hosted in Sydney, Australia (`ap-southeast-2`).

| Tables | Who can reach them |
| --- | --- |
| `profiles`, `user_preferences`, `notification_preferences`, `emergency_contacts`, `bank_accounts` | The owner. Bank accounts hold only the last four digits |
| `investments`, `investment_trades`, `investment_plans`, `debts`, `debt_plans`, `financial_goals`, `goal_question_answers` | The owner |
| `activity_history` | The owner can read; only the server writes |
| `login_sessions` | Unused. Settings lists devices from Supabase's own session records through `list_my_sessions` and `end_my_session`, without IP addresses |
| `nse_snapshots` | NSE figures. A signed-in person can read the market view and the stocks they hold |
| `market_news`, `market_news_digest`, `market_stock_universe`, `mutual_funds` | Shared market data, written by scheduled functions |
| `alerts` | The owner can read them and mark them read; only the server writes |
| `contact_messages` | Server only. Deleted after one year |
| `rate_limits`, `system_rate_limits`, `market_stock_sync_runs`, `nse_feed_state`, `nse_stocks` | Server only |

### Code layout

| Path | What is there |
| --- | --- |
| `docs` | How the NSE data works, the load test, and the archive of earlier work |
| `src/pages`, `src/components` | Screens and interface parts |
| `src/hooks`, `src/services` | Data loading and calls to Supabase |
| `src/lib` | Calculations and rules with no interface: reports, payoff, goal questions, symbols, price times, device names, legal details |
| `supabase/functions` | Edge Functions; shared code in `_shared` |
| `supabase/migrations`, `supabase/cron` | Database changes and schedules |
| `tests` | Regression tests |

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
- `npm run test:regression`: payoff, stock-link, report, price-schedule, currency, market-news, name-search, goal-question, activity-history, account, legal-page, alert, NSE-data and sign-in tests
- `npm run build`

## Deploy

**Front end:** pushing to `main` deploys to Vercel production.

**Edge Functions:** `supabase functions deploy <name> --project-ref <ref>`. Server secrets (never commit them): `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY` and `CEREBRAS_API_KEY` (optional fallbacks, skipped when unset), `NEWS_INGEST_SECRET` and `RESEND_API_KEY` (Contact form emails; without it messages are only saved). `GEMINI_MODEL`, `GROQ_MODEL` and `CEREBRAS_MODEL` are optional.

**Database:** SQL lives in `supabase/migrations`. The production project's migration history is not tracked by the Supabase CLI, so do not run `supabase db push` there: it would replay every migration. Apply new migrations one at a time with `supabase db query` and check the result.

**Email links:** in Supabase, Authentication, URL configuration, set the Site URL to the live address and allow `<live address>/**`. Without this, confirmation and reset emails point to `localhost`.

**Schedules:** enable `pg_cron`, `pg_net` and `supabase_vault`, create the three Vault secrets named in [`supabase/cron/market-news.sql`](supabase/cron/market-news.sql), then run each file in `supabase/cron/` once:

- `market-news.sql`: every 15 minutes
- `stock-universe.sql`: every 12 hours
- `debt-reminders.sql`: 02:30 UTC (08:00 IST)
- `portfolio-prices.sql`: 06:30 and 18:30 UTC (12:00 and 00:00 IST)
- `nse-end-of-day.sql`: every minute, 14:00 to 17:59 UTC (19:30 to 23:29 IST) on weekdays. A new database starts with NSE switched off; see [docs/nse-data.md](docs/nse-data.md)

## Data sources and limits

- **Prices** come from Yahoo Finance's public chart endpoint. It has no official API or service guarantee, so it can change or limit requests without notice. Google Finance and Moneycontrol offer no public price API, and FinSage does not scrape them.
- **Mutual fund prices** (NAV) come from AMFI's official daily file, so they are for the last published day.
- **NSE figures** come from NSE's official, free [MCP server](https://www.nseindia.in/nse-mcp), for information and learning only. NSE publishes no request limit, so FinSage uses its own. NSE's terms restrict storing and displaying its data and rule out commercial products and AI training: get NSE's permission before relying on this in a public or paid product. Prices are adjusted for splits and bonuses, not for rights issues or demergers. There is no option chain; the app links to Sensibull. Details: [docs/nse-data.md](docs/nse-data.md).
- **Price history** is not kept. For holdings, FinSage keeps only the latest price, so Reports shows returns since purchase, not month by month. The Value over time chart builds up from daily totals saved since 28 December 2026; earlier days cannot be filled in.
- **Headlines** come from RSS feeds, which carry headlines and links, not full articles. A feed that fails is skipped.
- **Capacity:** an estimated 1,500 people active at the same moment on the current plan. See [docs/load-test.md](docs/load-test.md).
- **AI limits:** the market summary alone makes up to 96 AI calls a day.
- **AI models:** Gemini's low-cost Flash-Lite model first, then Groq (gpt-oss-20b, free plan), Cerebras (qwen-3.8-27b, trial credit only) and OpenRouter's free router. Model availability and limits are set by the providers.

## Not yet built

- Premium subscriptions and payments
- Two-factor authentication
- Buy and sell transaction history
- Email or push notifications for users (alerts appear in the app)

## Privacy and law

The [Privacy Policy](https://fin-sage-olive.vercel.app/privacy) and [Terms](https://fin-sage-olive.vercel.app/terms) are written for Indian users. Their date, version, Grievance Officer and contact address live in `src/lib/legal.ts`; change the date and version there whenever the text changes. FinSage is not registered with SEBI and does not give investment advice.

## Licence

FinSage is open source under the [Apache License 2.0](LICENSE). You may use, change and share the code, including commercially, if you keep the copyright and licence notices and say what you changed. It comes without any warranty. The licence does not cover the FinSage name or logo; see [NOTICE](NOTICE).

Copyright 2025-2026 Tharun Kumar M.
