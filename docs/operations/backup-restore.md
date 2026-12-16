# Backup, Restore & Local Data Recovery Runbook

## 1. Local-First Device Storage (Current Preview Build)
- Drafts, local revisions, consent preferences, section feedback, and queued sync operations are stored locally in browser IndexedDB (`casequill_local_v1`, Dexie schema v2).
- **Explicit Limitation:** Browser IndexedDB is **not a medical archive or guaranteed backup**; clearing browser storage or OS storage eviction deletes local drafts permanently.
- **User-Controlled Backup:** Users can export all local data at any time via **Account -> Export local data (JSON)** (`schema: casequill.local_export.v2`).

## 2. Cloud PostgreSQL Backup & Restore (Staging / Production — Pending Provisioning)
- **Status:** `BLOCKED` in local container (no live staging Supabase project or `pg_dump`/`psql` CLI provisioned). See `docs/qa/staging/backup-restore-test-report.md` for the exact executable staging `pg_dump` -> `pg_restore` -> `verify-staging-migration.mjs` -> `pg_prove` drill commands.
- **Target Production Policy (`D-05` India `ap-south-1`):**
  - Enable daily automated PostgreSQL backups plus Point-in-Time Recovery (PITR) on managed Supabase Postgres.
  - Perform quarterly restore drills into an isolated staging project using **synthetic seed data only** and verify all 10 tables, `FORCE ROW LEVEL SECURITY` policies, and append-only triggers after restore.
  - Verify RPO (<= 24h daily / <= 5m PITR) and RTO (<= 60m) before public launch sign-off.
