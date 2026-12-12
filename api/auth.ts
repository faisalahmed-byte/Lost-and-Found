import {
  clearSessionCookie,
  getSessionUser,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from './_lib/auth';
import { ensureSchema, getSql } from './_lib/db';
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';

interface AuthBody {
  action?: 'login' | 'signup' | 'logout' | 'update-profile';
  email?: string;
  password?: string;
  fullName?: string;
  avatarUrl?: string | null;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const sql = getSql();
  if (!sql) {
    return sendJson(res, 503, { error: 'Neon database is not configured.' });
  }

  await ensureSchema();

  if (req.method === 'GET') {
    const user = await getSessionUser(req);
    return sendJson(res, 200, { user });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body: AuthBody = {};
  try {
    body = await readJsonBody<AuthBody>(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  if (body.action === 'logout') {
    clearSessionCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  if (body.action === 'signup') {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const fullName = (body.fullName ?? '').trim();

    if (!email || !email.includes('@')) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (fullName.length < 2) {
      return sendJson(res, 400, { error: 'Full name must be at least 2 characters.' });
    }
    if (password.length < 6) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
    }

    const existing = await sql`SELECT id FROM public.profiles WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return sendJson(res, 409, { error: 'An account with this email already exists.' });
    }

    // First user in a fresh Neon DB becomes admin so someone can moderate immediately
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM public.profiles`;
    const isFirstUser = Number((countRows[0] as { cnt: number } | undefined)?.cnt ?? 0) === 0;
    const role = isFirstUser ? 'admin' : 'user';

    const passwordHash = hashPassword(password);
    const inserted = await sql`
      INSERT INTO public.profiles (email, password_hash, full_name, role)
      VALUES (${email}, ${passwordHash}, ${fullName}, ${role})
      RETURNING id, email, full_name, avatar_url, role, created_at
    `;
    const user = inserted[0];
    setSessionCookie(res, String(user.id));
    return sendJson(res, 201, { user });
  }

  if (body.action === 'login') {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    if (!email || !password) {
      return sendJson(res, 400, { error: 'Email and password are required.' });
    }

    const rows = await sql`
      SELECT id, email, password_hash, full_name, avatar_url, role, created_at
      FROM public.profiles
      WHERE email = ${email}
      LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          avatar_url: string | null;
          role: 'user' | 'admin';
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }

    setSessionCookie(res, row.id);
    const { password_hash: _ignored, ...user } = row;
    return sendJson(res, 200, { user });
  }

  if (body.action === 'update-profile') {
    const current = await getSessionUser(req);
    if (!current) {
      return sendJson(res, 401, { error: 'Authentication required.' });
    }
    const cleanName = (body.fullName ?? '').trim();
    if (cleanName.length < 2) {
      return sendJson(res, 400, { error: 'Full name must be at least 2 characters.' });
    }
    const avatarUrl = body.avatarUrl !== undefined ? body.avatarUrl : current.avatar_url;
    const updated = await sql`
      UPDATE public.profiles
      SET full_name = ${cleanName}, avatar_url = ${avatarUrl}
      WHERE id = ${current.id}
      RETURNING id, email, full_name, avatar_url, role, created_at
    `;
    return sendJson(res, 200, { user: updated[0] });
  }

  return sendJson(res, 400, { error: 'Unknown auth action.' });
}
