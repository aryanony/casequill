# CaseQuill — Data Migration, Backup/Restore & Infrastructure Cost Runbook

**Last Updated:** 2026-12-17 · **Applies to:** `dexie-db` v1→v3, Postgres `0001`–`0003`, `/api/v1/backups/*`, Staging & Production Operations

---

## 1. Honest Backup & Recovery Objectives (Measured vs Target)

| Parameter | Local Browser Storage (Free / All) | Paid Cloud Sync & Logical Backups (Staging/Prod Target) |
|---|---|---|
| **RPO (Max Data Loss Window)** | Real-time transactional IndexedDB writes (`< 1s` on device); **0 cloud guarantee** if device wiped without export. | `<= 24 hours` for automated daily logical backup snapshots; near-zero (`< 10s` online) for synced edits. *(PITR WAL optional only when Supabase Pro PITR is enabled & tested — `BLOCKED` until provisioned.)* |
| **RTO (Expected Recovery Time)** | Instant for local Trash recovery / JSON Backup Restore Preview (`< 10s`). | `< 30 minutes` for logical user backup restore into staging/new case set; `< 2 hours` full DB restore *(Pending live staging drill)*. |
| **Retention Window** | Local snapshots: last 10 (Free) / 30 (Plus) / 100 (Pro); Deleted Trash: 30–90 days. | Plus: 30 days · Pro: 180 days. Soft-deleted cloud backups retained separately from live `cases` table. |
| **Integrity Check** | SHA-256 content digest checked on every snapshot & JSON import preview. | SHA-256 manifest digest verified before acknowledging backup & before applying restore. |

> **Rule:** Replicas alone are NOT backups. Backups are stored logically separated (`cloud_backups` + checksummed snapshots) and are NOT counted as proven until a staging restore drill verifies record counts and SHA-256 checksums.

---

## 2. Backup & Restore Standard Operating Procedure

### 2.1 User-Initiated Local Backup & Restore (Free & Paid)
1. **Export:** Open `Account -> Storage & Data Centre -> Export Backup (JSON)`. Generates `casequill-backup-YYYY-MM-DD.json` (`casequill.local_export.v3`) with SHA-256 `integrityHash`, local cases, active snapshots, deleted bin items, and consents.
2. **Import / Restore Preview:** Select JSON file in `Restore from Backup`. The parser validates schema compatibility (`v1`, `v2`, `v3`), computes and verifies `integrityHash`, compares against existing `cases` by `id` & `caseRef` + updated timestamp, and lets the user choose per-case or batch:
   - **Import Missing Only (Safe Merge)** — skips identical cases, adds missing ones.
   - **Save Duplicates as Separate Copies** — creates fresh local copies without touching existing work.
3. **Version Restore:** Inside `Case History` -> select any milestone (`Current -> Previous -> Older`). Before restoring, CaseQuill automatically captures a **pre-restore safety snapshot** of the current version so nothing is ever lost.

### 2.2 Staging Cloud Backup Verification Drill (Before Production)
1. Verify `0001_initial_core_schema.sql`, `0002_admin_operations_feedback.sql`, and additive `0003_storage_history_backups_entitlements.sql` are cleanly applied in **Staging only**.
2. Trigger `POST /api/v1/backups/create` for a test Plus/Pro synthetic account (contains synthetic cases only).
3. Verify `GET /api/v1/backups` shows `status: 'verified'` and non-empty `integritySha256`.
4. Simulate accidental deletion (`DELETE /api/v1/cases/:id`), then invoke `POST /api/v1/backups/:backupId/restore` with `mode: 'preview'` followed by `mode: 'restore_missing'`.
5. Assert restored case count, `facts` JSON equality, and checksum match. Record timestamp & operator hash in `admin_audit_events`.

---

## 3. Data Migration & Rollback Plan

### 3.1 Client IndexedDB (`casequill_local_v1`: Dexie v1/v2 → v3)
- **Migration Strategy:** Additive stores only (`caseSnapshots`, `localDevices`, `localBackups`) + optional soft-delete field `deletedAt` on `cases` (existing rows remain valid with `deletedAt: null` / `undefined`).
- **Pre-Upgrade Safety:** Dexie's built-in `.upgrade(tx)` preserves all existing `cases`, `localRevisions`, `syncOperations`, `consentRecords`, and `sectionFeedback` rows untouched. No table drops or destructive column rewrites.
- **Rollback Plan:** Because v3 only adds tables and nullable metadata, existing `LocalCaseRecord` objects remain readable if an app bundle rolls back to v2; any snapshot payloads remain safely isolated in `caseSnapshots`.

### 3.2 PostgreSQL Schema (`0001` & `0002` Untouched → Additive `0003`)
- **Zero Impact on `0001`:** `0001_initial_core_schema.sql` and `0002_admin_operations_feedback.sql` remain byte-for-byte unchanged.
- **Additive `0003` Tables (Proposed / Human-Approved Before Apply):** `account_entitlements`, `storage_usage_snapshots`, `registered_devices`, `case_version_snapshots`, `cloud_backups`, `payment_webhook_events`, `cloud_sync_controls`.
- **Rollback Plan for `0003`:** Wrap rollback in an explicit operator script that backs up any populated rows from `0003` tables before running `DROP TABLE IF EXISTS ...` solely on the `0003` additive tables, leaving all user `cases` and `profiles` in `0001` intact.

### 3.3 Free → Plus Upgrade Migration Flow
1. User clicks upgrade / activates Plus on server -> server writes `account_entitlements`.
2. Client calls `prepareFreeToCloudUpgradePreview()` showing exact local case count & total KB/MB to upload.
3. User confirms explicit consent (`Consent` recorded).
4. Client uploads in deterministic batches (`<= 25 cases/batch`) using idempotent `operationId`s.
5. Server persists & returns `serverVersion >= 1`; client verifies cloud count == uploaded count, marks local cases `synced`, and **retains local IndexedDB copies intact**.
6. On network interruption mid-batch, queued `syncOperations` resume cleanly on next run without duplicate records.

---

## 4. Infrastructure Cost Optimization & Unit Economics Model *(Explicit Estimates)*

> **Transparency Note:** Exact provider invoices depend on final hosting selection (`D-05`). Figures below use transparent public baseline estimates (Supabase Free/Pro tier baselines + compressed JSON payloads) labeled as **planning estimates**, not live invoices.

### Explicit Payload Assumptions per User
- Average clinical case (compressed/structured JSONB facts): **~18 KB** per case (~25 KB uncompressed with metadata).
- Average active student (Free): **12 local cases = 0 KB server database** -> **₹0 / $0.00 cloud DB cost**!
- Average Plus user: **45 active cases + 150 milestone snapshots (max 15 KB delta/milestone) + 30 daily backup manifests**:
  - Live case + fact rows: `~1.1 MB`
  - Version snapshots (capped at 30/case): `~4.5 MB`
  - Compressed logical backup history (30-day rolling): `~8 MB`
  - **Total steady-state DB/backup footprint per Plus user:** **~13.6 MB** (2.6% of 512 MB cap).
- Average Pro user: **120 active cases + snapshots + 180-day backups**: **~48 MB** steady state (2.3% of 2 GB cap).
- **Cost Drivers Avoided:**
  - Zero keystroke cloud writes (debounced local autosave + explicit/periodic batch sync).
  - Zero unbounded snapshots (capped per plan + SHA-256 deduplication skips identical unchanged snapshots).
  - Free-tier users keep 100% of clinical data on-device, yielding near-zero variable cloud cost per Free user.

### Scaling Estimate Table *(Planning Estimates — Labelled Non-Authoritative)*

| Scale (Total Users) | Free Users (85%) | Paid Plus/Pro (15%) | Est. Total Cloud Storage | Est. Monthly Auth + DB + Bandwidth Infrastructure | Est. Cost / Active Paid User / Mo |
|---|---|---|---|---|---|
| **100 Users** | 85 | 15 | ~0.35 GB | ~$0 – $25 (Fits Supabase Free / Pro base) | ~$1.67 (fixed base amortized) |
| **1,000 Users** | 850 | 150 | ~3.5 GB | ~$25 – $35 (Supabase Pro base covers DB & 100K MAU) | ~$0.23 |
| **10,000 Users** | 8,500 | 1,500 | ~35 GB | ~$65 – $110 (Supabase Pro + extra DB/backup storage + egress) | ~$0.07 |
| **100,000 Users** | 85,000 | 15,000 | ~350 GB | ~$450 – $780 (Postgres compute + automated backups + Read Replica / PgBouncer) | ~$0.05 |

---

## 5. Unresolved External Dependencies & Human Approvals
- **[BLOCKED] Live Staging Supabase Credentials & `pgTAP` Run:** Applying additive `0003` migration and executing remote restore drills require `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and operator database migration approval (`D-05`, `D-13`).
- **[BLOCKED] Payment Processor Merchant Onboarding:** Razorpay / Stripe live webhook secrets must live strictly in server environment variables (`PAYMENT_WEBHOOK_SECRET`) after commercial entity setup.
- **[PENDING APPROVAL] Human Clinical/Legal Review:** Draft retention windows (30/90-day deleted recovery, 30/180-day backup retention) and Indian DPDP export/deletion SLA language await legal sign-off (`D-06`, `D-14`).
