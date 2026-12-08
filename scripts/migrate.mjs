// Applies scripts/schema.sql to DATABASE_URL, then backfills a unique,
// random access_token for any distributor row that doesn't have one yet.
// Safe to re-run on every deploy — see the "vercel-build" script in
// package.json.
import { randomBytes } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

function generateToken() {
  // 24 random bytes = 192 bits of entropy, base64url so it's safe to drop
  // straight into a URL path segment.
  return randomBytes(24).toString('base64url');
}

async function backfillAccessTokens(pool) {
  const { rows } = await pool.query('select id from distributors where access_token is null');
  let count = 0;
  for (const row of rows) {
    for (;;) {
      try {
        await pool.query('update distributors set access_token = $1 where id = $2', [generateToken(), row.id]);
        count++;
        break;
      } catch (err) {
        if (err && err.code === '23505') continue; // token collision (astronomically unlikely) — retry
        throw err;
      }
    }
  }
  return count;
}

// Real catalog as of Dec 2026 — the only two sizes Nzei currently sells.
// Update this list (and re-run the migration) when prices or sizes change;
// never invent a size or price that isn't confirmed.
// The 5L jerry can photo is real brand photography; there's no 3L product
// photo yet, so that row gets no image rather than reusing a label that
// visibly reads "5L" — the frontend shows a clear placeholder instead.
// carton_price_tzs is the real figure given directly by Patrick Agro. The
// per-piece price isn't a separate number — it's the carton's true average
// unit cost, carton_price_tzs divided by pieces_per_carton, rounded to the
// nearest shilling.
const STORE_PRODUCTS = [
  { slug: 'nzei-sunflower-oil-3l', name: 'Nzei Sunflower Oil', size_liters: 3, pieces_per_carton: 6, carton_price_tzs: 106000, image_path: null, sort_order: 1 },
  { slug: 'nzei-sunflower-oil-5l', name: 'Nzei Sunflower Oil', size_liters: 5, pieces_per_carton: 4, carton_price_tzs: 108000, image_path: '/brand/product-5l.jpg', sort_order: 2 },
];

async function seedStoreProducts(pool) {
  let count = 0;
  for (const p of STORE_PRODUCTS) {
    const priceTzs = Math.round(p.carton_price_tzs / p.pieces_per_carton);
    const { rowCount } = await pool.query(
      `insert into store_products (slug, name, size_liters, price_tzs, pieces_per_carton, carton_price_tzs, image_path, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (slug) do update set
         name = excluded.name,
         size_liters = excluded.size_liters,
         price_tzs = excluded.price_tzs,
         pieces_per_carton = excluded.pieces_per_carton,
         carton_price_tzs = excluded.carton_price_tzs,
         image_path = excluded.image_path,
         sort_order = excluded.sort_order`,
      [p.slug, p.name, p.size_liters, priceTzs, p.pieces_per_carton, p.carton_price_tzs, p.image_path, p.sort_order],
    );
    count += rowCount;
  }
  return count;
}

async function main() {
  if (!process.env.DATABASE_URL && existsSync('.env.local')) {
    const { config } = await import('dotenv');
    config({ path: '.env.local' });
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set — skipping migration.');
    process.exit(1);
  }

  const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');
  const sql = readFileSync(schemaPath, 'utf8');

  const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
  try {
    await pool.query(sql);
    console.log('Schema migration applied successfully.');
    const backfilled = await backfillAccessTokens(pool);
    console.log(backfilled > 0 ? `Generated access tokens for ${backfilled} distributor(s).` : 'All distributors already have access tokens.');
    const seeded = await seedStoreProducts(pool);
    console.log(`Upserted ${seeded} store product(s).`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
