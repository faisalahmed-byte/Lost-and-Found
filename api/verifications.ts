import { maskDisplayName } from '../src/lib/privacy';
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
    const rows = (await sql`
      SELECT v.*, p.full_name AS requester_full_name, p.avatar_url AS requester_avatar_url
      FROM public.verification_requests v
      JOIN public.profiles p ON p.id = v.requester_id
      WHERE v.requester_id = ${viewer.id} OR v.receiver_id = ${viewer.id} OR ${viewer.role === 'admin'}
      ORDER BY v.created_at DESC
    `) as Array<Record<string, unknown>>;

    const verifications = rows.map((r) => ({
      id: r.id,
      match_id: r.match_id,
      requester_id: r.requester_id,
      receiver_id: r.receiver_id,
      message: r.message,
      status: r.status,
      created_at: r.created_at,
      requester_profile: {
        id: r.requester_id,
        full_name:
          r.requester_id === viewer.id || viewer.role === 'admin'
            ? String(r.requester_full_name ?? 'User')
            : maskDisplayName(String(r.requester_full_name ?? '')),
        avatar_url: (r.requester_avatar_url as string | null) ?? null,
      },
    }));

    return sendJson(res, 200, { verifications });
  }

  if (req.method === 'POST') {
    let body: { matchId?: string; message?: string };
    try {
      body = await readJsonBody<{ matchId?: string; message?: string }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    const message = (body.message ?? '').trim();
    if (!body.matchId || message.length < 5) {
      return sendJson(res, 400, {
        error: 'Please include at least 5 characters describing ownership proof.',
      });
    }

    const matchRows = (await sql`
      SELECT m.id, li.user_id AS lost_user_id, fi.user_id AS found_user_id, fi.title AS found_title
      FROM public.matches m
      JOIN public.items li ON li.id = m.lost_item_id
      JOIN public.items fi ON fi.id = m.found_item_id
      WHERE m.id = ${body.matchId}
      LIMIT 1
    `) as Array<{ id: string; lost_user_id: string; found_user_id: string; found_title: string }>;

    const match = matchRows[0];
    if (!match) return sendJson(res, 404, { error: 'Match record not found.' });

    if (viewer.id !== match.lost_user_id && viewer.id !== match.found_user_id && viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'Only match participants can submit verification.' });
    }

    const receiverId = viewer.id === match.lost_user_id ? match.found_user_id : match.lost_user_id;
    if (receiverId === viewer.id) {
      return sendJson(res, 400, { error: 'Cannot send a verification request to yourself.' });
    }

    const inserted = await sql`
      INSERT INTO public.verification_requests (match_id, requester_id, receiver_id, message, status)
      VALUES (${match.id}, ${viewer.id}, ${receiverId}, ${message}, 'pending')
      RETURNING *
    `;

    await sql`
      INSERT INTO public.notifications (user_id, match_id, title, message)
      VALUES (
        ${receiverId},
        ${match.id},
        'New Ownership Verification Request',
        ${`A user submitted ownership details for "${match.found_title}". Review and respond in Match Details.`}
      )
    `;

    return sendJson(res, 201, { verification: inserted[0] });
  }

  if (req.method === 'PATCH') {
    let body: { requestId?: string; status?: 'approved' | 'rejected' };
    try {
      body = await readJsonBody<{ requestId?: string; status?: 'approved' | 'rejected' }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    if (!body.requestId || (body.status !== 'approved' && body.status !== 'rejected')) {
      return sendJson(res, 400, { error: 'requestId and status (approved|rejected) required.' });
    }

    const reqRows = (await sql`
      SELECT v.*, m.lost_item_id, m.found_item_id
      FROM public.verification_requests v
      JOIN public.matches m ON m.id = v.match_id
      WHERE v.id = ${body.requestId}
      LIMIT 1
    `) as Array<{
      id: string;
      match_id: string;
      requester_id: string;
      receiver_id: string;
      lost_item_id: string;
      found_item_id: string;
    }>;

    const verReq = reqRows[0];
    if (!verReq) return sendJson(res, 404, { error: 'Verification request not found.' });
    if (verReq.receiver_id !== viewer.id && viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'Only the receiving party can approve or decline.' });
    }

    await sql`
      UPDATE public.verification_requests
      SET status = ${body.status}
      WHERE id = ${verReq.id}
    `;

    if (body.status === 'approved') {
      await sql`UPDATE public.matches SET status = 'verified' WHERE id = ${verReq.match_id}`;
      await sql`
        UPDATE public.items
        SET status = 'matched', updated_at = NOW()
        WHERE id IN (${verReq.lost_item_id}, ${verReq.found_item_id})
          AND status = 'active'
      `;
    }

    await sql`
      INSERT INTO public.notifications (user_id, match_id, title, message)
      VALUES (
        ${verReq.requester_id},
        ${verReq.match_id},
        ${body.status === 'approved' ? 'Ownership Verification Approved!' : 'Verification Request Declined'},
        ${
          body.status === 'approved'
            ? 'Your verification details were confirmed! Custody and handoff details are now unlocked.'
            : 'The finder could not confirm ownership from those details. You may submit clearer clues.'
        }
      )
    `;

    return sendJson(res, 200, { ok: true, status: body.status });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
