# CaseQuill — Stage 18 Intelligent Data, Storage, History, Backup, Recovery & Freemium Readiness Report

## Verification Policy & Classification
- **`PASS`**: Implemented, compiled cleanly, and verified after final edit in automated tests or headless Chromium against the running app (`http://localhost:3000`).
- **`BLOCKED`**: Deferred intentionally because remote Supabase staging/production credentials, live Stripe/Razorpay webhook secrets, or production email/push keys are not provisioned in this local workspace.
- **`NOT TESTED`**: Out of local unit/sandbox scope (e.g., native iOS WebKit IndexedDB eviction behavior across multi-week cold boots).

---

## Verified Local Implementation (`PASS`)

1. **Architecture & Operations Documentation (`PASS`)**
   - `/docs/architecture/data-lifecycle-and-freemium-architecture.md`
   - `/docs/operations/data-migration-backup-cost-runbook.md`

2. **Local IndexedDB v3, Version History & Trash Recovery (`PASS`)**
   - Upgraded Dexie schema cleanly to v3 (`caseSnapshots`, `deletedCases`, `devices`, `localBackups`) while keeping all existing v1/v2 data intact.
   - Synchronous SHA-256 content hashing inside Dexie write transactions prevents `TransactionInactiveError`.
   - `restoreCaseFromSnapshot` always captures a protected `pre_restore` snapshot before mutating a case.
   - Soft-delete Trash (`deleteLocalCase` -> `deletedCases`) preserves drafts for 30 days (Free/Plus) / 90 days (Pro) with one-click restore (`restoreDeletedLocalCase`) and explicit permanent erase (`permanentlyDeleteLocalCase`).
   - Non-destructive `QuotaExceededError` translation (`LocalStorageQuotaError`) never drops or silently trims user drafts.
   - Verified in `tests/integration/dexie-v2-lifecycle.test.ts` and `tests/integration/stage18-local-history-backup.test.ts`.

3. **Portable SHA-256 Backups & Non-Destructive Restore Preview (`PASS`)**
   - Canonical JSON export (`exportPortableBackupV3Json`) attaches a verifiable SHA-256 seal (`backupDigestSha256`) and logs metadata locally.
   - `previewBackupRestore` validates schema versions (`v1`/`v2`/`v3`) and rejects tampered files (`CHECKSUM_MISMATCH`) prior to altering any local record.
   - `applyBackupRestoreImport` supports `import_missing_only` and `duplicate_conflicts_as_copies` safely.

4. **Client Sync Engine Backoff, Free Gate & 4-Choice Conflict Resolution (`PASS`)**
   - `free` accounts return `FREE_PLAN_LOCAL_ONLY` immediately with zero sync network traffic.
   - Jittered exponential backoff (`computeRetryDelayMs`) + offline fast-exit + global admin pause error handling (`CLOUD_SYNC_PAUSED_BY_ADMIN`).
   - Safe 4-choice resolution (`keep_local`, `keep_cloud`, `manual_merge` preserving all 9 clinical fact states, `save_both`), backed by `CaseHistoryDrawer`, `ConflictResolverModal`, and `CasesListView` + `CaseWorkspace` integration.
   - Verified in `tests/integration/multi-device-sync.test.ts` and `tests/integration/stage18-sync-conflicts-freemium.test.ts`.

5. **Server Entitlements, Quotas, Webhooks, Cloud Backups & Admin Controls (`PASS` in Local HTTP Test Suite)**
   - Additive migration `/supabase/migrations/0003_storage_history_backups_entitlements.sql` adds 7 RLS-enforced tables (`account_entitlements`, `storage_usage_snapshots`, `registered_devices`, `case_version_snapshots`, `cloud_backups`, `payment_webhook_events`, `cloud_sync_controls`) without altering `0001` or `0002`.
   - `AccountEntitlementStore` enforces server-authoritative plan tiers (`free` cannot sync or upload), quota limits, active device caps, non-destructive `downgraded_read_only` transitions, and SHA-256 verified cloud backup restore.
   - HMAC-SHA256 verified billing webhook (`POST /api/v1/billing/webhooks/payment`) with constant-time signature validation and idempotent event deduplication.
   - Admin `/api/v1/admin/storage` exposes aggregated zero-PHI byte totals and circuit-breaker controls (`POST /api/v1/admin/storage/controls`) gated by RBAC + MFA + audit trail, wired into `AdminStorageCostView` (`?surface=admin`).
   - Verified in `tests/security/stage18-entitlements-backups-api.test.ts`, `tests/security/api-v1-and-boundaries.test.ts`, and `tests/security/admin-rbac-and-secrets.test.ts`.

6. **Browser Verification & Regression Guards (`PASS`)**
   - Clinical `Account -> Storage, Backup, Recovery & Plan Centre`, `CaseWorkspace -> History Drawer`, and `Admin -> Storage, Backups & Cost Ops` inspected in headless Chromium across desktop (`1440x900`) and mobile (`390x844`) with 0 console/page errors and 0px horizontal overflow.
   - Zero-AI Gate 0 (`@google/genai` absent from runtime source) preserved.

---

## Explicitly Blocked Items (`BLOCKED` — External Provisioning Required)

- **Remote Supabase Staging Migration Apply (`0003_storage_history_backups_entitlements.sql`)**: `BLOCKED` pending `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and staging PostgreSQL connection credentials.
- **Live Payment Provider Webhook Execution (`PAYMENT_WEBHOOK_SECRET`)**: `BLOCKED` pending Stripe/Razorpay test-mode webhook endpoint signing secret and live event replay test.
- **Cross-Device End-to-End Cloud Backup Restore Drill Against Remote Postgres**: `BLOCKED` until remote Supabase staging is live (local HTTP contract and memory/store RPO/RTO checks `PASS`).

## Not Tested Locally (`NOT TESTED`)

- **Physical iOS Safari Long-Horizon Eviction Recovery**: Browser-level Safari background eviction over 7+ days cannot be reproduced in container Chromium (`NOT TESTED`; `navigator.storage.persist()` request and free portable JSON backup warning are active).
