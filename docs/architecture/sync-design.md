# Offline-First Storage & Sync Design

## Local Storage Reality (PRD Section 7)
Phone and browser storage (`IndexedDB` via Dexie) enables bedside drafting under weak connectivity, but **it is not a safe medical archive**. Browser eviction, clearing site data, uninstalling, or device loss can delete unsynced drafts. The UI states this plainly and never claims local drafts are backed up.

## Exact Save-State Labels
- `Saved on this phone` — IndexedDB write succeeded; not confirmed on any remote server.
- `Syncing` — Remote sync operation in flight (Phase 3+).
- `Synced` — Remote server acknowledged latest revision (Phase 3+).
- `Sync paused` — Sync paused by user or local-only mode.
- `Sync needs attention` — Retryable or validation error requiring user review.
- `Conflict saved as a copy` — Server version diverged from `base_server_version`; both versions preserved with zero silent overwrite.

## Stage 8 Sync Engine Implementation (`apps/app/src/lib/sync-engine.ts`)
- **Push -> Pull Cycle (`runSyncCycle`):** Batches pending IndexedDB `syncOperations` with stable UUID `idempotencyKey` values to `POST /api/v1/sync/operations`, updates `serverVersion` and sets `Synced` ONLY after genuine HTTP 200 acknowledgement, then pulls owned cases via `GET /api/v1/cases?includeArchived=true` without overwriting locally dirty records.
- **Zero Silent Overwrite:** On `conflict_saved_as_copy`, both the server's `currentCase` and the preserved `conflictCopy` (`saveState: 'conflict_saved_as_copy'`) are written to IndexedDB.
- **Failure Recovery:** Network drops, timeouts, `401`, `429`, and `5xx` responses revert affected cases to `Sync needs attention` and preserve pending queue entries for clean retry.
- **Shared-Device Account Switch Guard:** `inspectAccountSwitchSafety` and `clearLocalWorkspaceForAccountSwitch` block silent deletion of unsynced drafts unless the user explicitly acknowledges discarding unsynced local data before switching accounts.
- **Verification Status:** Verified end-to-end across two isolated Dexie databases over local HTTP `/api/v1` (`tests/integration/multi-device-sync.test.ts`: `PASS`); live remote staging Supabase execution remains `BLOCKED` pending staging credentials.
