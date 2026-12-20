# CaseQuill — Supabase Staging Setup & Migration Runbook (Stage 8)

**Status:** `BLOCKED` for live remote execution (no Supabase staging credentials or `supabase`/`psql` CLIs exist in this container).  
**Code & SQL Readiness:** `PASS` — Schema, RLS policies, triggers, seeds, verification script, and `pgTAP` test suite are complete and committed.

---

## 1. Staging Project Prerequisites (`D-05` Region Gate)

1. Confirm `D-05` hosting region (default staging recommendation: **Mumbai `ap-south-1`** to match Indian user latency and data-residency expectations; keep staging completely isolated from any future production project).
2. Create a dedicated **Staging-only** Supabase project (`casequill-staging`). Never reuse or connect to a production project.
3. Enable the `pgtap` extension in staging PostgreSQL (`CREATE EXTENSION IF NOT EXISTS pgtap;`).
4. Ensure **zero real patient data** is ever stored in staging; use synthetic clinical fixtures only.

---

## 2. Exact Migration & Seed Execution Order

Run from a workstation or CI runner with `supabase` CLI, `psql`, and `pg_prove` installed:

```bash
# 1. Link to STAGING project ref only
export CASEQUILL_ENV=staging
export STAGING_PROJECT_REF="<your-staging-project-ref>"
export STAGING_DATABASE_URL="postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres?sslmode=require"

supabase link --project-ref "$STAGING_PROJECT_REF"

# 2. Apply core 10-table schema, RLS policies, and immutability/append-only triggers
supabase db push
# (Applies supabase/migrations/0001_initial_core_schema.sql)

# 3. Apply synthetic/draft template seeds (General Medicine Long Case + Short Case)
psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql

# 4. Run automated staging schema & trigger verification script (refuses production targets)
node scripts/verify-staging-migration.mjs

# 5. Execute the 12-assertion PostgreSQL pgTAP RLS security suite
pg_prove "$STAGING_DATABASE_URL" supabase/tests/0001_rls_security.pgtap.sql
```

---

## 3. Core 10-Table Cap Verification

`supabase/migrations/0001_initial_core_schema.sql` strictly adheres to the 10-table MVP cap:
1. `profiles`
2. `templates`
3. `cases`
4. `case_revisions` (append-only trigger)
5. `case_attachments`
6. `sync_operations`
7. `export_jobs`
8. `consent_records`
9. `audit_events` (append-only trigger)
10. `feedback_items`

Seed file `supabase/seed.sql` seeds both `medicine-long-case` (`v0.1.0-draft`) and `medicine-short-case` (`v0.1.0-draft`) with `clinical_status = 'draft'` so neither is exposed as clinically reviewed until `D-03` clinician sign-off.

---

## 4. Supabase Auth Provider Setup (`D-02` & `D-11`)

1. In Staging Supabase Dashboard -> Authentication -> URL Configuration:
   - Site URL: `https://app-staging.casequill.in`
   - Redirect URLs: `https://app-staging.casequill.in`, `http://localhost:3000`
2. Configure **Email Magic Link** (PKCE flow, rate-limited) and **Google OAuth** using staging-only OAuth credentials.
3. Keep `VITE_PERSONALIZED_AUTH_ENABLED="false"` in public environments until Indian legal counsel signs off on `D-02` (age-eligibility model). In internal staging QA with synthetic test accounts only, testers may explicitly set `VITE_PERSONALIZED_AUTH_ENABLED="true"` in the staging environment variables.
