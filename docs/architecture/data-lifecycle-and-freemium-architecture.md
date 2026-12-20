# CaseQuill — Data Lifecycle, Local-First Storage, Sync, Backup & Freemium Target Architecture

**Audit Date:** 2026-12-17 · **Status:** Stage 1 Audit & Target Architecture Baseline (Preserves `0001_initial_core_schema.sql` & `0002_admin_operations_feedback.sql` untouched)

---

## 1. Repository Audit Summary

### 1.1 Current Architecture & Functioning Capabilities (`PASS`)
- **Local-First Client (`apps/app/src/lib/dexie-db.ts`):** Dexie v2 schema (`cases`, `localRevisions`, `templateSnapshots`, `syncOperations`, `consentRecords`, `sectionFeedback`) with atomic `rw` transactions, strict Zod v4 payload parsing (`@casequill/schemas`), synthetic sample isolation, archive/restore, duplicate copy, and portable JSON export (`casequill.local_export.v2`).
- **Offline-First Sync (`apps/app/src/lib/sync-engine.ts`):** Idempotent push/pull loop tracking `localRevision` and `serverVersion`, explicit 6-state save labels, optimistic conflict copy preservation (`conflict_saved_as_copy`), and shared-device unsynced-draft account switch protection.
- **API & Database (`apps/api/src/router.ts`, `supabase-adapter.ts`, `0001`, `0002`):** Fail-closed Bearer verification, per-request Supabase RLS clients (`FORCE ROW LEVEL SECURITY`), `.strict()` Zod validation, Gate 0 Zero-AI hard lock, rate limiting, append-only `audit_events` & `admin_audit_events`, and isolated Admin Control Plane (`apps/admin`).

### 1.2 Critical Gaps & Risks Found Against Target Ecosystem
1. **No Version Snapshot Payloads or Deleted-Item Recovery:** `localRevisions` logs `{ caseId, localRevision, changedFieldId, savedAt }` without recoverable `factsSnapshot` payloads or content hashes, and `deleteLocalCase` hard-deletes rows immediately with no Trash / Recently Deleted recovery window.
2. **No JSON Restore Preview or Duplicate Detection:** Users can download JSON backups (`exportAllLocalCasesJson`) but cannot preview, validate schema versions, detect duplicates/conflicts, or selectively restore a backup file safely.
3. **Quota & Storage Error Handling Gap:** `QuotaExceededError` or near-full storage (`>= 85%`) lacked granular save-state surfacing (`save_failed`, `storage_nearly_full`) and actionable local health diagnostics.
4. **No Freemium Plan Configurability or Server Entitlements:** Free vs Plus vs Pro limits were absent from server enforcement (`apps/api`), leaving no protection against Free accounts initiating cloud sync, no batch upgrade migration with verification, and no graceful downgrade policy.
5. **No 4-Choice Clinical Conflict Resolver, Exponential Backoff + Jitter, or Device Registry:** Sync retried linearly without jitter, lacked per-device identification, and did not expose `Keep local` / `Keep cloud` / `Side-by-side manual diff` / `Save both` UX.
6. **No Separate Logical Backup Manifest + Integrity Verification Flow:** Live replicas had no versioned encrypted-ready backup manifest registry, checksum integrity verifier, or staging restore drill proof.

---

## 2. Existing vs Proposed Target Architecture

```mermaid
flowchart TB
  subgraph EXISTING["Existing V1/Stage-10 Architecture"]
    E_UI["React + Vite PWA"] --> E_DEXIE["Dexie v2 (cases, localRevisions metadata only)"]
    E_DEXIE --> E_JSON["JSON Export Only (No Import/Preview)"]
    E_DEXIE --> E_SYNC["Linear Sync Engine (No Plan Gate / No Device Registry)"]
    E_SYNC --> E_API["/api/v1 Express Router (No Entitlements / Backups)"]
    E_API --> E_DB["Postgres 0001 + Proposed 0002"]
  end

  subgraph TARGET["Proposed Stage 1-10 Target Architecture"]
    T_UI["Storage & Data Centre + Case History + Conflict Modal"] --> T_DEXIE["Dexie v3 (cases + soft-delete + caseSnapshots w/ SHA-256 + devices + localBackups)"]
    T_DEXIE --> T_PORT["Validated JSON Export & Staged Restore Preview (Zero Paywall)"]
    T_DEXIE -->|"Free Plan: Stays Local Only"| T_FREE["Zero Server Upload / Zero Sync"]
    T_DEXIE -->|"Plus / Pro Plan"| T_SYNC["Backoff + Jitter Sync Queue + 4-Choice Conflict Resolver"]
    T_SYNC --> T_API["/api/v1 + Plan Entitlements Guard + Payment Webhook Idempotency"]
    T_API --> T_PG["Postgres 0001 + 0002 + Additive 0003 (entitlements, storage_usage, devices, cloud_backups)"]
    T_API --> T_BK["Isolated Logical Backup Manifest & Checksum Restore Verifier"]
    T_ADMIN["Admin Control Plane (No Private Case Bodies)"] --> T_OPS["Cost Telemetry, Sync Health, Cloud Pause Switch & Retention Config"]
  end
```

---

## 3. Complete Clinical Data Lifecycle

```mermaid
stateDiagram-v2
  [*] --> DraftLocal: Create Case (Offline-Ready)
  DraftLocal --> SavedOnDevice: Debounced IndexedDB Transaction + SHA-256 Hash
  SavedOnDevice --> SnapshotCreated: Milestone / Manual Checkpoint / Pre-Restore Save
  SavedOnDevice --> Archived: Archive (Soft Organize)
  Archived --> SavedOnDevice: Restore Case
  SavedOnDevice --> RecentlyDeleted: Soft Delete (30-Day Local Recovery Window)
  RecentlyDeleted --> SavedOnDevice: Recover Deleted Case
  RecentlyDeleted --> Purged: Explicit Permanent Delete or Expiry

  SavedOnDevice --> FreeExport: Free Plan Portable JSON / Print / Copy (De-ID Checked)
  SavedOnDevice --> UpgradeMigration: Plus/Pro Upgrade -> Consent -> Batch Upload -> Integrity Check
  SavedOnDevice --> PendingSyncQueue: Plus/Pro Authenticated Edit
  PendingSyncQueue --> Syncing: Online + Backoff/Jitter + Cloud Enabled
  Syncing --> Synced: Server Revision Ack Matches Local
  Syncing --> ConflictDetected: Base Version Mismatch (HTTP 409)
  ConflictDetected --> ConflictResolved: Keep Local / Keep Cloud / Manual Field Merge / Save Both
  Synced --> CloudBackupPoint: Scheduled Encrypted Restore Point (Hash Verified)
  CloudBackupPoint --> RestorePreview: Tested Staging Restore + Integrity Check
```

---

## 4. Plan Comparison & Configurable Entitlements Matrix

> All limits live centrally in `@casequill/config/src/plans.ts` (`PLAN_CATALOG`) and are enforced server-side (`apps/api/src/entitlements.ts`). **Client plan badges are display-only.**

| Capability | PLAN A — Free / Local | PLAN B — Plus / Cloud | PLAN C — Pro / Advanced | FUTURE — Institution *(Not Enabled)* |
|---|---|---|---|---|
| **Price Model** | ₹0 Forever | Individual Monthly / Annual | Power / PG Monthly / Annual | Organisational Seat Billing *(Planned)* |
| **Local Offline Cases & Edits** | Full (configurable soft cap: 150 active; never auto-deletes) | Full (configurable soft cap: 1,000) | Full (unlimited local, soft cap: 5,000) | Managed Seat Quota *(Planned)* |
| **JSON Export & Print / Copy** | Full (No paywall) | Full | Full + Bulk Export Manifest | Org Template Export *(Planned)* |
| **Backup Restore Preview & Import** | Full (v1/v2/v3 compatible) | Full | Full | Org Admin Restore *(Planned)* |
| **Local Version Snapshots** | Last 10 milestones / case | Last 30 milestones / case | Last 100 milestones / case | Configurable *(Planned)* |
| **Cloud Sync & Multi-Device** | Off (Never uploads silently) | Enabled (Up to 3 active devices) | Enabled (Up to 8 active devices) | Org Managed Devices *(Planned)* |
| **Cloud Storage Allowance** | 0 MB | 512 MB | 2 GB (2,048 MB) | Pooled *(Planned)* |
| **Cloud Backup Restore Points** | N/A | Automated Daily · 30-day retention (30 points) | Automated Daily · 180-day retention (180 points) | Custom Retention *(Planned)* |
| **Deleted-Item Recovery Window** | 30 days local Trash | 30 days local + cloud Trash | 90 days local + cloud Trash | Auditable Policy *(Planned)* |
| **Private Case Access by Admin** | Never | Never | Never | Explicit User Share Only *(Never Default)* |

---

## 5. Security, Privacy & Clinical Safety Risk Register

| Risk ID | Threat / Failure Mode | Impact | Structural Control & Status |
|---|---|---|---|
| **SEC-01** | Free user case text uploaded silently or scraped into telemetry | High | Plan gate blocks Free sync in client + `403 ACCOUNT_NOT_ELIGIBLE` on `/api/v1/sync/operations`; strict PII/telemetry regex blocks clinical payloads (`PASS`). |
| **SEC-02** | Cross-user cloud access or mass-assignment (`ownerId`, `planTier`) | Critical | Derived `ownerId` from verified JWT only; `.strict()` Zod rejects extra keys; Postgres `FORCE ROW LEVEL SECURITY` isolates rows (`PASS` in API tests; `BLOCKED` live pgTAP without remote DB). |
| **SEC-03** | Client spoofing subscription tier (`X-Plan: pro`) | High | Server reads authoritative `account_entitlements` store/table only; client plan header ignored (`PASS`). |
| **SEC-04** | Silent overwrite during offline concurrent edit across two devices | Critical | Optimistic `baseVersion` lock triggers `409 CASE_VERSION_CONFLICT`, preserves server record + conflict copy, and surfaces 4-choice manual resolver (`PASS`). |
| **SEC-05** | Quota pressure causing silent deletion of student notes | High | Soft-warning banner (`Storage nearly full`) + export/archive guidance; system never deletes user cases to reclaim quota (`PASS`). |
| **SEC-06** | Billing downgrade wiping paid user's existing cloud records | High | Decoupled systems: downgrade pauses new uploads, preserves local cases untouched, retains existing cloud data read/export access for transition period (`PASS`). |
| **SEC-07** | Admin viewing private case text inside support/ops views | Critical | Admin API returns aggregate storage MB, plan counts, error categories, and hashed user IDs only; `0002` & `0003` grant zero `SELECT` RLS on private `cases` (`PASS`). |
| **SEC-08** | True end-to-end encryption (E2EE) false claim | Medium | Documentation explicitly states TLS in transit + provider encryption at rest (SSE) on Postgres/Backups; CaseQuill does **not** falsely claim zero-knowledge E2EE (`PASS`). |
