-- LostAndFound Supabase Initial Schema Migration
-- Includes tables, constraints, indexes, triggers, storage bucket, and strict Row Level Security (RLS).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Anonymous User',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function to check admin role without recursive RLS evaluation
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Trigger to create profile automatically on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'User'),
    NEW.raw_user_meta_data->>'avatar_url',
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 2. ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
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
  description TEXT NOT NULL CHECK (char_length(description) >= 5),
  image_url TEXT,
  color TEXT NOT NULL DEFAULT '',
  brand TEXT NOT NULL DEFAULT '',
  item_date DATE NOT NULL,
  location TEXT NOT NULL CHECK (char_length(location) >= 2),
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

CREATE OR REPLACE FUNCTION public.update_items_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_items_updated_at ON public.items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.update_items_updated_at();

-- ============================================================
-- 3. MATCHES TABLE
-- ============================================================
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

-- ============================================================
-- 4. NOTIFICATIONS TABLE
-- ============================================================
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

-- ============================================================
-- 5. VERIFICATION REQUESTS TABLE
-- ============================================================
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

-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile without changing role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- Items Policies
CREATE POLICY "Active items are publicly viewable; owners and admins see all"
  ON public.items FOR SELECT
  USING (
    status IN ('active', 'matched', 'recovered')
    OR auth.uid() = user_id
    OR public.is_admin()
  );

CREATE POLICY "Authenticated users can create their own items"
  ON public.items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners and admins can update items"
  ON public.items FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Owners and admins can delete items"
  ON public.items FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- Matches Policies
CREATE POLICY "Users can view matches for their items or admins view all"
  ON public.matches FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.items i
      WHERE (i.id = lost_item_id OR i.id = found_item_id) AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated item owners can create matches"
  ON public.matches FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE (i.id = lost_item_id OR i.id = found_item_id) AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "Involved users and admins can update matches"
  ON public.matches FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.items i
      WHERE (i.id = lost_item_id OR i.id = found_item_id) AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "Involved users and admins can delete matches"
  ON public.matches FOR DELETE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.items i
      WHERE (i.id = lost_item_id OR i.id = found_item_id) AND i.user_id = auth.uid()
    )
  );

-- Notifications Policies
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Authenticated users can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- Verification Requests Policies
CREATE POLICY "Participants and admins can view verification requests"
  ON public.verification_requests FOR SELECT
  USING (
    auth.uid() = requester_id
    OR auth.uid() = receiver_id
    OR public.is_admin()
  );

CREATE POLICY "Requesters can submit verification requests"
  ON public.verification_requests FOR INSERT
  WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Receivers and admins can update verification status"
  ON public.verification_requests FOR UPDATE
  USING (auth.uid() = receiver_id OR public.is_admin())
  WITH CHECK (auth.uid() = receiver_id OR public.is_admin());

-- ============================================================
-- 7. STORAGE BUCKET FOR ITEM IMAGES
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-images',
  'item-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for item images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'item-images');

CREATE POLICY "Authenticated users can upload item images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'item-images'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can delete their own item images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'item-images'
    AND auth.uid() = owner
  );

-- ============================================================
-- 8. REALTIME PUBLICATION
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'matches'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
  END IF;
END $$;
