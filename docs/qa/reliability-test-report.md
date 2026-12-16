# Offline, PWA Reliability & Recovery Test Report (`docs/qa/reliability-test-report.md`)

| Test ID | Reliability Scenario | Execution Method | Result |
|---|---|---|---|
| `REL-001` | Offline editing (`page.context().setOffline(true)`), title edit, reconnect, full page reload (`networkidle`) verifies draft persists in IndexedDB | Playwright (`vite preview`) | `PASS` |
| `REL-002` | Dexie schema v1 -> v2 upgrade preserves existing v1 cases while adding `syncOperations`, `consentRecords`, and `sectionFeedback` tables | `INT-007` (`fake-indexeddb`) | `PASS` |
| `REL-003` | Optimistic conflict preservation (`preserveConflictAsDuplicateCopy` locally + `409 CASE_VERSION_CONFLICT` in `/api/v1`) saves duplicate `conflict_saved_as_copy` without overwriting original | `INT-003`, `SEC-004` | `PASS` |
| `REL-004` | Sync operation idempotency replay deduplication (`POST /api/v1/sync/operations`) prevents double-version increment | `SEC-004` | `PASS` |
| `REL-005` | Service worker cache isolation (`public/sw.js`, `casequill-static-v2`): static allowlist only; refuses `/api/`, `/auth/`, `Authorization`, `Cookie`, `Set-Cookie`, `Cache-Control: no-store/private` | `ARC-002` | `PASS` |
| `REL-006` | Storage write error banner surfaced cleanly in UI without crashing React tree | `App.tsx` error handling | `PASS` |
| `REL-007` | Full multi-device real network drop/reconnect sync against live Supabase Postgres | No live Supabase backend provisioned | `BLOCKED` |
| `REL-008` | Managed Postgres backup/PITR restore drill (`docs/operations/backup-restore.md`) | No live Postgres instance provisioned | `BLOCKED` |
