# NSE end-of-day data

How FinSage gets the figures behind **Market view** (Dashboard) and **Stock insights** (the ⋮ menu on an NSE holding), and how to look after it. Live since 25 December 2026.

## The rules

1. People never trigger a request to NSE. The app only reads saved rows.
2. The job sends one request at a time, slowly, and stops at the first refusal.
3. A price that cannot be explained is not shown.
4. NSE data never goes to an AI provider. NSE does not allow AI training on it.

## Flow

```mermaid
sequenceDiagram
    participant C as pg_cron
    participant F as nse-refresh
    participant D as PostgreSQL
    participant N as NSE MCP server
    participant A as App

    C->>F: Signed call, every minute on weekday evenings
    F->>D: Is it switched on, and is anything due?
    F->>D: claim_nse_request()
    D-->>F: Yes, for one run only
    F->>N: One request
    alt NSE answers
        N-->>F: End-of-day data
        F->>D: Save the days, work out the figures
    else 403, 429, 5xx, no answer or not data
        F->>D: Pause for 1, 2, 4… up to 24 hours
    end
    A->>D: Read saved figures (row-level security)
```

## Source

NSE's official MCP server, `https://mcp.nseindia.in/bhavcopy/cm/mcp`. It needs no account or key. See [NSE's page](https://www.nseindia.in/nse-mcp).

| NSE tool | Used for | How often |
| --- | --- | --- |
| `get_index_history` | A year of the Nifty 50 and its price to earnings | Once an evening |
| `get_bulk_quote` | The day's prices, up to 50 stocks in one request | Once an evening per 50 stocks |
| `get_market_mood` | Main indices, stocks up and down, India VIX | Once an evening |
| `get_index_snapshot` | Sectors | Once an evening |
| `get_stock_history` | A new stock's past year (4 requests), or one reload after an unexplained price | When needed |
| `get_corporate_actions` | Dividends, splits and bonuses, up to 60 days ahead | Weekly per stock |

`get_top_movers` is not used. It mixes in block deals and bonds: on 24 December 2026 it showed Divi's Labs up 110%.

There is no option chain. The app links to Sensibull for that.

## Limits

NSE publishes no request limit, so these are our own.

| Limit | Value | Where |
| --- | --- | --- |
| When it runs | 19:30 to 23:29 IST, Monday to Friday, once a minute | `supabase/cron/nse-end-of-day.sql` |
| Requests per run | 1 | `nse-refresh/index.ts` |
| Shortest gap | 45 seconds | `claim_nse_request()` |
| Daily cap | 200 | `claim_nse_request()` |
| Request timeout | 25 seconds | `_shared/nse.ts` |
| Pause after a refusal | 1 hour, doubling up to 24, or longer if NSE asks (up to 7 days) | `finish_nse_request()` |
| Repeat check when the day is not out yet | Every 90 minutes | `nextTask()` |

An ordinary evening takes 4 requests for up to 50 stocks. A new stock takes 5, once. On a market holiday the same 4 checks repeat up to 3 times.

## Tables

| Table | What it holds | Who can read it |
| --- | --- | --- |
| `nse_feed_state` | One row: on or off, next allowed time, today's count, last error | Server only |
| `nse_stocks` | Working copy: about a year of daily prices per held stock, the Nifty 50 and market parts | Server only |
| `nse_snapshots` | What the app shows: `MARKET` and one row per stock | Signed-in people: the market view, and only the stocks they hold |

When nobody holds a stock any more, the next run deletes its rows.

## How the figures are worked out

- **Splits and bonuses:** older prices are restated with NSE's adjustment factor, and volumes the other way. No stock figures are shown until its corporate actions have been read.
- **A new day's price** is added only when NSE's previous close matches the last saved close and the move is under 30%. Otherwise the history is loaded again, once per trading day.
- **Block deals** and other special trading rows are ignored.
- **Unexplained jumps:** a move over 30% in a day with no split or bonus hides that stock's figures, with a short message.
- **Past year's range and Nifty comparison** need a full year of prices. The 200-day average needs 200 trading days. Anything short is left out.
- **Rights issues and demergers** are not adjusted for. The app says so when there was one in the past year.
- **Market view** shows one day only. A part from another day is left out.

Holdings still use Yahoo Finance prices, so the NSE close can differ from the price in a holding.

## Looking after it

**Check it:**

```sql
SELECT enabled, calls_day, calls_today, failures, last_success_at, last_error, last_error_at, next_allowed_at
FROM public.nse_feed_state;
```

**Switch it off or on:**

```sql
UPDATE public.nse_feed_state SET enabled = false;
```

Switching it off stops new requests. Saved figures stay on screen with their date.

**Remove the saved figures too:** switch it off first, then empty `nse_snapshots` and `nse_stocks`. Market view and Stock insights disappear from the app. Switching it on again loads everything from the start.

**If NSE refuses:** read `last_error`, and leave the pause alone. Do not use a proxy, change the User-Agent or raise the pace to get around it.

**After changing the code:** run `npm run test:regression`. `tests/nse.test.ts` covers refusals, pacing, holidays, block deals, splits and the ban on AI use, with made-up figures. Do not commit real NSE data to this public repository.

## Permission

NSE's MCP page says the data is for information and learning, not for real-time trading, investment advice or commercial products. NSE's [Terms of Use](https://www.nseindia.com/static/nse-terms-of-use) also restrict storing and displaying its data without written permission. **FinSage does not have that permission yet.** The owner chose to go live without it as a non-commercial project. If NSE objects, switch it off and remove the saved figures. Anyone reusing this code needs to settle this for themselves; the Apache licence covers the code, not NSE's data.

## Files

| File | What it does |
| --- | --- |
| `supabase/functions/nse-refresh/index.ts` | The scheduled job |
| `supabase/functions/_shared/nse.ts` | The request, the choice of what to ask next, and every calculation |
| `supabase/migrations/20261225090000_nse_end_of_day.sql` | Tables, access rules, pacing |
| `supabase/cron/nse-end-of-day.sql` | The schedule |
| `src/hooks/useNseSnapshots.ts` | Reads the saved figures |
| `src/components/dashboard/MarketView.tsx` | Market view |
| `src/components/investments/StockInsightsDialog.tsx` | Stock insights |
| `tests/nse.test.ts` | Tests |
