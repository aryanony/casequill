# CaseQuill — Staging Defect & Blocker Register (Stage 8)

**Date:** 2026-12-16  
**Open P0/P1 Code Defects Found in Local Build:** `0`  
**Fixed Defects During Stage 8 Inspection:** `3`  
**Open Infrastructure / Governance Blockers Preventing Staging Sign-Off & Launch:** `7`

---

## 1. Defects Discovered & Fixed During Stage 8

| ID | Severity | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| `STG-FIX-01` | Medium (Doc Drift) | `D-04` (AI provider/Gate 0) and `D-07` (De-ID policy) were misdescribed/swapped in `docs/product/PRD.md`, `docs/operations/release-checklist.md`, and `docs/qa/release-readiness-report.md`. | Reconciled all documents with `DECISIONS.md` and the PRD; added `D-11` (Auth staging config) and `D-12` (`apps/api` ADR-001). | `PASS` (Fixed) |
| `STG-FIX-02` | Medium (Seed Gap) | `supabase/seed.sql` seeded `medicine-long-case` only and omitted `medicine-short-case`. | Updated `supabase/seed.sql` to seed both `medicine-long-case` and `medicine-short-case` as `clinical_status = 'draft'`. | `PASS` (Fixed) |
| `STG-FIX-03` | Medium (API Gap) | `apps/api/src/router.ts` lacked standalone staging server entry, async Supabase JWT verification, `/healthz`, `/readyz`, `/api/v1/status`, `/api/v1/profile`, maintenance mode guard, and malformed/oversized JSON error handlers. | Implemented `apps/api/src/supabase-adapter.ts`, `apps/api/src/server.ts`, upgraded `apps/api/src/router.ts`, and verified all paths in `tests/load/api-concurrency.test.ts`. | `PASS` (Fixed) |

---

## 2. Open Blockers (Honestly Tracked — Never Masked as PASS)

| ID | Category | Blocker | Impact | Required Owner Action |
| --- | --- | --- | --- | --- |
| `BLK-01` | Staging Infra | No Supabase staging project credentials (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `STAGING_DATABASE_URL`) or `supabase`/`psql`/`pg_prove` CLIs in this environment | Blocks live Auth, live `pgTAP` RLS execution, live cloud sync, remote load testing, and PITR restore drill | Provision isolated staging Supabase project (`ap-south-1`), push migrations, run `verify-staging-migration.mjs` & `pg_prove` |
| `BLK-02` | Staging Infra | No Vercel staging deployment credentials (`VERCEL_TOKEN`) | Blocks live deployment of `site-staging`, `app-staging`, and `api-staging` | Configure staging Vercel projects using `vercel.*.staging.json` and non-production secrets |
| `BLK-03` | Real-Device QA | No physical Android, iOS, Safari, Firefox, Edge, VoiceOver, TalkBack, or NVDA devices in headless Linux container | Blocks mobile/desktop browser compatibility & screen reader sign-off | Execute `docs/qa/staging/real-device-execution-checklist.md` against `app-staging` |
| `BLK-04` | Legal (`D-01`, `D-02`, `D-06`, `D-07`) | Brand/trademark clearance, Indian age-eligibility legal opinion (`D-02`), DPDP notice/retention sign-off, and De-ID enforcement policy decision (`D-07`) remain open | Blocks public launch and turning on `VITE_PERSONALIZED_AUTH_ENABLED=true` publicly | Legal counsel & product owner sign-off |
| `BLK-05` | Clinical (`D-03`) | `medicine.long_case`, `medicine.short_case`, and `medicine.quick_note` templates remain `Draft template — clinical review pending` | Blocks removing draft clinical disclaimer and clinical launch sign-off | Licensed Indian General Medicine clinician review & sign-off |
| `BLK-06` | Hosting & Auth (`D-05`, `D-11`) | Final production Supabase region confirmation & staging Google OAuth client approval | Blocks production infrastructure provisioning | Product / DevOps owner decision |
| `BLK-07` | AI Governance (`D-04`) | Commercial AI provider, zero-training contract, and safety evals deferred (`Gate 0`) | Intentionally keeps AI 100% disabled; does NOT block zero-AI MVP beta once `BLK-01`–`BLK-06` clear | Keep AI locked off for V1 |
