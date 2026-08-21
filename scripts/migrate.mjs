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
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
