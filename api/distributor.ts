import { db } from './_lib/db.js';
import { sendJson, withErrors } from './_lib/http.js';
import type { Req, Res } from './_lib/http.js';

// access tokens are 24 random bytes, base64url-encoded (32 chars, [A-Za-z0-9_-]).
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

async function handler(req: Req, res: Res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' });

  const url = new URL(req.url ?? '/', 'http://localhost');
  const token = url.searchParams.get('token') || '';
  if (!TOKEN_RE.test(token)) return sendJson(res, 404, { error: 'not found' });

  // Ranks every distributor by delivery count, then picks out only the row
  // for this token — plus the delivery-count gap to the row immediately
  // above it. No other distributor's name or exact count ever leaves this
  // query.
  const { rows } = await db().query(
    `with counts as (
       select d.id, d.name, d.access_token, count(dl.id)::int as delivery_count
       from distributors d
       left join deliveries dl on dl.distributor_id = d.id
       group by d.id
     ),
     ranked as (
       select
         id, name, access_token, delivery_count,
         rank() over (order by delivery_count desc) as rnk,
         lag(delivery_count) over (order by delivery_count desc) as above_count,
         count(*) over () as total
       from counts
     )
     select name, delivery_count, rnk, total, above_count
     from ranked
     where access_token = $1`,
    [token],
  );

  if (rows.length === 0) return sendJson(res, 404, { error: 'not found' });

  const r = rows[0];
  sendJson(res, 200, {
    name: r.name as string,
    deliveryCount: r.delivery_count as number,
    rank: r.rnk as number,
    total: r.total as number,
    gapAbove: r.above_count === null ? null : (r.above_count as number) - (r.delivery_count as number),
  });
}

export default withErrors(handler);
