import { maskDisplayName, redactSensitiveDetails } from '../src/lib/privacy';
import type { ItemReport, NewItemInput } from '../src/types';
import { getSessionUser } from './_lib/auth';
import { ensureSchema, getSql } from './_lib/db';
import { getQueryParam, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';
import { findServerMatchesForItem } from './_lib/matching';

type RawItemRow = ItemReport & {
  owner_full_name?: string;
  owner_avatar_url?: string | null;
};

function serializeItem(
  row: RawItemRow,
  viewerId: string | null,
  viewerRole: 'user' | 'admin' | null,
  verifiedItemIds: Set<string>
): ItemReport {
  const isPrivileged =
    viewerRole === 'admin' ||
    (viewerId !== null && row.user_id === viewerId) ||
    verifiedItemIds.has(row.id);

  return {
    id: row.id,
    user_id: row.user_id,
    item_type: row.item_type,
    title: row.title,
    category: row.category,
    description: isPrivileged ? row.description : redactSensitiveDetails(row.description),
    image_url: row.image_url,
    color: row.color,
    brand: row.brand,
    item_date: typeof row.item_date === 'string' ? row.item_date.slice(0, 10) : String(row.item_date),
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    distinguishing_features: isPrivileged ? row.distinguishing_features : '',
    custody_location: isPrivileged ? row.custody_location : null,
    contact_preference: row.contact_preference,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    owner_profile: {
      id: row.user_id,
      full_name: isPrivileged
        ? row.owner_full_name || 'Community Member'
        : maskDisplayName(row.owner_full_name),
      avatar_url: row.owner_avatar_url ?? null,
    },
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const sql = getSql();
  if (!sql) {
    return sendJson(res, 503, { error: 'Neon database is not configured.' });
  }

  await ensureSchema();
  const viewer = await getSessionUser(req);

  if (req.method === 'GET') {
    const rows = (await sql`
      SELECT i.*, p.full_name AS owner_full_name, p.avatar_url AS owner_avatar_url
      FROM public.items i
      JOIN public.profiles p ON p.id = i.user_id
      WHERE i.status <> 'removed' OR ${viewer?.role === 'admin'} OR i.user_id = ${viewer?.id ?? '00000000-0000-0000-0000-000000000000'}::uuid
      ORDER BY i.created_at DESC
    `) as RawItemRow[];

    const verifiedItemIds = new Set<string>();
    if (viewer) {
      const verifiedMatches = (await sql`
        SELECT m.lost_item_id, m.found_item_id
        FROM public.matches m
        JOIN public.items li ON li.id = m.lost_item_id
        JOIN public.items fi ON fi.id = m.found_item_id
        WHERE m.status IN ('verified', 'recovered')
          AND (li.user_id = ${viewer.id} OR fi.user_id = ${viewer.id})
      `) as Array<{ lost_item_id: string; found_item_id: string }>;
      for (const m of verifiedMatches) {
        verifiedItemIds.add(m.lost_item_id);
        verifiedItemIds.add(m.found_item_id);
      }
    }

    const items = rows.map((r) =>
      serializeItem(r, viewer?.id ?? null, viewer?.role ?? null, verifiedItemIds)
    );

    const statsRows = (await sql`
      SELECT
        (SELECT COUNT(*)::int FROM public.items WHERE status <> 'removed') AS items_reported,
        (SELECT COUNT(*)::int FROM public.matches WHERE status <> 'dismissed') AS items_matched,
        (SELECT COUNT(*)::int FROM public.items WHERE status = 'recovered') AS items_recovered
    `) as Array<{ items_reported: number; items_matched: number; items_recovered: number }>;

    const s = statsRows[0];
    return sendJson(res, 200, {
      items,
      stats: s
        ? {
            itemsReported: Number(s.items_reported),
            itemsMatched: Number(s.items_matched),
            itemsRecovered: Number(s.items_recovered),
          }
        : undefined,
    });
  }

  if (!viewer) {
    return sendJson(res, 401, { error: 'Authentication required.' });
  }

  if (req.method === 'POST') {
    let body: NewItemInput & { targetMatchItemId?: string };
    try {
      body = await readJsonBody<NewItemInput & { targetMatchItemId?: string }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    const title = (body.title ?? '').trim() || (body.image_url ? 'Reported Item (Photo Attached)' : '');
    if (title.length < 2) {
      return sendJson(res, 400, { error: 'Please provide an item name or attach a photo.' });
    }

    const description = (body.description ?? '').trim() || `Reported ${body.item_type} item: ${title}`;
    const location = (body.location ?? '').trim() || 'Campus / Community';
    const itemDate = body.item_date || new Date().toISOString().slice(0, 10);
    const custodyLocation =
      body.item_type === 'found'
        ? (body.custody_location ?? '').trim() || 'With Finder (Coordinate after verification)'
        : null;

    const inserted = (await sql`
      INSERT INTO public.items (
        user_id, item_type, title, category, description, image_url,
        color, brand, item_date, location, latitude, longitude,
        distinguishing_features, custody_location, contact_preference, status
      ) VALUES (
        ${viewer.id}, ${body.item_type}, ${title}, ${body.category || 'Other'},
        ${description}, ${body.image_url ?? null}, ${body.color ?? ''}, ${body.brand ?? ''},
        ${itemDate}, ${location}, ${body.latitude ?? null}, ${body.longitude ?? null},
        ${body.distinguishing_features ?? ''}, ${custodyLocation},
        ${body.contact_preference ?? 'in_app'}, 'active'
      )
      RETURNING *
    `) as RawItemRow[];

    const newItem = {
      ...inserted[0],
      owner_profile: {
        id: viewer.id,
        full_name: viewer.full_name,
        avatar_url: viewer.avatar_url,
      },
    } as ItemReport;

    const allRows = (await sql`
      SELECT * FROM public.items WHERE status = 'active' ORDER BY created_at DESC
    `) as ItemReport[];

    const candidates = await findServerMatchesForItem(newItem, allRows, true);
    const matchesCreated = [];

    for (const c of candidates) {
      const mRows = await sql`
        INSERT INTO public.matches (lost_item_id, found_item_id, match_score, matching_reasons, status)
        VALUES (${c.lostItem.id}, ${c.foundItem.id}, ${c.score}, ${JSON.stringify(c.breakdown)}::jsonb, 'pending')
        ON CONFLICT (lost_item_id, found_item_id) DO UPDATE
        SET match_score = EXCLUDED.match_score, matching_reasons = EXCLUDED.matching_reasons
        RETURNING *
      `;
      const m = mRows[0];
      if (m) {
        matchesCreated.push({ ...m, lost_item: c.lostItem, found_item: c.foundItem });
        await sql`
          INSERT INTO public.notifications (user_id, match_id, title, message)
          VALUES
            (${c.lostItem.user_id}, ${m.id}, ${`AI Match Found (${Math.round(c.score)}%)`}, ${`Found item "${c.foundItem.title}" may match your lost "${c.lostItem.title}".`}),
            (${c.foundItem.user_id}, ${m.id}, ${`AI Match Found (${Math.round(c.score)}%)`}, ${`Your found item "${c.foundItem.title}" matches a lost report for "${c.lostItem.title}".`})
        `;
      }
    }

    return sendJson(res, 201, { item: newItem, matchesCreated });
  }

  if (req.method === 'PATCH') {
    let body: { id?: string; updates?: Partial<NewItemInput> };
    try {
      body = await readJsonBody<{ id?: string; updates?: Partial<NewItemInput> }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    const itemId = body.id;
    if (!itemId) return sendJson(res, 400, { error: 'Item id is required.' });

    const existingRows = (await sql`SELECT * FROM public.items WHERE id = ${itemId} LIMIT 1`) as ItemReport[];
    const existing = existingRows[0];
    if (!existing) return sendJson(res, 404, { error: 'Report not found.' });
    if (existing.user_id !== viewer.id && viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'You can only edit your own reports.' });
    }

    const u = body.updates ?? {};
    const updatedRows = (await sql`
      UPDATE public.items
      SET
        title = ${u.title?.trim() ?? existing.title},
        category = ${u.category ?? existing.category},
        description = ${u.description?.trim() ?? existing.description},
        image_url = ${u.image_url !== undefined ? u.image_url : existing.image_url},
        color = ${u.color !== undefined ? u.color.trim() : existing.color},
        brand = ${u.brand !== undefined ? u.brand.trim() : existing.brand},
        item_date = ${u.item_date ?? existing.item_date},
        location = ${u.location?.trim() ?? existing.location},
        latitude = ${u.latitude !== undefined ? u.latitude : existing.latitude},
        longitude = ${u.longitude !== undefined ? u.longitude : existing.longitude},
        distinguishing_features = ${u.distinguishing_features !== undefined ? u.distinguishing_features.trim() : existing.distinguishing_features},
        custody_location = ${u.custody_location !== undefined ? u.custody_location : existing.custody_location},
        updated_at = NOW()
      WHERE id = ${itemId}
      RETURNING *
    `) as ItemReport[];

    const updatedItem = updatedRows[0];
    const allRows = (await sql`SELECT * FROM public.items WHERE status = 'active'`) as ItemReport[];
    const candidates = await findServerMatchesForItem(updatedItem, allRows, true);

    const validKeys = new Set(candidates.map((c) => `${c.lostItem.id}::${c.foundItem.id}`));
    const existingMatches = (await sql`
      SELECT * FROM public.matches
      WHERE (lost_item_id = ${itemId} OR found_item_id = ${itemId})
    `) as Array<{ id: string; lost_item_id: string; found_item_id: string; status: string }>;

    for (const em of existingMatches) {
      if (em.status === 'pending' && !validKeys.has(`${em.lost_item_id}::${em.found_item_id}`)) {
        await sql`DELETE FROM public.matches WHERE id = ${em.id}`;
      }
    }

    let matchesCreated = 0;
    for (const c of candidates) {
      const hit = existingMatches.find(
        (m) => m.lost_item_id === c.lostItem.id && m.found_item_id === c.foundItem.id
      );
      if (hit) {
        if (hit.status === 'pending') {
          await sql`
            UPDATE public.matches
            SET match_score = ${c.score}, matching_reasons = ${JSON.stringify(c.breakdown)}::jsonb
            WHERE id = ${hit.id}
          `;
        }
      } else {
        matchesCreated++;
        await sql`
          INSERT INTO public.matches (lost_item_id, found_item_id, match_score, matching_reasons, status)
          VALUES (${c.lostItem.id}, ${c.foundItem.id}, ${c.score}, ${JSON.stringify(c.breakdown)}::jsonb, 'pending')
        `;
      }
    }

    return sendJson(res, 200, { item: updatedItem, matchesCreated });
  }

  if (req.method === 'DELETE') {
    const itemId = getQueryParam(req, 'id');
    if (!itemId) return sendJson(res, 400, { error: 'Item id query parameter is required.' });

    const existingRows = (await sql`SELECT * FROM public.items WHERE id = ${itemId} LIMIT 1`) as ItemReport[];
    const existing = existingRows[0];
    if (!existing) return sendJson(res, 404, { error: 'Report not found.' });
    if (existing.user_id !== viewer.id && viewer.role !== 'admin') {
      return sendJson(res, 403, { error: 'You can only delete your own reports.' });
    }

    await sql`DELETE FROM public.items WHERE id = ${itemId}`;
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
