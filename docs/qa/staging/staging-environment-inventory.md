# CaseQuill — Staging Environment Inventory (Stage 8)

**Date:** 2026-12-16  
**Target Environment:** Staging ONLY (zero production touch)  
**Overall Staging Provisioning Status:** `BLOCKED` (awaiting external Supabase staging project credentials & hosting secrets)

---

## 1. Execution Container Inspection (Verified Directly)

| Tool / Binary | Status | Purpose |
| --- | --- | --- |
| `node` (v22+) | `PASS` (Found) | Build, Vitest, Express `/api/v1`, verification scripts |
| `npm` / `npx` | `PASS` (Found) | Package scripts & builds |
| `bun` | `PASS` (Found) | Dependency vulnerability audit (`bun audit`: 0 vulnerabilities across 285 packages) |
| `playwright-cli` | `PASS` (Found) | Headless Chromium verification & `axe-core` audit |
| `supabase` CLI | `BLOCKED` (Missing) | Remote Supabase project linking & migration push |
| `psql` | `BLOCKED` (Missing) | Direct staging PostgreSQL inspection & SQL execution |
| `pg_prove` | `BLOCKED` (Missing) | Executing `supabase/tests/0001_rls_security.pgtap.sql` |
| `docker` | `BLOCKED` (Missing) | Local Supabase container stack |
| `vercel` CLI | `BLOCKED` (Missing) | Remote staging preview deployments |
| `gh` CLI | `BLOCKED` (Missing) | Remote GitHub Actions secrets & environment management |

---

## 2. Environment Variable Audit (Secret Values Never Printed)

| Variable | Scope | Present in Container | Purpose |
| --- | --- | --- | --- |
| `CASEQUILL_ENV` | Server | No (defaults safely) | Must be `"staging"` in staging; refuses production targets in verification scripts |
| `VITE_SUPABASE_URL` | Client (`VITE_*`) | No | Staging Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client (`VITE_*`) | No | Public anon key (RLS enforced on every query) |
| `VITE_API_BASE_URL` | Client (`VITE_*`) | No | Staging `/api/v1` origin (`https://api-staging.casequill.in`) |
| `VITE_PERSONALIZED_AUTH_ENABLED` | Client (`VITE_*`) | No (defaults `false`) | `D-02` Indian age-eligibility gate before personalised account creation |
| `SUPABASE_URL` | Server-only | No | Server-side Supabase URL for `apps/api/src/server.ts` |
| `SUPABASE_ANON_KEY` | Server-only | No | Server-side anon key used with caller Bearer JWT to preserve RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only (admin scripts ONLY) | No | Strictly forbidden in client bundle and regular user API paths |
| `SUPABASE_JWT_SECRET` | Server-only | No | Optional JWT validation reference |
| `STAGING_DATABASE_URL` | CI / Admin-only | No | Required for `scripts/verify-staging-migration.mjs` and `pg_prove` |
| `CASEQUILL_AI_ENABLED` | Server | No (hard-locked `false`) | Gate 0 (`D-04`): AI stays 100% disabled |
| `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` | Supabase Auth Dashboard | No | Configured inside staging Supabase Auth Google provider |
| `VERCEL_TOKEN` | CI-only | No | Required for staging Vercel deployments |

---

## 3. Staging Artifact & Bundle Verification

| Check | Status | Evidence |
| --- | --- | --- |
| `.env.example` documents all staging vars with zero secrets | `PASS` | Verified in `/.env.example` |
| Client build `dist/assets/*` contains zero server secrets | `PASS` | `grep -rnIE "SUPABASE_SERVICE_ROLE_KEY\|SUPABASE_JWT_SECRET\|@google/genai\|GEMINI_API_KEY" dist/assets/` returned 0 matches |
| AI SDK (`@google/genai`) excluded from app runtime & bundle | `PASS` | Gate 0 preserved across `apps/app` and `apps/api` |
| Separate staging Vercel configs exist for `site`, `app`, `api` | `PASS` | `vercel.site.staging.json`, `vercel.app.staging.json`, `vercel.api.staging.json` |
| Live remote staging URLs (`site-staging`, `app-staging`, `api-staging`) provisioned | `BLOCKED` | Requires Vercel + Supabase staging credentials outside this container |
