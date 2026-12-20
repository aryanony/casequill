# CaseQuill — Concurrency & Conflict Preservation Test Report (Stage 8)

**Date:** 2026-12-16  
**Local Concurrency & Conflict Verification:** `PASS`  
**Live PostgreSQL Concurrent Transaction Verification:** `BLOCKED` (awaiting staging PostgreSQL instance)

---

## 1. Optimistic Concurrency Policy (PRD §7 — Never Silently Overwrite)

Clinical case notes captured on wards must never disappear due to last-write-wins overwrites. CaseQuill enforces monotonic integer `version` checks across:
- `PATCH /api/v1/cases/:id` (requires `expectedVersion`)
- `PUT /api/v1/cases/:id/facts/:fieldId` (optional `expectedVersion` checked when supplied)
- `POST /api/v1/sync/operations` (`baseVersion` checked per operation)

When `expectedVersion !== current.version`:
1. The server keeps the authoritative current record untouched.
2. The server creates a separate preserved duplicate copy with `saveState: 'conflict_saved_as_copy'` and title suffix `[Conflict copy]`.
3. The server returns both `currentCase` and `conflictCopy` (HTTP `409 CASE_VERSION_CONFLICT` on direct routes; item status `conflict_saved_as_copy` on batch sync).
4. The client persists both versions into IndexedDB so the student/doctor can inspect and reconcile both versions manually.

---

## 2. Verified Concurrency Test Cases

| Test Case | Suite | Result | Notes |
| --- | --- | --- | --- |
| Stale `PATCH /api/v1/cases/:id` returns `409` and preserves conflict copy | `tests/security/api-v1-and-boundaries.test.ts` (`SEC-004`) | `PASS` | Original + `[Conflict copy]` both intact |
| Two offline devices diverging from `v1` both survive sync without data loss | `tests/integration/multi-device-sync.test.ts` (Scenario B) | `PASS` | Device B holds Device A's `v2` AND Device B's `[Conflict copy]` |
| Duplicate `idempotencyKey` replay under retry storms | `tests/integration/multi-device-sync.test.ts` (Scenario C) & `SEC-005` | `PASS` | Returns `duplicate_replayed`; no version bump or duplicate copy |
| 50 concurrent users executing create + fact put + compose simultaneously | `tests/load/api-concurrency.test.ts` | `PASS` | 150/150 operations succeeded; 0 lost acknowledged writes; 0 cross-user leaks |
| Live PostgreSQL multi-connection transaction contention | Live Staging PostgreSQL | `BLOCKED` | Requires staging Supabase PostgreSQL instance |
