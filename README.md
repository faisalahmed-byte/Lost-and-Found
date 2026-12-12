# LostAndFound

> **"Lost something? Let AI help you find it."**

LostAndFound is an AI-powered lost and found platform built for hackathons and real-world deployment. It automatically connects lost-item reports with found-item reports using a weighted 6-factor AI matching engine, privacy-first ownership verification, real-time notifications, and an admin moderation console.

---

## Key Features

- **Landing Page & Live Statistics**: Clean SaaS interface showing workflow steps, recent community reports, and live platform metrics.
- **Authentication & RBAC**: Supabase Auth (Email/Password, Google OAuth, Password Reset) with role-based access control (`user` and `admin`).
- **Graceful Hackathon Demo Mode**: Works immediately with zero configuration or API keys using a rich local dataset, interactive Demo Account Switcher (`User` vs `Admin`), and browser persistence. Never mixes demo data with live Supabase data.
- **Lost & Found Reporting**: Validated forms with drag-and-drop image upload + preview (Supabase Storage `item-images`), optional GPS coordinates, private distinguishing clues, and custody location tracking.
- **6-Factor AI Automatic Matching Engine**:
  - Category similarity (**25%**)
  - Semantic description similarity (**30%**) — Gemini embeddings via `/api/semantic-similarity` with automatic local TF-IDF + synonym cosine similarity fallback
  - Item name similarity (**15%**)
  - Location similarity (**15%**) — Haversine GPS distance + location text tokens
  - Date proximity (**10%**)
  - Color & brand similarity (**5%**)
  - Automatic matching on create, recalculation on edit, duplicate prevention, and `>= 60%` confidence threshold.
- **Privacy-First Ownership Verification**:
  - Automatically redacts emails, phone numbers, and serial/ID numbers in public descriptions.
  - Hides private distinguishing clues until ownership verification is approved.
  - Only report owners (or admins) can mark items as recovered.
- **Real-Time Notifications & Admin Console**: Supabase Realtime subscriptions for match alerts, verification requests, and admin content moderation.

---

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, shadcn/ui-style components, Lucide React
- **Backend / Database / Auth / Storage / Realtime**: Supabase (PostgreSQL + RLS + Storage + Realtime)
- **AI Matching**: Gemini Embeddings (`text-embedding-004` via Vercel serverless `/api/semantic-similarity`) + local TF-IDF semantic cosine similarity fallback
- **Deployment**: Vercel

---

## Project Structure

```text
api/
  semantic-similarity.ts     # Server-side Gemini embeddings endpoint (keeps GEMINI_API_KEY secret)
src/
  components/
    items/                   # ItemCard, ItemDetailModal, ItemForm
    layout/                  # AppLayout, BrandLogo, ProtectedRoute
    matches/                 # MatchCard
    ui/                      # Reusable UI primitives (Button, Card, Badge, Modal, Progress, etc.)
  context/
    AppContext.tsx           # Unified Supabase + Demo Mode state, matching orchestration, auth
    ToastContext.tsx         # Toast notifications
  data/
    demoData.ts              # Realistic sample profiles, items, matches, notifications
  lib/
    matching.ts              # 6-factor weighted AI matching engine
    privacy.ts               # Redaction, name masking, image file validation
    supabase.ts              # Supabase client initialization
    utils.ts                 # Date formatting & helpers
  pages/                     # All 13 application pages
supabase/
  migrations/
    001_initial_schema.sql   # Tables, triggers, indexes, RLS policies, storage bucket, realtime
```

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-gemini-api-key
```

> **Security Note:** Never expose `GEMINI_API_KEY` or any Supabase `service_role` key with a `VITE_` prefix. `GEMINI_API_KEY` is read strictly inside `api/semantic-similarity.ts` on the server.
> If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are left blank, the app automatically launches in **Demo Mode**.

---

## Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173).

3. **Run tests & typecheck**:
   ```bash
   npm run lint
   npm test
   npm run build
   ```

---

## Supabase Setup (Live Backend)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute `supabase/migrations/001_initial_schema.sql`.
3. Enable **Google OAuth** in **Authentication → Providers** (optional).
4. Copy your Project URL and `anon` public key into `.env.local` (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).
5. To promote a user to admin, run in SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE id = '<user-uuid>';
   ```

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [vercel.com](https://vercel.com) (framework preset: **Vite**).
3. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
4. Deploy! `vercel.json` routes `/api/*` to serverless functions and all client routes to `index.html`.
