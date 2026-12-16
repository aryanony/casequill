# CaseQuill — Monitoring, Alerting & Incident Response Runbook (Stage 8)

**Date:** 2026-12-16  
**Local Health/Readiness/Scrubbing Implementation:** `PASS`  
**External Alert Routing (Uptime Monitor / Pager / Log Sink):** `BLOCKED` (requires staging hosting account)

---

## 1. Operational Endpoints Implemented (`apps/api/src/router.ts`)

| Endpoint | Purpose | Healthy Response | Degraded Response |
| --- | --- | --- | --- |
| `GET /healthz` | Liveness check (process alive, no DB dependency) | `200 { status: "ok", environment, releaseVersion, timestamp }` | Non-200 / timeout |
| `GET /readyz` | Readiness check (verifies Supabase/DB reachability via `checkSupabaseReadiness`) | `200 { status: "ready", database: "reachable" }` | `503 { status: "not_ready", database: "unreachable" }` |
| `GET /api/v1/status` | Public status & Gate 0 AI transparency | `200 { status: "operational" \| "maintenance", aiPolicy: { enabled: false, gate: "GATE_0_DISABLED" } }` | — |

---

## 2. Privacy-Safe Structured Logging & Error Scrubbing

- `StructuredApiLog` logs **only**: `timestamp`, `requestId`, `method`, `path`, `status`, `userIdHash` (SHA-256 truncated hash), and `errorCode`.
- **Never logged:** clinical titles, facts, chief complaints, patient names, raw emails, Bearer tokens, or request/response bodies.
- `scrubErrorForMonitoring` (`apps/api/src/supabase-adapter.ts`) strips email addresses, Bearer JWTs, and clinical text before emitting error summaries.

---

## 3. Recommended Staging Alert Thresholds (Configure Upon Hosting)

| Signal | Threshold | Severity | Immediate Action |
| --- | --- | --- | --- |
| `GET /readyz` returns `503` for >= 2 consecutive checks (60s) | Critical | Page on-call | Inspect Supabase staging DB health; verify local offline PWA still saves to IndexedDB |
| HTTP `5xx` rate > 1% over 5 min | High | Alert engineering | Check API logs by `requestId`; consider enabling `CASEQUILL_MAINTENANCE_MODE=true` if data integrity is at risk |
| Spike in `401 AUTH_INVALID` or `429 RATE_LIMITED` | Medium | Security review | Inspect abusive IP/account hashes; rotate staging keys if token compromise suspected |
| `pgTAP` RLS verification fails in CI | Blocker | Halt staging deploy | Immediately block deployment and audit `supabase/migrations/` |

---

## 4. Synthetic Incident-Response Tabletop & Local Verification Exercise

Executed during Stage 8 automated verification (`tests/load/api-concurrency.test.ts` & `tests/integration/multi-device-sync.test.ts`):
1. **Simulated Database Outage (`dbHealthy = false`):** `GET /readyz` immediately transitioned from `200` to `503 DEPENDENCY_UNAVAILABLE` while `GET /healthz` remained `200`. (`PASS`)
2. **Simulated Emergency Maintenance Mode (`maintenanceActive = true`):** All mutating writes (`POST /api/v1/cases`, etc.) returned `503 MAINTENANCE_MODE`, while read-only `GET /api/v1/cases` and `/healthz` continued serving cleanly. (`PASS`)
3. **Simulated Server `500` / Network Disconnect During Sync:** Client sync engine transitioned local draft to `Sync needs attention`, preserved the local IndexedDB draft and sync queue intact, and automatically synced to `Synced` once connectivity restored. (`PASS`)
