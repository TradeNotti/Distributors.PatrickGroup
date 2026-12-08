import { db } from './_lib/db.js';
import { readJsonBody, sendJson, withErrors } from './_lib/http.js';
import type { Req, Res } from './_lib/http.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
// Only cancellable before the order has been loaded for delivery.
const CANCELLABLE_STATUSES = new Set(['placed', 'confirmed']);

async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' });

  const body = await readJsonBody<{ token?: string }>(req);
  const token = String(body.token || '').trim();
  if (!TOKEN_RE.test(token)) return sendJson(res, 404, { error: 'not found' });

  const { rows } = await db().query(`select id, status from store_orders where access_token = $1`, [token]);
  if (rows.length === 0) return sendJson(res, 404, { error: 'not found' });

  const order = rows[0];
  if (!CANCELLABLE_STATUSES.has(order.status)) {
    return sendJson(res, 400, { error: `order can no longer be cancelled (status: ${order.status})` });
  }

  await db().query(`update store_orders set status = 'cancelled' where id = $1`, [order.id]);
  sendJson(res, 200, { status: 'cancelled' });
}

export default withErrors(handler);
