import { neon } from '@neondatabase/serverless';

export function getDatabaseUrl(): string | null {
  const url = (process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL ?? '').trim();
  if (!url || !url.startsWith('postgres')) return null;
  return url;
}

export function getSql() {
  const url = getDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

let schemaReadyPromise: Promise<void> | null = null;

export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) return;

  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;

      await sql`
        CREATE TABLE IF NOT EXISTS public.profiles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          full_name TEXT NOT NULL DEFAULT 'Community Member',
          avatar_url TEXT,
          role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS public.items (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          image_url TEXT,
          color TEXT NOT NULL DEFAULT '',
          brand TEXT NOT NULL DEFAULT '',
          item_date DATE NOT NULL DEFAULT CURRENT_DATE,
          location TEXT NOT NULL DEFAULT 'Campus / Community',
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION,
          distinguishing_features TEXT NOT NULL DEFAULT '',
          custody_location TEXT,
          contact_preference TEXT DEFAULT 'in_app',
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'matched', 'recovered', 'removed')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS public.matches (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          lost_item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
          found_item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
          match_score NUMERIC(5, 2) NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
          matching_reasons JSONB NOT NULL DEFAULT '{}'::jsonb,
          status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'dismissed', 'recovered')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT unique_lost_found_pair UNIQUE (lost_item_id, found_item_id),
          CONSTRAINT different_items CHECK (lost_item_id <> found_item_id)
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS public.verification_requests (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
          requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS public.notifications (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          is_read BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }

  await schemaReadyPromise;
}
