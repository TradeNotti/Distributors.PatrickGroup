# Nzei — online store + distributor rankings

Two things share this deploy:

1. **The Nzei online store** (`/`) — a public storefront, in English, for
   Nzei sunflower cooking oil. Customers browse the catalog, pick a size,
   choose to buy by the piece or by the carton, build a cart, confirm a
   delivery location, and check out with name/phone/address. Delivery is
   free and next-day, Dar es Salaam only. Payment is **Cash on Delivery or
   Bank Transfer** — chosen at checkout, settled at/around delivery, not
   charged automatically (there's no payment gateway wired up — see
   "Payments" below).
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

Real catalog, not fabricated — currently two sizes, each sold either by the
individual piece or by the (cheaper, per-piece) carton:

| Size | Price / piece | Pieces / carton | Price / carton |
| ---- | -------------- | ---------------- | --------------- |
| 3L   | TZS 21,000      | 6                 | TZS 106,000      |
| 5L   | TZS 32,000      | 4                 | TZS 108,000      |

A customer can buy loose pieces, but the **minimum order for a product is
always one carton's worth of pieces** (e.g. at least 6 pieces of the 3L,
whether bought as 6 loose pieces or 1 carton) — enforced server-side in
`api/orders.ts`, not just in the UI.

Prices and packaging live in `scripts/migrate.mjs` (`STORE_PRODUCTS`) and
are upserted into `store_products` on every deploy — change a number there
and redeploy, no manual DB edit needed. There's no product photo for the 3L
can yet, so its card shows a plain placeholder rather than reusing the 5L
photo under a different label.

## Payments

At checkout the customer picks **Cash on Delivery** or **Bank Transfer**:

- **Cash on Delivery** — pay the rider when the order arrives. No
  reconciliation needed; `payment_status` stays `pending` and that's fine.
- **Bank Transfer** — the real Patrick Agro account is shown on the
  checkout page and on the order's tracking page:

  - Account name: **PATRICK AGRO**
  - Bank: **CRDB Bank**
  - Account number: **0150515179800**

  There's no banking API integration, so a bank-transfer order's
  `payment_status` stays `pending` until someone checks the bank statement
  and marks it paid by hand (`update store_orders set payment_status =
  'paid' where access_token = '...'` — there's no admin UI for this yet).

## Order tracking

Placing an order returns an unguessable `access_token` (same pattern as
`distributors.access_token`); the customer lands on `/order/{access_token}`,
which shows:

- a status timeline (`placed → confirmed → loaded → out_for_delivery →
  delivered`, or `cancelled`)
- their delivery details, including the confirmed GPS location if they
  granted it (browser geolocation, reverse-geocoded via the free OSM
  Nominatim API — if the customer declines or it fails, the typed address
  alone is still used)
- their payment method/status, with the bank details shown again for
  bank-transfer orders
- an itemized price breakdown
- a **Cancel Order** button, available while the order is still `placed` or
  `confirmed`

**There's no admin interface yet.** Nothing advances an order's status
past `placed` automatically — moving an order through `confirmed` →
`delivered` currently means updating `store_orders.status` directly in the
database until a staff-facing screen exists.

## Language

The whole site (store and distributor ranking page) supports English and
Swahili, toggled with the EN/SW switch in the header. The choice is saved
in the browser (`localStorage`) and carries across pages and reloads.
Translations live as flat key → string dictionaries in `src/lib/i18n.tsx`;
there's no translation service or build step, so adding a new piece of UI
copy means adding its key to both the `en` and `sw` dictionaries there.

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
3. `npm run migrate` — creates/updates the store tables, seeds/updates the
   product catalog, and backfills distributor `access_token`s. Safe to
   re-run any time.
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
- `api/products.ts` — lists the store catalog, including carton packaging
- `api/orders.ts` — creates an order; always recomputes unit prices and the
  total from `store_products` server-side (never trusts a client-submitted
  price), and enforces the per-product carton minimum
- `api/order.ts` — looks up a single order (and its line items) by
  `access_token`
- `api/order-cancel.ts` — cancels an order by `access_token`, only while
  its status is still `placed` or `confirmed`
- `api/distributor.ts` — looks up a distributor by token, computes
  rank/total/gap-to-above in a single query, returns only that
  distributor's own data
- `api/_lib/` — shared DB pool, HTTP, and access-token helpers
- `scripts/dev-server.mts` — mounts `api/*.ts` on a plain Node server for
  local dev (Vite proxies `/api` to it)
- `src/App.tsx` — a small client-side router: `/d/{token}` → ranking page,
  everything else → the store (`/`, `/product/{slug}`, `/cart`,
  `/checkout`, `/order/{access_token}`)
- `src/store/` — storefront pages (home/catalog, product detail, quantity
  picker, cart, checkout, order tracking)
- `src/cart/CartContext.tsx` — client-side cart state (product + unit type
  + quantity per line), persisted to `localStorage`
- `src/lib/store-api.ts` — typed API client, formatting helpers, and the
  real bank account details shown at checkout
- `src/lib/i18n.tsx` — English/Swahili dictionaries, `LanguageProvider`,
  and the `useLanguage()`/`t()` hook used throughout the UI
- `public/brand/` — Nzei brand assets (logo, product photo, favicon)
  cropped from the brand guidelines deck
