# Load test, 27 December 2026

How many people FinSage can serve at once, before and after the changes in migration `20261227090000`.

## How it was done

The live service was not load tested. The test ran on a local copy: the live table structure, made-up data for 2,000 people (20,000 holdings, 1,800 stocks, 4,200 headlines), Postgres and PostgREST sharing one processor core and limited to 512 MB and 256 MB, with a gateway that queues requests in front. One core of the test PC is about 2.3 times as fast as one core of the live server, which has two, so the copy is roughly 15% more powerful than the live server.

Each virtual user opens the dashboard (9 requests), pauses, opens Investments, pauses, and one visit in three adds, changes and removes a holding. Each step warmed up for 20 seconds, then ran for 35. Old and new versions alternated, three rounds up to 2,000 users and two rounds above that.

## Page load time, worst round, in milliseconds

| Active at once | Version | P50 | P90 | P95 | P99 |
| --- | --- | --- | --- | --- | --- |
| 1,500 | before | 10 | 34 | 50 | 108 |
| 1,500 | after | 8 | 25 | 37 | 78 |
| 2,000 | before | 28 | 431 | 643 | 902 |
| 2,000 | after | 10 | 41 | 74 | 179 |
| 2,500 | before | 1,096 | 4,168 | 4,984 | 5,300 |
| 2,500 | after | 56 | 415 | 491 | 557 |
| 3,000 | before | 5,151 | 11,270 | 11,937 | 12,401 |
| 3,000 | after | 2,759 | 5,598 | 6,118 | 6,417 |

These are server times. The network trip to Sydney adds about 0.3 seconds from India.

- **Errors:** none up to 3,500 users. Shorter runs of the new version failed 3% of requests at 4,000 and 20% at 4,500. Results from 5,000 up are not valid, because the test PC was full.
- **Highest step with 95% of pages under 1 second in every round:** 2,000 before, 2,500 after.
- **Planning figure for the live service:** about 1,500 people active at the same moment. This is an estimate.

## Not covered

Sign-in, search, AI, other Edge Functions, Vercel, the live gateway, and long busy periods. The live server's processor is shared, so it may slow down under steady load. The real answer needs a separate Supabase project of the same size.

Monthly data transfer is likely to run out before the server does: the free Supabase plan includes 5 GB.

## Mistakes worth avoiding next time

- Without a gateway that queues requests, PostgREST runs out of memory at about 1,500 users. That is a fault of the test, not a limit of the app.
- A 10-second warm-up gives noisy results near the limit. Repeat and alternate the runs.
