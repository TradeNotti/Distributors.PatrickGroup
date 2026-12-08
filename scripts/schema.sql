-- Distributor Rankings companion site — schema.
-- Shares the same Postgres database as the Patrick Group internal app
-- (github.com/TradeNotti/PatrickGroup). Every statement is idempotent so
-- this file is safe to re-run on every deploy (see scripts/migrate.mjs,
-- wired into the "vercel-build" script).

-- Mirrors the internal app's tables — a no-op if they already exist,
-- since this site is meant to run against that same database.
create table if not exists distributors (
  id serial primary key,
  name text not null unique,
  territory text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists deliveries (
  id serial primary key,
  distributor_id integer references distributors(id),
  route text not null,
  driver text not null,
  status text not null default 'In transit',
  created_at timestamptz not null default now()
);

-- The unguessable per-distributor access token used to build private
-- /d/{token} links. Generated and backfilled by scripts/migrate.mjs
-- (not here — Postgres has no built-in URL-safe random-token function
-- without extensions, so token generation happens in JS).
alter table distributors add column if not exists access_token text;
create unique index if not exists distributors_access_token_idx on distributors(access_token);

-- Nzei online store — public product catalog and the orders placed
-- against it. Separate from the distributor/delivery tables above, which
-- stay internal-only. Real catalog rows (slug, name, size, prices,
-- packaging) are seeded by scripts/migrate.mjs, not hardcoded here, so a
-- price or packaging change is one upsert away without a schema edit.
create table if not exists store_products (
  id serial primary key,
  slug text not null unique,
  name text not null,
  size_liters numeric not null,
  price_tzs integer not null,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
-- Wholesale packaging: a carton holds this many individual pieces, sold at
-- a (cheaper, per-piece) carton price. A customer can still buy loose
-- pieces, but never fewer than one carton's worth — see api/orders.ts.
alter table store_products add column if not exists pieces_per_carton integer not null default 1;
alter table store_products add column if not exists carton_price_tzs integer;

-- Base shape for a brand-new database; every column an *existing*
-- deployment might be missing is added below via explicit ALTERs, since
-- "create table if not exists" is a no-op once the table already exists
-- (this site has been through several earlier, narrower versions of
-- store_orders — mobile-money fields, no location, no carton tracking).
create table if not exists store_orders (
  id serial primary key,
  customer_name text not null,
  phone text not null,
  address text not null,
  notes text,
  total_tzs integer not null,
  status text not null default 'placed',
  created_at timestamptz not null default now()
);

-- Unguessable per-order link (like distributors.access_token) — order
-- pages are reachable at /order/{access_token}, never by the raw
-- sequential id, so one customer can't view or cancel another's order.
alter table store_orders add column if not exists access_token text;
create unique index if not exists store_orders_access_token_idx on store_orders(access_token);

-- Optional browser-geolocation pin confirmed by the customer at checkout,
-- in addition to the free-text address above.
alter table store_orders add column if not exists latitude double precision;
alter table store_orders add column if not exists longitude double precision;
alter table store_orders add column if not exists location_label text;

alter table store_orders add column if not exists payment_method text not null default 'cash';
alter table store_orders add column if not exists payment_status text not null default 'pending';

-- Fulfillment status: placed -> confirmed -> loaded -> out_for_delivery ->
-- delivered (or cancelled). Nothing here advances it automatically; it's
-- moved along manually until there's an admin screen for it.
alter table store_orders alter column status set default 'placed';

-- Dead column from the earlier mobile-money phase; cash/bank-transfer are
-- tracked via payment_method above instead.
alter table store_orders drop column if exists payment_provider;

create table if not exists store_order_items (
  id serial primary key,
  order_id integer not null references store_orders(id) on delete cascade,
  product_id integer references store_products(id),
  product_name text not null,
  size_liters numeric not null,
  unit_price_tzs integer not null,
  quantity integer not null,
  subtotal_tzs integer not null
);
create index if not exists store_order_items_order_idx on store_order_items(order_id);

-- Wholesale unit the customer actually chose ('piece' or 'carton'), and
-- how many individual pieces that line comes to — needed to enforce the
-- per-product carton minimum across mixed piece/carton lines.
alter table store_order_items add column if not exists unit_type text not null default 'piece';
alter table store_order_items add column if not exists total_pieces integer;
update store_order_items set total_pieces = quantity where total_pieces is null;
alter table store_order_items alter column total_pieces set not null;
