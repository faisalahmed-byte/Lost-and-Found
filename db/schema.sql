-- ClaimDesk (Lost & Found Recovery Platform) — Neon PostgreSQL Schema
-- Run manually in Neon SQL Editor or let the API auto-bootstrap it on first request.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Community Member',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  title TEXT NOT NULL CHECK (char_length(title) >= 2 AND char_length(title) <= 160),
  category TEXT NOT NULL CHECK (
    category IN (
      'Electronics',
      'Wallets & Money',
      'ID Cards',
      'Bags',
      'Keys',
      'Books & Stationery',
      'Clothing',
      'Jewelry',
      'Accessories',
      'Other'
    )
  ),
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
);

CREATE INDEX IF NOT EXISTS idx_items_type_status_category ON public.items (item_type, status, category);
CREATE INDEX IF NOT EXISTS idx_items_user_id ON public.items (user_id);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON public.items (created_at DESC);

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
);

CREATE INDEX IF NOT EXISTS idx_matches_lost_item ON public.matches (lost_item_id);
CREATE INDEX IF NOT EXISTS idx_matches_found_item ON public.matches (found_item_id);
CREATE INDEX IF NOT EXISTS idx_matches_score ON public.matches (match_score DESC);

CREATE TABLE IF NOT EXISTS public.verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(message) >= 5),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verification_match_id ON public.verification_requests (match_id);
CREATE INDEX IF NOT EXISTS idx_verification_participants ON public.verification_requests (requester_id, receiver_id);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications (user_id, is_read, created_at DESC);
