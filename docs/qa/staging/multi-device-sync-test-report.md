# CaseQuill — Multi-Device Sync Test Report (Stage 8)

**Date:** 2026-12-16  
**Local Two-Device IndexedDB <-> HTTP `/api/v1` Execution:** `PASS` (`tests/integration/multi-device-sync.test.ts`, 4/4 scenarios passed in 854ms)  
**Live Remote Staging Supabase Multi-Device Execution:** `BLOCKED` (awaiting deployed staging Supabase + staging API host)

---

## 1. Sync Engine Guarantees Verified (`apps/app/src/lib/sync-engine.ts`)

1. **Honest Save States (PRD §7):**
   - Local writes always start as `Saved on this phone` (`saved_on_phone`).
   - Transitions to `Syncing` (`syncing`) during active HTTP push.
   - Transitions to `Synced` (`synced`) **only** after genuine HTTP 200 acknowledgement from `/api/v1/sync/operations`.
   - Transitions to `Sync needs attention` (`sync_needs_attention`) on network drop, timeout, `401`, `429`, or `5xx` — keeping the local sync queue intact for retry.
   - Transitions to `Conflict saved as a copy` (`conflict_saved_as_copy`) whenever optimistic `baseVersion` mismatches server `version`.
2. **Idempotency:** Every queued sync operation sends a stable UUID `idempotencyKey`; duplicate submissions return `duplicate_replayed` without re-applying mutations or duplicating revisions.
3. **Shared-Device Protection:** `inspectAccountSwitchSafety` and `clearLocalWorkspaceForAccountSwitch` prevent silent loss of User A's unsynced local drafts when switching accounts on a shared ward computer/tablet.

---

## 2. Executed Multi-Device Test Scenarios

| Scenario | Description | Local HTTP `/api/v1` Status | Remote Staging Status |
| --- | --- | --- | --- |
| **Scenario A — Normal Two-Device Sync** | Device A creates offline draft -> pushes (`v1`, `synced`) -> Device B pulls -> Device B edits & pushes (`v2`) -> Device A pulls `v2` cleanly | `PASS` | `BLOCKED` |
| **Scenario B — Offline Concurrent Conflict** | Device A & B both start at `v1`, edit same case offline; A syncs (`v2`); B reconnects with stale `v1` -> server returns `conflict_saved_as_copy` with both `currentCase` and `conflictCopy`; Device B preserves both clinical revisions with zero silent overwrite | `PASS` | `BLOCKED` |
| **Scenario C — Failure Recovery & Idempotency** | Simulated network drop (`ECONNRESET`), HTTP `500`, expired token (`401`), genuine retry recovery -> `synced`, plus duplicate `idempotencyKey` returning `duplicate_replayed` | `PASS` | `BLOCKED` |
| **Scenario D — Shared-Device Account Switch** | User A has unsynced local draft -> switch without acknowledgement is blocked (`cleared: false`); with explicit acknowledgement local DB wipes cleanly so User B sees zero User A records | `PASS` | `BLOCKED` |
