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
