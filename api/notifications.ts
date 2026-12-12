import { getSessionUser } from './_lib/auth';
import { ensureSchema, getSql } from './_lib/db';
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const sql = getSql();
  if (!sql) {
    return sendJson(res, 503, { error: 'Neon database is not configured.' });
  }

  await ensureSchema();
  const viewer = await getSessionUser(req);
  if (!viewer) {
    return sendJson(res, 401, { error: 'Authentication required.' });
  }

  if (req.method === 'GET') {
    const notifications = await sql`
      SELECT * FROM public.notifications
      WHERE user_id = ${viewer.id}
      ORDER BY created_at DESC
    `;
    return sendJson(res, 200, { notifications });
  }

  if (req.method === 'PATCH') {
    let body: { notificationId?: string; markAll?: boolean };
    try {
      body = await readJsonBody<{ notificationId?: string; markAll?: boolean }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    if (body.markAll) {
      await sql`
        UPDATE public.notifications
        SET is_read = TRUE
        WHERE user_id = ${viewer.id} AND is_read = FALSE
      `;
      return sendJson(res, 200, { ok: true });
    }

    if (!body.notificationId) {
      return sendJson(res, 400, { error: 'notificationId or markAll=true required.' });
    }

    await sql`
      UPDATE public.notifications
      SET is_read = TRUE
      WHERE id = ${body.notificationId} AND user_id = ${viewer.id}
    `;
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
