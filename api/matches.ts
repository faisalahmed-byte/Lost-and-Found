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
    const matches =
      viewer.role === 'admin'
        ? await sql`SELECT * FROM public.matches ORDER BY created_at DESC`
        : await sql`
            SELECT m.*
            FROM public.matches m
            JOIN public.items li ON li.id = m.lost_item_id
            JOIN public.items fi ON fi.id = m.found_item_id
            WHERE li.user_id = ${viewer.id} OR fi.user_id = ${viewer.id}
            ORDER BY m.created_at DESC
          `;
    return sendJson(res, 200, { matches });
  }

  if (req.method === 'POST') {
    let body: { lostItemId?: string; foundItemId?: string; score?: number; breakdown?: unknown };
    try {
      body = await readJsonBody<{
        lostItemId?: string;
        foundItemId?: string;
        score?: number;
        breakdown?: unknown;
      }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    if (!body.lostItemId || !body.foundItemId || body.lostItemId === body.foundItemId) {
      return sendJson(res, 400, { error: 'Distinct lostItemId and foundItemId are required.' });
    }

    const itemRows = (await sql`
      SELECT id, user_id, item_type FROM public.items WHERE id IN (${body.lostItemId}, ${body.foundItemId})
    `) as Array<{ id: string; user_id: string; item_type: string }>;
    const lostRow = itemRows.find((r) => r.id === body.lostItemId && r.item_type === 'lost');
    const foundRow = itemRows.find((r) => r.id === body.foundItemId && r.item_type === 'found');
    if (!lostRow || !foundRow) {
      return sendJson(res, 404, { error: 'Lost and found items could not be verified.' });
    }
    if (lostRow.user_id !== viewer.id && foundRow.user_id !== viewer.id && viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'You must own one of the matched items.' });
    }

    const score = typeof body.score === 'number' ? Math.max(0, Math.min(100, body.score)) : 75;
    const breakdown = body.breakdown ?? {
      categoryScore: 100,
      descriptionScore: 70,
      titleScore: 70,
      locationScore: 70,
      dateScore: 80,
      colorBrandScore: 60,
      semanticProvider: 'local-tfidf',
      reasons: ['Direct claim link'],
    };

    const upserted = await sql`
      INSERT INTO public.matches (lost_item_id, found_item_id, match_score, matching_reasons, status)
      VALUES (${body.lostItemId}, ${body.foundItemId}, ${score}, ${JSON.stringify(breakdown)}::jsonb, 'pending')
      ON CONFLICT (lost_item_id, found_item_id) DO UPDATE
      SET match_score = GREATEST(public.matches.match_score, EXCLUDED.match_score)
      RETURNING *
    `;

    return sendJson(res, 201, { match: upserted[0] });
  }

  if (req.method === 'PATCH') {
    let body: { matchId?: string; status?: 'dismissed' };
    try {
      body = await readJsonBody<{ matchId?: string; status?: 'dismissed' }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    if (!body.matchId || body.status !== 'dismissed') {
      return sendJson(res, 400, { error: 'matchId and status="dismissed" required.' });
    }
    if (viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'Only administrators can dismiss AI matches.' });
    }

    const updated = await sql`
      UPDATE public.matches m
      SET status = 'dismissed'
      WHERE m.id = ${body.matchId}
      RETURNING m.*
    `;
    if (updated.length === 0) {
      return sendJson(res, 404, { error: 'Match not found or unauthorized.' });
    }
    return sendJson(res, 200, { match: updated[0] });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
