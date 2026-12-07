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
-- stay internal-only. Real catalog rows (slug, name, size, price) are
-- seeded by scripts/migrate.mjs, not hardcoded here, so a price change is
-- one upsert away without a schema edit.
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

create table if not exists store_orders (
  id serial primary key,
  customer_name text not null,
  phone text not null,
  address text not null,
  notes text,
  total_tzs integer not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
-- Payment is requested at checkout (not on delivery) — which mobile money
-- network to send the request to. No gateway is wired up yet (see
-- README), so this only records intent; 'awaiting_payment' is the actual
-- status new orders get until a real integration can flip it to 'paid'.
alter table store_orders add column if not exists payment_provider text;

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
