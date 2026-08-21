# Distributor Rankings — Patrick Group

A public companion site to the [Patrick Group internal app](https://github.com/TradeNotti/PatrickGroup).
Each distributor gets a private, unguessable link (`/d/{token}`) showing
only their own stats: total delivery count, rank out of all distributors,
and how far behind (or ahead) they are of the distributor ranked just
above them. There is no login, no public leaderboard, and no page that
lists distributor names or tokens — a link only works for the one
distributor it was generated for.

This site reads from the **same Postgres database** as the internal app
(`distributors` and `deliveries` tables) — it doesn't duplicate any data
and doesn't write deliveries. The only thing it adds is one column:
`distributors.access_token`.

## How ranking works

Distributors are ranked by delivery count (rows in `deliveries` where
`distributor_id` matches), highest first. A distributor's page shows:

- their name and total delivery count
- their rank, e.g. "#3 of 12"
- the delivery-count gap to the distributor ranked immediately above them
  (or "You're currently #1" if there's no one above)

No other distributor's name or exact count is ever returned by the API —
only the numeric gap.

## Setup

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to the same
   database the internal app uses. A read-only role is enough to *serve*
   pages, but the migration step below needs a role that can run
   `ALTER TABLE` and `UPDATE` (to add and backfill `access_token`).
2. `npm install`
3. `npm run migrate` — adds the `access_token` column if missing and
   generates a random token for any distributor that doesn't have one yet.
   Safe to re-run any time.
4. `npm run dev` — runs the Vite dev server and the local API server
   together (proxied under `/api`).

## Build

```sh
npm run build
```

## Deploy on Vercel

This is a Vite app with one Vercel serverless function under `api/` —
Vercel auto-detects both.

1. On [vercel.com](https://vercel.com), **Add New… → Project**.
2. Import this GitHub repo (`TradeNotti/Distributors.PatrickGroup`).
3. In **Environment Variables**, set `DATABASE_URL` (same database as the
   internal app).
4. Deploy. The `vercel-build` script runs the migration automatically
   before every build, so the `access_token` column and any newly-added
   distributors get tokens without any manual DB step.

## Getting each distributor their link

This repo does not (and cannot) show you the tokens — that's the point.
After running the migration, tokens live only in the `distributors` table.
To hand a distributor their link:

```sh
psql "$DATABASE_URL" -c "select name, '/d/' || access_token as link from distributors order by name;"
```

Then share `https://<your-vercel-domain>/d/<token>` with that distributor
directly (SMS, WhatsApp, etc.).

**Recommended next step:** add a "Copy ranking link" action to the
Distributor detail view in the internal app
(`src/components/modules/DistributionModule.tsx`, `DistributorDetail`),
next to each distributor's existing detail screen. It would need
`api/distributors.ts` in the internal app to also select `access_token`
(it currently doesn't) so the button can build
`https://<rankings-domain>/d/{access_token}` and copy it to the clipboard.
That's a small addition, but it wasn't made here since it's a change to a
different repository.

## Structure

- `scripts/schema.sql` / `scripts/migrate.mjs` — idempotent schema
  (mirrors the internal app's `distributors`/`deliveries` tables so this
  is safe even against a fresh database) plus the `access_token`
  column/backfill, wired into `vercel-build`
- `api/distributor.ts` — the one route: looks up a distributor by token,
  computes rank/total/gap-to-above in a single query, returns only that
  distributor's own data
- `api/_lib/` — shared DB pool and HTTP helpers
- `scripts/dev-server.mts` — mounts `api/*.ts` on a plain Node server for
  local dev (Vite proxies `/api` to it)
- `src/App.tsx` — parses `/d/{token}` from the URL client-side and renders
  the distributor's card, a generic "private page" notice for any other
  path, or a not-found message for a bad/missing token
