# Lost & Found - Hackathon Presentation & Architecture Guide

Everything you need to explain what we built, how the tech stack and Gemini AI work, and the exact 3-minute live demo flow.

---

## 1. The 30-Second Elevator Pitch

**The Problem:**
Campus lost-and-found relies on scattered group chats and manual spreadsheets. Posting item details or photos publicly invites false claims, and lost reports rarely get connected to found reports automatically.

**Our Solution (`Lost & Found`):**
A **closed-loop property recovery platform** where anyone can report a lost or found item (photo optional), **Gemini AI + a 6-factor deterministic fallback engine** automatically pairs matching reports, **private distinguishing clues stay locked** until verified, and **both reports close cleanly as recovered** once ownership is confirmed.

---

## 2. Tech Stack (What We Used)

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS, React Router v7, Phosphor Icons
- **Typography & UI Design:** Self-hosted `@fontsource/bricolage-grotesque`, `@fontsource/onest`, and `@fontsource/jetbrains-mono` in a warm-stone & deep civic-teal palette (built without generic gradients or default template clutter)
- **Backend API:** Node/TypeScript serverless endpoints under `api/` (served in local dev by Vite middleware via `vite.config.ts` and routed for deployment via `vercel.json`)
- **Database:** **Neon Serverless PostgreSQL** (`@neondatabase/serverless`) with 5 relational tables (`profiles`, `items`, `matches`, `verification_requests`, `notifications`) defined in `db/schema.sql`
- **Authentication & Security:**
  - Salted `scrypt` password hashing (`crypto.scryptSync`) + timing-safe verification
  - HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` session cookies
  - Role-Based Access Control (`user` vs `admin`)
  - Automatic phone/ID/email regex redaction in descriptions (`src/lib/privacy.ts`)
  - Public name masking (e.g., `"Abdul W."`) until ownership verification is approved
- **AI & Matching Engine:**
  - **Google Gemini API** (`gemini-embedding-001` for semantic embeddings + `gemini-3-flash-preview` / `gemini-3.1-flash-lite-preview` for optional photo/notes extraction)
  - **Deterministic Non-AI Fallback** (`src/lib/matchingCore.ts`) using TF-IDF Cosine Similarity + Character Trigrams + Jaccard Title Overlap + Haversine GPS distance

---

## 3. How the AI & Matching Engine Works (and When It Triggers)

### Trigger A: **AI Auto-Fill** (Inside the Report Form)
- **When:** Clicking **AI Auto-Fill** after attaching a photo or typing quick notes (`POST /api/analyze-item` -> `analyzeItemWithGemini` in `api/_lib/gemini.ts`).
- **Model:** `gemini-3-flash-preview` (with `gemini-3.1-flash-lite-preview` fallback).
- **Prompt-Injection Defense:** User text is stripped of control characters and XML-tag breakouts (`</user_input>`, `<system>`, etc.), wrapped inside `<user_input>...</user_input>` untrusted delimiters, constrained to strict JSON output (`title`, `category`, `color`, `brand`, `description`), and validated against an allowed-category allowlist before returning to the form.

### Trigger B: **Automatic Hybrid Matching** (On Submit or Edit)
- **When:** Automatically when clicking **Submit Lost Report**, **Submit Found Report** (`POST /api/items`), or **Save & Recalculate Matches** in My Reports (`PATCH /api/items`).
- **Who Gets Matched:** Active opposite-type reports (`lost` <-> `found`) in compatible categories belonging to **different users** (`other.user_id !== targetItem.user_id`), so a single account cannot falsely match and verify against itself.
- **6-Factor Weighted Scoring (`src/lib/matchingCore.ts`):**
  - **Cosine Semantic Similarity (30%)** - Uses live **Gemini `gemini-embedding-001`** embeddings (`semanticProvider: "gemini"` -> shown as **Gemini AI + Weighted Engine**), or falls back seamlessly to local **TF-IDF Cosine + Character Trigram** similarity (`Local Fallback Engine`) if AI is unavailable.
  - **Category Match / Related Category (25%)**
  - **Jaccard Item Name Overlap (15%)** - Tokenized + normalized with domain synonyms (`airpods` -> `earphones`, `flask` -> `bottle`, `navy` -> `blue`, etc.).
  - **Location Proximity (15%)** - Haversine GPS distance when coordinates exist, or location token/trigram similarity when typed manually.
  - **Date Proximity (10%)** - Time-decay scoring based on days between lost and found dates.
  - **Color & Brand Match (5%)**
- **Threshold:** Pairs scoring **60% or higher** automatically create a match record and trigger notifications for both users.

---

## 4. Closed-Loop Workflow (Why This Prevents Fraud)

1. **Report Submitted (`active`):** Photo is optional - users can upload a photo, write a description, or both. Private distinguishing clues and found-item custody locations are stored but **hidden from public browsing**.
2. **Candidate Matched (`pending`):** AI scores candidate pairs and alerts both users. A match score **never proves ownership on its own**.
3. **Proof Submitted & Approved (`verified`):**
   - The claimant submits private proof details (e.g., engraved initials, scratch location, contents).
   - Only the counterpart owner (or an admin) can click **Approve Ownership**.
   - Approving ownership unlocks the **Custody / Handoff Location** and generates a **Handoff Code (`LF-XXXXXX`)**.
4. **Confirmed Return (`recovered`):**
   - **Recover buttons are gated** until verification is approved (`POST /api/recover` enforces this server-side).
   - Marking the item recovered closes the match **and marks both the Lost and Found reports as `recovered`** in one atomic loop so resolved items leave active feeds.
5. **Admin Governance (`admin` role only):**
   - Regular users **cannot** dismiss candidate matches (`Not a Match` is hidden in the UI and returns HTTP `403` on `PATCH /api/matches` for non-admins).
   - Admins can review all matches, dismiss false positives, and remove/restore feed items in the **Admin Panel**.

---

## 5. Seeded Accounts & Live Demo Credentials

Open **Quick Demo Access** (retractable panel on `/login`) or switch anytime via the sidebar **Demo Switcher**:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **User 1** | Abdul Wasay | `abdulwasay@university.edu` | `demo1234` |
| **User 2** | Faisal Ahemed | `faisalahemed@university.edu` | `demo1234` |
| **Admin** | Prathyusha | `prathyusha@university.edu` | `admin1234` |

*(If you run a fresh DB, `node scripts/seed-neon.mjs` seeds these accounts and sample items into Neon.)*

---

## 6. 3-Minute Live Demo Flow (Step-by-Step)

Keep two browser tabs open: **http://localhost:5173/** and your **Neon Console Tables** view (to show real Postgres rows updating live).

1. **Landing Page & Privacy Protection (`/`) - 25s**
   - Point out the live stats (`Items Reported`, `Items Matched`, `Items Recovered`) and the **Live Verification Ledger** in the hero.
   - Click **View Details** on any card in **Recent Property Registry** to show that **Distinguishing Ownership Clues are privacy-locked** and names are masked.
2. **Sign In & Live `Apple Air Pods` Gemini Match (`/login` -> `/matches`) - 45s**
   - Go to `/login`, expand **Quick Demo Access**, click **Demo User** (signs in as **Abdul Wasay**).
   - Open **AI Matches** (`/matches`) and open your **`95% Match` (`Apple Air Pods`)** card (labeled **`Gemini AI + Weighted Engine`**).
   - Show the **4-stage closed-loop stepper** and **Weighted Similarity Breakdown**. Point out that as a regular user, **`Recover` and `Not a Match` are locked** until ownership is verified.
3. **Closed-Loop Verification & Dual Recovery (`/matches/:id`) - 60s**
   - As **Abdul Wasay** (Lost owner), submit the private proof detail (e.g., *"There is a small scratch on the back"*).
   - Open the sidebar **Demo Switcher** -> switch to **Faisal Ahemed** (Found owner).
   - Review the submitted clue side-by-side and click **Approve Ownership** -> watch the **Custody Location (`Main Security Desk`)** and **`LF-XXXXXX` Handoff Code** unlock immediately.
   - Click **Mark Found Item Returned** -> both Abdul's Lost report and Faisal's Found report automatically close as **`recovered`**.
4. **Bonus: AI Auto-Fill + Prompt Injection Safety (`/report-lost`) - 25s** *(if time permits)*
   - Show typing rough notes (even with no photo) -> click **AI Auto-Fill** -> Gemini fills clean structured fields while ignoring injected instructions.
5. **Admin Panel & Neon Proof (`/admin` + Neon tab) - 25s**
   - Switch in **Demo Switcher** to **Prathyusha (`admin`)** -> show **Admin Panel** (admin-only `Not a Match` dismissal, feed moderation, restore) and briefly flash your **Neon Postgres** table to confirm real persistence.

---

## 7. Running Locally & Deploying Live

- **Local Dev:** `npm run dev -- --port 5173` (requires `DATABASE_URL` and `GEMINI_API_KEY` in `.env.local`).
- **Deploy to Production (Vercel):** Push to GitHub, import the project in Vercel (`vercel.json` handles `/api/*` and SPA routing automatically), and set `DATABASE_URL` and `GEMINI_API_KEY` in Vercel Project Settings -> Environment Variables.
