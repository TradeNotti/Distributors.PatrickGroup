import { db } from './_lib/db.js';
import { readJsonBody, sendJson, withErrors } from './_lib/http.js';
import type { Req, Res } from './_lib/http.js';

const PAYMENT_PROVIDERS = new Set(['mpesa', 'tigopesa', 'airtelmoney']);

type OrderItemInput = { productId?: number; quantity?: number };
type OrderInput = {
  customerName?: string;
  phone?: string;
  address?: string;
  notes?: string;
  paymentProvider?: string;
  items?: OrderItemInput[];
};

async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' });

  const body = await readJsonBody<OrderInput>(req);
  const customerName = String(body.customerName || '').trim();
  const phone = String(body.phone || '').trim();
  const address = String(body.address || '').trim();
  const notes = String(body.notes || '').trim() || null;
  const paymentProvider = String(body.paymentProvider || '').trim();
  const items = Array.isArray(body.items) ? body.items : [];

  if (!customerName) return sendJson(res, 400, { error: 'customerName is required' });
  if (!phone) return sendJson(res, 400, { error: 'phone is required' });
  if (!address) return sendJson(res, 400, { error: 'address is required' });
  if (!PAYMENT_PROVIDERS.has(paymentProvider)) return sendJson(res, 400, { error: 'invalid paymentProvider' });
  if (items.length === 0) return sendJson(res, 400, { error: 'cart is empty' });

  const quantities = new Map<number, number>();
  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Math.floor(Number(item.quantity));
    if (!Number.isInteger(productId) || productId <= 0) return sendJson(res, 400, { error: 'invalid productId' });
    if (!Number.isInteger(quantity) || quantity <= 0) return sendJson(res, 400, { error: 'invalid quantity' });
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  const pool = db();
  const client = await pool.connect();
  try {
    await client.query('begin');

    // Prices always come from the database, never the request body — a
    // tampered client-side total can't change what the order actually costs.
    const { rows: products } = await client.query(
      `select id, name, size_liters, price_tzs from store_products where id = any($1::int[])`,
      [Array.from(quantities.keys())],
    );
    if (products.length !== quantities.size) {
      await client.query('rollback');
      return sendJson(res, 400, { error: 'one or more products were not found' });
    }

    let total = 0;
    const lineItems = products.map((p) => {
      const quantity = quantities.get(p.id)!;
      const subtotal = p.price_tzs * quantity;
      total += subtotal;
      return { ...p, quantity, subtotal };
    });

    const { rows: orderRows } = await client.query(
      `insert into store_orders (customer_name, phone, address, notes, total_tzs, payment_provider, status)
       values ($1, $2, $3, $4, $5, $6, 'awaiting_payment')
       returning id, created_at`,
      [customerName, phone, address, notes, total, paymentProvider],
    );
    const order = orderRows[0];

    for (const item of lineItems) {
      await client.query(
        `insert into store_order_items (order_id, product_id, product_name, size_liters, unit_price_tzs, quantity, subtotal_tzs)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [order.id, item.id, item.name, item.size_liters, item.price_tzs, item.quantity, item.subtotal],
      );
    }

    await client.query('commit');
    sendJson(res, 201, { id: order.id, totalTzs: total, createdAt: order.created_at });
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

export default withErrors(handler);
