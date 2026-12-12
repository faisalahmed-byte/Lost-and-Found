# Lost & Found - Campus & Community Property Recovery

> **"Lost something? Let's bring it back."**

Lost & Found is a closed-loop lost-and-found property recovery platform. Users browse the Property Registry, report lost or found items with a photo or any amount of information, get automatic match alerts from a 6-factor AI + deterministic fallback engine, verify private distinguishing clues before pickup, and confirm handoff to close both paired reports as recovered.

---

## Closed-Loop Workflow

1. **Report or Browse Property Registry**:
   - Post a Lost or Found item with a photo, brief description, location, and private distinguishing clues.
   - Optional **Auto-Fill from Photo / Notes** (Gemini Vision/Text when `GEMINI_API_KEY` is configured).
   - Or browse active items in `/browse` and click **Claim This Item** / **I Found This Item** to link directly.
2. **AI + Deterministic Fallback Matching**:
   - Weighted 6-factor scoring: Category (**25%**), Cosine Semantic Description (**30%**), Jaccard Item Name (**15%**), Location / Haversine GPS (**15%**), Date Proximity (**10%**), Color & Brand (**5%**).
   - Uses **Gemini Embeddings** via `/api/semantic-similarity` when `GEMINI_API_KEY` is set, and **automatically falls back** to the deterministic local TF-IDF Cosine + Jaccard + Trigram engine if the API key is missing or the AI service fails.
3. **Privacy-First Ownership Verification**:
   - Public listings redact phone numbers, emails, and serial numbers and mask full names (`Abdul W.`).
   - Private distinguishing clues stay hidden until verification is approved.
   - Finders compare incoming claims side-by-side against their hidden clues before approving or declining.
4. **Verified Handoff & Dual-Sided Recovery**:
   - Approval unlocks custody location, issues a handoff code (`LF-XXXXXX`), and marks both paired items `matched`.
   - Confirming return marks the match **and both paired items** `recovered` so resolved items drop out of active matching.

---

## Database & API Setup (Required from Your Side)

The app works immediately out of the box in **Demo Sandbox Mode** (`localStorage` + sample dataset) with zero configuration. To persist real data in a visual database:

### Option A: Supabase (Recommended — Visual Table Editor, Auth, Storage, Realtime)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
3. In **Project Settings → API**, copy your Project URL and `anon` public key into `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. View all live tables (`profiles`, `items`, `matches`, `verification_requests`, `notifications`) visually in **Supabase → Table Editor**, and uploaded images in **Storage → `item-images`**.

### Option B: Neon PostgreSQL (Visual Tables Browser)
1. Create a database at [neon.tech](https://neon.tech) and copy your connection string into `.env.local`:
   ```env
   DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
   ```
2. The `/api/*` endpoints auto-create tables on first request (or run [`db/schema.sql`](db/schema.sql) manually in Neon SQL Editor).

### Optional AI API Key (Gemini)
Add a Google Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) to `.env.local`:
```env
GEMINI_API_KEY=your-gemini-api-key
```
> If `GEMINI_API_KEY` is omitted or rate-limited, Lost & Found automatically falls back to its local deterministic matching engine.

---

## Running Locally

```bash
npm install
npm run dev
```

Verify types, tests, and production bundle:
```bash
npm run lint
npm test
npm run build
```
