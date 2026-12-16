# CaseQuill — Staging Deployment Checklist (Stage 8)

**Target:** Isolated Staging Environment ONLY (`site-staging`, `app-staging`, `api-staging`).  
**Public Production Launch Status:** `BLOCKED` (Do not deploy publicly until all staging checks and human legal/clinical gates `D-01`–`D-07`, `D-11` pass).

---

## 1. Pre-Deployment Configuration Artifacts (Ready in Repo)

| Artifact | Purpose | Status |
| --- | --- | --- |
| `vercel.site.staging.json` | Public site staging preview (`X-Robots-Tag: noindex, nofollow`, HSTS, CSP, `X-Frame-Options: DENY`) | `PASS` |
| `vercel.app.staging.json` | Private PWA staging (`noindex`, strict CSP allowing `https://*.supabase.co` + staging API, uncached `/sw.js`) | `PASS` |
| `vercel.api.staging.json` | API service headers (`noindex`, `Cache-Control: no-store`, HSTS, `Referrer-Policy: no-referrer`) | `PASS` |
| `.env.example` | Complete staging environment contract (zero secrets, clear client vs server separation) | `PASS` |
| `.github/workflows/ci.yml` | Automated typecheck, 52 Vitest tests, production build, bundle secret/AI scan, gated `staging-db-verify` job | `PASS` |

---

## 2. Step-by-Step Staging Deployment Gate Checklist

| # | Gate | Status | Notes |
| --- | --- | --- | --- |
| 1 | Confirm `CASEQUILL_ENV=staging` across all staging targets | `BLOCKED` | Pending Vercel/Supabase project creation |
| 2 | Confirm `CASEQUILL_AI_ENABLED=false` (Gate 0) & zero `@google/genai` in client bundle | `PASS` | Verified locally via bundle scan & `/api/v1/status` |
| 3 | Confirm `VITE_PERSONALIZED_AUTH_ENABLED=false` on any public preview; allow `true` only on password-protected/internal staging QA | `BLOCKED` | Pending staging Vercel env config |
| 4 | Confirm `SUPABASE_SERVICE_ROLE_KEY` is NEVER placed in any `VITE_*` variable or client build | `PASS` | Verified via static check & `dist/assets/` scan |
| 5 | Apply `supabase/migrations/0001_initial_core_schema.sql` & `supabase/seed.sql` to staging DB | `BLOCKED` | Pending staging Supabase project |
| 6 | Run `node scripts/verify-staging-migration.mjs` & `pg_prove ... 0001_rls_security.pgtap.sql` | `BLOCKED` | Pending staging Supabase project |
| 7 | Deploy `api-staging` and verify `GET /healthz`, `GET /readyz`, `GET /api/v1/status` | `BLOCKED` | Pending remote host |
| 8 | Deploy `app-staging` & `site-staging` and verify `X-Robots-Tag: noindex, nofollow` + CSP headers | `BLOCKED` | Pending Vercel staging deploy |
| 9 | Run live Auth (Google OAuth + Magic Link), Multi-Device Sync, and Real-Device QA | `BLOCKED` | Pending live staging deployment |
| 10 | Verify synthetic-data-only policy (zero real patient data in staging) | `PASS` | Enforced across all repo fixtures & tests |
