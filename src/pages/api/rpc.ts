import type { APIRoute } from 'astro';
import { ApiError, dispatch } from '../../lib/server/api';

export const prerender = false;

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export const POST: APIRoute = async (ctx) => {
  const { request, cookies, url } = ctx;
  // Same-origin only: the session cookie must not be usable from another site.
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host)) return json(403, { error: 'Cross-origin request refused' });
  let body: { method?: unknown; params?: unknown };
  try {
    const text = await request.text();
    if (text.length > 400_000) return json(413, { error: 'Request too large' });
    body = JSON.parse(text);
  } catch { return json(400, { error: 'Invalid JSON' }); }
  if (typeof body.method !== 'string') return json(400, { error: 'Missing method' });
  let ip = 'unknown';
  // Reading clientAddress throws on adapters that cannot provide it, so never destructure it.
  try { ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? ctx.clientAddress; } catch { /* not available on every adapter */ }
  try {
    const result = await dispatch({ cookies, url, ip }, body.method, (body.params && typeof body.params === 'object' ? body.params : {}) as Record<string, unknown>);
    return json(200, result ?? {});
  } catch (e) {
    if (e instanceof ApiError) return json(e.status, { error: e.message });
    console.error(`[rpc] ${body.method} failed`, e);
    return json(500, { error: 'Something went wrong on our side. Please try again.' });
  }
};
