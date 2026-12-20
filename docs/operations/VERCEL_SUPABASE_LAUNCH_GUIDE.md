# Combined Vercel + Supabase Launch Guide

**Deployment Model:** Single Git Repository → Single Vercel Project (`dist/` static SPA + `api/index.mjs` Node Serverless API) → Supabase Postgres & Auth (`ap-south-1` Mumbai recommended).

This guide covers the exact steps to go live once you push the repository to Git and connect your Supabase environment variables.

---

## 1. Pre-Deployment Checklist (Code & Repo Ready)

Already completed in this repository:
- [x] Combined `vercel.json` configured with `bun install`, `bun run build && bun run build:api`, `dist/` output, and `/api/*`, `/healthz`, `/readyz` rewrites to the pre-bundled Node ESM serverless function `api/index.mjs` (zero `tsconfig` path-alias issues at runtime).
- [x] `api/_vercel-entry.ts` (bundled to `api/index.mjs`) reads both standard (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) and Vercel × Supabase Marketplace Integration connector env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), and **fails closed** (`503` on `/readyz`, `401` on protected `/api/v1/*`) if absent.
- [x] Security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`) and `Cache-Control: no-store` on `/api/*` and `/sw.js`.
- [x] `package.json` pins `"engines": { "node": ">=20.0.0" }` and includes `"build:api"` using `esbuild`.
- [x] Staging split configs (`vercel.app.staging.json`, `vercel.site.staging.json`) updated to use `bun install`.
- [x] Zero `@google/genai` or `GoogleGenAI` imports across `src/`, `apps/`, `packages/`.

---

## 2. Import Git Repo into Vercel

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. In **Vercel → Add New Project**, import your repository.
3. Verify Vercel detects settings from `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./`
   - **Install Command:** `bun install`
   - **Build Command:** `bun run build && bun run build:api`
   - **Output Directory:** `dist`
   - **Node.js Version:** `20.x` or newer
4. If using the **Vercel × Supabase Marketplace Integration**, it automatically injects server-side `SUPABASE_URL` / `SUPABASE_ANON_KEY` (already detected by `api/index.mjs`). Remember to also set browser-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables so the frontend client connects cleanly.

---

## 3. Create Supabase Project & Run SQL Migrations (Exact Order)

1. Create a Supabase project (recommended region: **Mumbai / `ap-south-1`**).
2. Open **Supabase Dashboard → SQL Editor** (or use `supabase db push` / `psql` against your staging/prod DB URL) and run these migrations **in strict sequential order**:

| Order | File | Purpose | Required for Launch? |
| :---: | :--- | :--- | :---: |
| 1 | `supabase/migrations/0001_initial_core_schema.sql` | Core clinical tables, user profiles & Row-Level Security (RLS) | Yes |
| 2 | `supabase/migrations/0002_admin_operations_feedback.sql` | Admin control plane, audit log & De-ID feedback intake | Yes |
| 3 | `supabase/migrations/0003_storage_history_backups_entitlements.sql` | Case snapshots, backups & storage/plan entitlements | Yes |
| 4 | `supabase/migrations/0004_pricing_subscriptions_billing.sql` | Dynamic plans, pricing catalogue, coupons & billing ledger | Yes |
| 5 | `supabase/migrations/0005_growth_referral_affiliate_ambassador.sql` | Referral, affiliate & campus ambassador programmes | Yes |
| 6 | `supabase/migrations/0006_ai_gateway_byok_proposed.sql` | Multi-Provider AI Gateway settings & encrypted BYOK vault | Optional (proposed; keep AI locked until approved) |

> **Important:** Never modify migrations `0001`–`0005`. All future schema changes should be added as new numbered migrations.

---

## 4. Configure Vercel Environment Variables

Add these in **Vercel → Project Settings → Environment Variables**. Keep **server-only** variables out of `VITE_*`.

### Required for Core Launch (Production & Preview)

| Variable | Scope | Example / Guidance |
| :--- | :--- | :--- |
| `CASEQUILL_ENV` | Server | `production` (or `staging` for Preview) |
| `APP_URL` | Server | `https://casequill.in` (or your Vercel URL) |
| `SUPABASE_URL` | Server | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Server | Supabase Project → Settings → API → `anon public` |
| `VITE_SUPABASE_URL` | Browser | Same project URL as `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | Browser | Same anon key as `SUPABASE_ANON_KEY` |
| `API_ALLOWED_ORIGINS` | Server | `https://casequill.in,https://www.casequill.in` (comma-separated, never `*`) |
| `CASEQUILL_RELEASE_VERSION` | Server | e.g. `1.0.0-rc1` |

> `VITE_API_BASE_URL` may be left **empty** when deploying frontend + backend combined on Vercel so browser calls resolve cleanly to same-origin `/api/v1/*`.
> `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` are automatically supplied by Vercel and added to the CORS allowlist in `api/index.mjs`.

### Feature & Compliance Gates (Recommended Defaults at Launch)

| Variable | Scope | Recommended Launch Value |
| :--- | :--- | :--- |
| `VITE_PERSONALIZED_AUTH_ENABLED` | Browser | `false` until Indian legal counsel approves personalised onboarding |
| `VITE_AI_ENABLED` | Browser | `false` (Gate 0 Zero-AI Clinical Lock) |
| `CASEQUILL_AI_ENABLED` | Server | `false` (Gate 0 Zero-AI Clinical Lock) |
| `CASEQUILL_MAINTENANCE_MODE` | Server | `false` |

### Optional: Billing (Razorpay)

| Variable | Scope | Notes |
| :--- | :--- | :--- |
| `RAZORPAY_KEY_ID` | Server | Live/Test Merchant Key ID |
| `RAZORPAY_KEY_SECRET` | Server | Server-only Merchant Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Server | Webhook secret for raw-body HMAC signature verification |
| `ENABLE_BILLING_SANDBOX_CHECKOUT` | Server | Automatically locked off in `production`; use `true` only in staging/local |

**Webhook URL to register in Razorpay Dashboard:**
```text
https://<your-domain>/api/v1/billing/webhooks/razorpay
```

### Optional: Multi-Provider AI Gateway & BYOK Vault (Post-Gate 0 Only)

| Variable | Scope | Notes |
| :--- | :--- | :--- |
| `AI_CREDENTIAL_ENCRYPTION_KEY` | Server | 32-byte key (64 hex chars or base64) used for AES-256-GCM BYOK encryption |
| `GEMINI_API_KEY` | Server | Optional platform key (only active when `CASEQUILL_AI_ENABLED="true"`) |
| `OPENAI_API_KEY` | Server | Optional platform key |
| `ANTHROPIC_API_KEY` | Server | Optional platform key |

### Optional: Public-Only Analytics (Strict Consent Mode v2)

Leave blank until provisioned. Analytics never load on `/app` or `/admin`.
- `VITE_GA4_MEASUREMENT_ID`
- `VITE_GTM_CONTAINER_ID`
- `VITE_GSC_VERIFICATION_TOKEN`

---

## 5. Supabase Auth, Google OAuth & SMTP Setup

1. In **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `https://<your-domain>`
   - **Redirect URLs:** Add `https://<your-domain>/**` and `http://localhost:3000/**` (for local dev).
2. Enable **Google OAuth** (optional) using your Google Cloud OAuth Client ID & Secret, adding Supabase's callback URL to Google Cloud Console.
3. Configure **Custom SMTP** in **Supabase → Project Settings → Auth** for reliable Magic Link / password-reset emails (default Supabase email rate limits are strictly low).

---

## 6. Post-Deploy Smoke Test Commands

Run against your live Vercel URL after setting env vars and triggering a redeploy:

```bash
export URL="https://your-project.vercel.app"

# 1. Serverless liveness (expect HTTP 200)
curl -sf "$URL/healthz" && echo ""

# 2. Database readiness (expect HTTP 200 once Supabase env + RLS tables are reachable)
curl -i "$URL/readyz"

# 3. Public clinical catalogue (expect 200 JSON, 20 total / 9 available specialties)
curl -sf "$URL/api/v1/departments" | head -c 400 && echo ""

# 4. Protected route MUST fail closed without a valid Bearer JWT (expect HTTP 401)
curl -i "$URL/api/v1/cases"

# 5. Unknown API route returns JSON 404 (not SPA index.html)
curl -i "$URL/api/unknown"

# 6. Public SEO artifacts
curl -sf "$URL/sitemap.xml" | grep -c "<loc>"   # Expect 40
curl -sf "$URL/robots.txt"
```

---

## 7. Operational Rollback & Incident Controls

- **Instant Frontend/API Rollback:** Promote the previous known-good deployment in **Vercel → Deployments**.
- **Maintenance Screen:** Set `CASEQUILL_MAINTENANCE_MODE="true"` in Vercel env vars and redeploy to display safe maintenance responses without exposing stack traces.
- **Database Rollback:** Restore from Supabase Point-in-Time Recovery (PITR) snapshots; see [`backup-restore.md`](./backup-restore.md).
- **Emergency Provider Kill Switch:** See [`provider-kill-switch.md`](./provider-kill-switch.md).
