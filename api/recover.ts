import { getSessionUser } from './_lib/auth';
import { ensureSchema, getSql } from './_lib/db';
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const sql = getSql();
  if (!sql) {
    return sendJson(res, 503, { error: 'Neon database is not configured.' });
  }

  await ensureSchema();
  const viewer = await getSessionUser(req);
  if (!viewer) {
    return sendJson(res, 401, { error: 'Authentication required.' });
  }

  let body: { itemId?: string; matchId?: string };
  try {
    body = await readJsonBody<{ itemId?: string; matchId?: string }>(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  const targetItemId = body.itemId;
  if (!targetItemId) {
    return sendJson(res, 400, { error: 'itemId is required.' });
  }

  const itemRows = (await sql`
    SELECT * FROM public.items WHERE id = ${targetItemId} LIMIT 1
  `) as Array<{ id: string; user_id: string; title: string }>;
  const targetItem = itemRows[0];
  if (!targetItem) {
    return sendJson(res, 404, { error: 'Item not found.' });
  }
  if (targetItem.user_id !== viewer.id && viewer.role !== 'admin') {
    return sendJson(res, 403, {
      error: 'Security policy: You cannot mark another user’s report as recovered.',
    });
  }

  const relatedMatches = (await sql`
    SELECT m.*, li.user_id AS lost_user_id, fi.user_id AS found_user_id
    FROM public.matches m
    JOIN public.items li ON li.id = m.lost_item_id
    JOIN public.items fi ON fi.id = m.found_item_id
    WHERE (m.lost_item_id = ${targetItemId} OR m.found_item_id = ${targetItemId})
      AND m.status <> 'dismissed'
  `) as Array<{
    id: string;
    lost_item_id: string;
    found_item_id: string;
    status: string;
    lost_user_id: string;
    found_user_id: string;
  }>;

  if (viewer.role !== 'admin') {
    const hasVerified = relatedMatches.some(
      (m) => m.status === 'verified' && (!body.matchId || m.id === body.matchId)
    );
    if (relatedMatches.length > 0 && !hasVerified) {
      return sendJson(res, 400, {
        error: 'Ownership verification must be approved before marking an active match as recovered.',
      });
    }
  }

  // Closed-loop recovery: mark target item, verified paired match(es), AND counterpart item recovered!
  const recoveredItemIds = new Set<string>([targetItemId]);
  for (const m of relatedMatches) {
    const isTargetMatch = body.matchId ? m.id === body.matchId : m.status === 'verified';
    if (isTargetMatch || relatedMatches.length === 1) {
      recoveredItemIds.add(m.lost_item_id);
      recoveredItemIds.add(m.found_item_id);
      await sql`UPDATE public.matches SET status = 'recovered' WHERE id = ${m.id}`;

      const otherUserId = m.lost_user_id === viewer.id ? m.found_user_id : m.lost_user_id;
      if (otherUserId && otherUserId !== viewer.id) {
        await sql`
          INSERT INTO public.notifications (user_id, match_id, title, message)
          VALUES (
            ${otherUserId},
            ${m.id},
            'Item Marked as Recovered!',
            ${`"${targetItem.title}" has been confirmed recovered and closed.`}
          )
        `;
      }
    } else if (m.status === 'pending') {
      await sql`UPDATE public.matches SET status = 'dismissed' WHERE id = ${m.id}`;
    }
  }

  for (const id of recoveredItemIds) {
    await sql`UPDATE public.items SET status = 'recovered', updated_at = NOW() WHERE id = ${id}`;
  }

  return sendJson(res, 200, { ok: true, recoveredItemIds: Array.from(recoveredItemIds) });
}
