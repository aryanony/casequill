# CaseQuill — Backup & Restore Verification Report (Stage 8)

**Date:** 2026-12-16  
**Local User-Controlled JSON Backup/Restore Verification:** `PASS`  
**Remote Staging Supabase Backup / PITR Restore Drill:** `BLOCKED` (no live staging Supabase project or `pg_dump`/`psql` available in this container)

---

## 1. Test Results

| Drill | Scope | Status | Evidence / Blocker |
| --- | --- | --- | --- |
| Local browser JSON backup export & clear-all recovery | `apps/app` Dexie IndexedDB | `PASS` | Verified in `tests/integration/dexie-v2-lifecycle.test.ts` and `AccountPrivacyView` |
| Authenticated `/api/v1/account/export` self-only JSON export | Local `/api/v1` contract | `PASS` | Verified in `tests/security/api-v1-and-boundaries.test.ts` (`SEC-002`) |
| Logical staging database backup (`pg_dump --format=custom`) | Remote Staging PostgreSQL | `BLOCKED` | Requires `STAGING_DATABASE_URL` and `pg_dump` |
| Restore into isolated disposable staging schema + row/RLS verification | Remote Staging PostgreSQL | `BLOCKED` | Requires `STAGING_DATABASE_URL` and `pg_restore`/`psql` |
| Supabase Point-in-Time Recovery (PITR) & RPO/RTO measurement | Staging Supabase Project | `BLOCKED` | Requires Supabase staging project on PITR-capable plan (or documented daily backup RPO if on Free/Pro without PITR) |

---

## 2. Executable Staging Restore Drill Commands (Run Once Staging DB Exists)

```bash
export CASEQUILL_ENV=staging
export STAGING_DATABASE_URL="postgresql://postgres:<password>@db.<staging-ref>.supabase.co:5432/postgres?sslmode=require"
export DRILL_RESTORE_DATABASE_URL="postgresql://postgres:<password>@db.<disposable-drill-ref>.supabase.co:5432/postgres?sslmode=require"

# 1. Take encrypted/custom-format logical backup of staging DB
pg_dump "$STAGING_DATABASE_URL" --format=custom --no-owner --no-acl -f /tmp/casequill_staging_drill.dump

# 2. Restore into disposable non-production drill database
pg_restore --clean --if-exists --no-owner --no-acl --dbname="$DRILL_RESTORE_DATABASE_URL" /tmp/casequill_staging_drill.dump

# 3. Verify all 10 tables, RLS, security triggers, and pgTAP policies on restored DB
STAGING_DATABASE_URL="$DRILL_RESTORE_DATABASE_URL" node scripts/verify-staging-migration.mjs
pg_prove "$DRILL_RESTORE_DATABASE_URL" supabase/tests/0001_rls_security.pgtap.sql

# 4. Securely remove temporary dump file
rm -f /tmp/casequill_staging_drill.dump
```
