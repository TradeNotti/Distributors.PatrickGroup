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

  const { rows: orderRows } = await db().query(
    `select id, access_token, customer_name, phone, address, notes, latitude, longitude,
            location_label, total_tzs, payment_method, payment_status, status, created_at
     from store_orders where access_token = $1`,
    [token],
  );
  if (orderRows.length === 0) return sendJson(res, 404, { error: 'not found' });
  const order = orderRows[0];

  const { rows: items } = await db().query(
    `select product_name, size_liters::float8 as size_liters, unit_type, unit_price_tzs,
            quantity, total_pieces, subtotal_tzs
     from store_order_items where order_id = $1 order by id asc`,
    [order.id],
  );

  sendJson(res, 200, {
    accessToken: order.access_token,
    customerName: order.customer_name,
    phone: order.phone,
    address: order.address,
    notes: order.notes,
    latitude: order.latitude,
    longitude: order.longitude,
    locationLabel: order.location_label,
    totalTzs: order.total_tzs,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    status: order.status,
    createdAt: order.created_at,
    items: items.map((i) => ({
      productName: i.product_name,
      sizeLiters: i.size_liters,
      unitType: i.unit_type,
      unitPriceTzs: i.unit_price_tzs,
      quantity: i.quantity,
      totalPieces: i.total_pieces,
      subtotalTzs: i.subtotal_tzs,
    })),
  });
}

export default withErrors(handler);
