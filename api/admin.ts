import { getSessionUser } from './_lib/auth';
import { ensureSchema, getSql } from './_lib/db';
import { getQueryParam, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';
import type { ItemStatus } from '../src/types';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const sql = getSql();
  if (!sql) {
    return sendJson(res, 503, { error: 'Neon database is not configured.' });
  }

  await ensureSchema();
  const viewer = await getSessionUser(req);
  if (!viewer || viewer.role !== 'admin') {
    return sendJson(res, 403, { error: 'Admin access required.' });
  }

  if (req.method === 'GET') {
    const profiles = await sql`
      SELECT id, email, full_name, avatar_url, role, created_at
      FROM public.profiles
      ORDER BY created_at DESC
    `;
    return sendJson(res, 200, { profiles });
  }

  if (req.method === 'PATCH') {
    let body: { itemId?: string; status?: ItemStatus };
    try {
      body = await readJsonBody<{ itemId?: string; status?: ItemStatus }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }
    if (!body.itemId || !body.status) {
      return sendJson(res, 400, { error: 'itemId and status required.' });
    }
    await sql`
      UPDATE public.items
      SET status = ${body.status}, updated_at = NOW()
      WHERE id = ${body.itemId}
    `;
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'DELETE') {
    const itemId = getQueryParam(req, 'id');
    if (!itemId) return sendJson(res, 400, { error: 'id query parameter required.' });
    await sql`DELETE FROM public.items WHERE id = ${itemId}`;
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
