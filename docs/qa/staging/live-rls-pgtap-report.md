# CaseQuill — Live PostgreSQL RLS & pgTAP Test Report (Stage 8)

**Date:** 2026-12-16  
**Live PostgreSQL Execution Status:** `BLOCKED` (`psql`, `pg_prove`, `supabase`, `docker`, and `STAGING_DATABASE_URL` are not present in this container)  
**SQL Test Suite & Schema Readiness:** `PASS`

---

## 1. pgTAP Test Suite Inventory (`supabase/tests/0001_rls_security.pgtap.sql`)

All 12 database-level assertions are implemented inside a rolled-back transaction (`BEGIN ... ROLLBACK`) using two isolated synthetic `auth.users` identities (`11111111-...` and `22222222-...`):

| # | Assertion | Target | Execution Status |
| --- | --- | --- | --- |
| 1 | All 10 core public tables have `relrowsecurity = true` | `pg_class` | `BLOCKED` (awaiting staging PostgreSQL) |
| 2 | `anon` role sees 0 rows in `public.cases` | `public.cases` | `BLOCKED` |
| 3 | `anon` role cannot read `draft` templates | `public.templates` | `BLOCKED` |
| 4 | Authenticated User A can read own case | `public.cases` | `BLOCKED` |
| 5 | Authenticated User B receives 0 rows querying User A's case | `public.cases` | `BLOCKED` |
| 6 | User B `UPDATE` against User A's case affects 0 rows | `public.cases` | `BLOCKED` |
| 7 | User B `DELETE` against User A's case affects 0 rows | `public.cases` | `BLOCKED` |
| 8 | User B `INSERT` impersonating User A's `owner_id` throws `42501` | `public.cases` | `BLOCKED` |
| 9 | User A mutating `owner_id` on existing case is rejected by trigger | `trg_cases_prevent_owner_change` | `BLOCKED` |
| 10 | Regular user escalating `profiles.role` to `admin` throws `42501` | `public.profiles` | `BLOCKED` |
| 11 | Append-only trigger blocks `UPDATE` on `public.case_revisions` | `trg_case_revisions_append_only` | `BLOCKED` |
| 12 | Immutability trigger blocks in-place `UPDATE` on `published` template | `trg_templates_immutable_published` | `BLOCKED` |

---

## 2. Static & API-Layer Complement (Verified Locally)

| Check | Status | Evidence |
| --- | --- | --- |
| Static SQL audit verifying all 10 tables enable RLS & define triggers | `PASS` | `tests/security/api-v1-and-boundaries.test.ts` (`SEC-008`) |
| Cross-user IDOR blocking across all `/api/v1` endpoints | `PASS` | `tests/security/api-v1-and-boundaries.test.ts` (`SEC-002`) |
| Automated CI job (`staging-db-verify`) wired for `pg_prove` | `PASS` | `.github/workflows/ci.yml` |
| Staging-only safety guard refusing `CASEQUILL_ENV=production` | `PASS` | `scripts/verify-staging-migration.mjs` |

---

## 3. Exact Execution Command Once Staging DB Is Provisioned

```bash
export CASEQUILL_ENV=staging
export STAGING_DATABASE_URL="postgresql://postgres:<password>@db.<staging-ref>.supabase.co:5432/postgres?sslmode=require"
node scripts/verify-staging-migration.mjs
pg_prove "$STAGING_DATABASE_URL" supabase/tests/0001_rls_security.pgtap.sql
```
