import { db } from './_lib/db.js';
import { sendJson, withErrors } from './_lib/http.js';
import type { Req, Res } from './_lib/http.js';

async function handler(req: Req, res: Res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' });

  const { rows } = await db().query(
    `select id, slug, name, size_liters::float8 as size_liters, price_tzs,
            pieces_per_carton, carton_price_tzs, image_path
     from store_products
     order by sort_order asc, id asc`,
  );
  sendJson(res, 200, rows);
}

export default withErrors(handler);
