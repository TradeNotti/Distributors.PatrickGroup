import type { IncomingMessage, ServerResponse } from 'node:http';

export type Req = IncomingMessage & { method?: string; url?: string };
export type Res = ServerResponse;

export function sendJson(res: Res, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function readJsonBody<T = Record<string, unknown>>(req: Req): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as T) : ({} as T);
}

/** Wraps a handler so any thrown/rejected error becomes a JSON {error}
 *  response instead of Vercel's generic HTML error page — keeps failures
 *  (bad env vars, a DB that's unreachable, etc.) visible and debuggable
 *  from the client instead of surfacing as an opaque blank screen. */
export function withErrors(fn: (req: Req, res: Res) => Promise<void>) {
  return async (req: Req, res: Res) => {
    try {
      await fn(req, res);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: err instanceof Error ? err.message : 'internal error' });
    }
  };
}
