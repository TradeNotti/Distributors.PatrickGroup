# Nzei — online store + distributor rankings

Two things share this deploy:

1. **The Nzei online store** (`/`) — a public storefront, **in Swahili**, for
   Nzei sunflower cooking oil. Customers browse the catalog, build a cart,
   and check out with name/phone/delivery address/payment network. Delivery
   is free and next-day, Dar es Salaam only; payment is requested at
   checkout (not on delivery) via mobile money (M-Pesa, Tigo Pesa, Airtel
   Money) — there's no payment gateway wired up yet (see "Payments" below).
2. **Distributor rankings** (`/d/{token}`) — a private companion to the
   [Patrick Group / Nzei internal app](https://github.com/TradeNotti/PatrickGroup).
   Each distributor gets an unguessable link showing only their own delivery
   count, rank, and gap to the distributor ranked above them. No login, no
   public leaderboard, no page that lists distributor names or tokens.

Both share the **same Postgres database** as the internal app. The store's
tables (`store_products`, `store_orders`, `store_order_items`) are separate
from the internal `distributors`/`deliveries`/`sales_orders` tables — nothing
here writes to those, and the internal app's own tables aren't touched by
the store.

## Store catalog

Real catalog, not fabricated — currently two sizes:

| Size | Price      |
| ---- | ---------- |
| 3L   | TZS 21,000 |
| 5L   | TZS 32,000 |

Prices and sizes live in `scripts/migrate.mjs` (`STORE_PRODUCTS`) and are
upserted into `store_products` on every deploy — change a price there and
redeploy, no manual DB edit needed. There's no product photo for the 3L can
yet, so its card shows a plain placeholder rather than reusing the 5L
photo under a different label.

## Payments

Checkout asks the customer to pick a mobile money network (M-Pesa, Tigo
Pesa, Airtel Money) as the last step before placing the order — payment is
part of checkout, not something deferred to delivery day. The order is
stored with `status = 'awaiting_payment'` and `payment_provider` set, but
**no money actually moves yet**: there's no payment gateway wired up, so
nothing automatically charges the customer's phone. The confirmation page
is honest about this ("you'll receive a payment request on your phone"),
not claiming a completed transaction.

The plan is to collect payment via **ClickPesa**, but that account doesn't
exist yet. Once it does:

1. Get a ClickPesa merchant account + API credentials.
2. Wire a new `api/payments.ts` (or extend `api/orders.ts`) to trigger a
   real ClickPesa mobile money collection request (to `phone`, for
   `total_tzs`, via `payment_provider`) right after the order is inserted.
3. Add a webhook endpoint for ClickPesa's payment callback to flip the
   order's `status` to `paid`.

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
   pages, but the migration step below needs a role that can run DDL
   (`CREATE TABLE`/`ALTER TABLE`/`UPDATE`).
2. `npm install`
3. `npm run migrate` — creates the store tables, seeds/updates the product
   catalog, and backfills distributor `access_token`s. Safe to re-run any
   time.
4. `npm run dev` — runs the Vite dev server and the local API server
   together (proxied under `/api`).

## Build

```sh
npm run build
```

## Deploy on Vercel

This is a Vite app with a few Vercel serverless functions under `api/` —
Vercel auto-detects both.

1. On [vercel.com](https://vercel.com), **Add New… → Project**.
2. Import this GitHub repo (`TradeNotti/Distributors.PatrickGroup`).
3. In **Environment Variables**, set `DATABASE_URL` (same database as the
   internal app).
4. Deploy. The `vercel-build` script runs the migration automatically
   before every build.

## Getting each distributor their ranking link

This repo does not (and cannot) show you the tokens — that's the point.
To hand a distributor their link:

```sh
psql "$DATABASE_URL" -c "select name, '/d/' || access_token as link from distributors order by name;"
```

Then share `https://<your-vercel-domain>/d/<token>` with that distributor
directly (SMS, WhatsApp, etc.). The internal app also has a "Copy ranking
link" button on each distributor's detail screen for this.

## Structure

- `scripts/schema.sql` / `scripts/migrate.mjs` — idempotent schema (store
  tables + the distributor `access_token` column/backfill) plus the real
  product catalog seed, wired into `vercel-build`
- `api/products.ts` — lists the store catalog
- `api/orders.ts` — creates an order; always recomputes prices/totals from
  `store_products` server-side, never trusts a client-submitted price
- `api/distributor.ts` — looks up a distributor by token, computes
  rank/total/gap-to-above in a single query, returns only that
  distributor's own data
- `api/_lib/` — shared DB pool and HTTP helpers
- `scripts/dev-server.mts` — mounts `api/*.ts` on a plain Node server for
  local dev (Vite proxies `/api` to it)
- `src/App.tsx` — a small client-side router: `/d/{token}` → ranking page,
  everything else → the store (`/`, `/cart`, `/checkout`, `/order/{id}`)
- `src/store/` — storefront pages (home/catalog, cart, checkout, order
  confirmation)
- `src/cart/CartContext.tsx` — client-side cart state, persisted to
  `localStorage`
- `public/brand/` — Nzei brand assets (logo, product photo, favicon)
  cropped from the brand guidelines deck
