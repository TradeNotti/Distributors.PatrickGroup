import { db } from './_lib/db.js';
import { readJsonBody, sendJson, withErrors } from './_lib/http.js';
import { generateToken } from './_lib/token.js';
import type { Req, Res } from './_lib/http.js';

const PAYMENT_METHODS = new Set(['cash', 'bank_transfer']);
const UNIT_TYPES = new Set(['piece', 'carton']);

type OrderItemInput = { productId?: number; quantity?: number; unitType?: string };
type OrderInput = {
  customerName?: string;
  phone?: string;
  address?: string;
  notes?: string;
  paymentMethod?: string;
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  items?: OrderItemInput[];
};

async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' });

  const body = await readJsonBody<OrderInput>(req);
  const customerName = String(body.customerName || '').trim();
  const phone = String(body.phone || '').trim();
  const address = String(body.address || '').trim();
  const notes = String(body.notes || '').trim() || null;
  const paymentMethod = String(body.paymentMethod || '').trim();
  const items = Array.isArray(body.items) ? body.items : [];

  // Optional browser-geolocation pin — only kept if both coordinates are
  // present and numeric; never required, since a customer may decline it.
  const latitude = Number.isFinite(body.latitude) ? Number(body.latitude) : null;
  const longitude = Number.isFinite(body.longitude) ? Number(body.longitude) : null;
  const locationLabel = String(body.locationLabel || '').trim() || null;

  if (!customerName) return sendJson(res, 400, { error: 'customerName is required' });
  if (!phone) return sendJson(res, 400, { error: 'phone is required' });
  if (!address) return sendJson(res, 400, { error: 'address is required' });
  if (!PAYMENT_METHODS.has(paymentMethod)) return sendJson(res, 400, { error: 'invalid paymentMethod' });
  if (items.length === 0) return sendJson(res, 400, { error: 'cart is empty' });

  // Keyed by productId + unitType so a customer can order the same product
  // as both loose pieces and full cartons in one order.
  type LineKey = string;
  const quantities = new Map<LineKey, { productId: number; unitType: 'piece' | 'carton'; quantity: number }>();
  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Math.floor(Number(item.quantity));
    const unitType = String(item.unitType || 'piece').trim();
    if (!Number.isInteger(productId) || productId <= 0) return sendJson(res, 400, { error: 'invalid productId' });
    if (!Number.isInteger(quantity) || quantity <= 0) return sendJson(res, 400, { error: 'invalid quantity' });
    if (!UNIT_TYPES.has(unitType)) return sendJson(res, 400, { error: 'invalid unitType' });
    const key: LineKey = `${productId}:${unitType}`;
    const existing = quantities.get(key);
    quantities.set(key, { productId, unitType: unitType as 'piece' | 'carton', quantity: (existing?.quantity || 0) + quantity });
  }

  const pool = db();
  const client = await pool.connect();
  try {
    await client.query('begin');

    // Prices always come from the database, never the request body — a
    // tampered client-side total can't change what the order actually costs.
    const productIds = Array.from(new Set(Array.from(quantities.values()).map((q) => q.productId)));
    const { rows: products } = await client.query(
      `select id, name, size_liters, price_tzs, pieces_per_carton, carton_price_tzs
       from store_products where id = any($1::int[])`,
      [productIds],
    );
    if (products.length !== productIds.length) {
      await client.query('rollback');
      return sendJson(res, 400, { error: 'one or more products were not found' });
    }
    const byId = new Map(products.map((p) => [p.id, p]));

    // A customer can buy loose pieces, but never fewer pieces (summed across
    // piece + carton lines) than one carton's worth of that product.
    const totalPiecesByProduct = new Map<number, number>();
    for (const { productId, unitType, quantity } of quantities.values()) {
      const product = byId.get(productId)!;
      const pieces = unitType === 'carton' ? quantity * product.pieces_per_carton : quantity;
      totalPiecesByProduct.set(productId, (totalPiecesByProduct.get(productId) || 0) + pieces);
    }
    for (const [productId, pieces] of totalPiecesByProduct) {
      const product = byId.get(productId)!;
      if (pieces < product.pieces_per_carton) {
        await client.query('rollback');
        return sendJson(res, 400, {
          error: `the smallest order for ${product.name} is ${product.pieces_per_carton} piece(s) — one full carton`,
        });
      }
    }

    for (const { productId, unitType } of quantities.values()) {
      const product = byId.get(productId)!;
      if (unitType === 'carton' && product.carton_price_tzs == null) {
        await client.query('rollback');
        return sendJson(res, 400, { error: `${product.name} has no carton price configured` });
      }
    }

    let total = 0;
    const lineItems = Array.from(quantities.values()).map(({ productId, unitType, quantity }) => {
      const product = byId.get(productId)!;
      const isCarton = unitType === 'carton';
      const unitPrice = isCarton ? product.carton_price_tzs : product.price_tzs;
      const totalPieces = isCarton ? quantity * product.pieces_per_carton : quantity;
      const subtotal = unitPrice * quantity;
      total += subtotal;
      return { ...product, unitType, unitPrice, quantity, totalPieces, subtotal };
    });

    let accessToken = '';
    let order: { id: number; access_token: string; created_at: string } | undefined;
    for (;;) {
      try {
        accessToken = generateToken();
        const { rows: orderRows } = await client.query(
          `insert into store_orders
             (access_token, customer_name, phone, address, notes, latitude, longitude, location_label,
              total_tzs, payment_method, status)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'placed')
           returning id, access_token, created_at`,
          [accessToken, customerName, phone, address, notes, latitude, longitude, locationLabel, total, paymentMethod],
        );
        order = orderRows[0];
        break;
      } catch (err) {
        if (err && (err as { code?: string }).code === '23505') continue; // token collision — retry
        throw err;
      }
    }

    for (const item of lineItems) {
      await client.query(
        `insert into store_order_items
           (order_id, product_id, product_name, size_liters, unit_type, unit_price_tzs, quantity, total_pieces, subtotal_tzs)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [order!.id, item.id, item.name, item.size_liters, item.unitType, item.unitPrice, item.quantity, item.totalPieces, item.subtotal],
      );
    }

    await client.query('commit');
    sendJson(res, 201, { accessToken: order!.access_token, totalTzs: total, createdAt: order!.created_at });
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

export default withErrors(handler);
