# Security Test Report (`docs/qa/security-test-report.md`)

**Suite:** `tests/security/api-v1-and-boundaries.test.ts`, `bun audit`, and production bundle secret/AI scan  
**Execution Command:** `npm run test:security` (**10/10 `PASS`**)  
**Detailed Narrative & PoC Summary:** See `/walkthrough.md`.

| Test ID | Control / Threat Vector | Result | Evidence |
|---|---|---|---|
| `SEC-001` | Fail-closed Bearer authentication on `/api/v1` | `PASS` | Missing & forged tokens rejected with `401 AUTH_REQUIRED` / `401 AUTH_INVALID` |
| `SEC-002` | Cross-user isolation (unauthorized access across `GET`, `PATCH`, `DELETE`, `PUT /facts`, `POST /outputs/compose`, `GET /cases`, `POST /account/export`) | `PASS` | User B received `404 CASE_NOT_FOUND` on all User A IDs; 0 cross-user records leaked |
| `SEC-003` | Mass-assignment & input validation (`ownerId`, `role`, invalid `factState`, unknown `fieldId`) | `PASS` | Strict Zod schemas rejected all injected/invalid payloads with `400` |
| `SEC-004` | Optimistic concurrency conflict-copy preservation & sync idempotency | `PASS` | Stale `PATCH` returned `409 CASE_VERSION_CONFLICT` + `conflict_saved_as_copy`; replayed `idempotencyKey` returned `duplicate_replayed` |
| `SEC-005` | Security headers, strict CORS allowlist, per-account rate limit (`429 RATE_LIMITED`), zero-payload logging | `PASS` | Verified `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-Robots-Tag`, `Cache-Control: no-store`, untrusted Origin rejected, `429` with `Retry-After`, 0 clinical/token strings in logs |
| `SEC-006` | Account deletion confirmation guard | `PASS` | Rejected invalid confirmation phrase (`400`); accepted `"DELETE MY ACCOUNT"` (`202`) |
| `ARC-001` | SQL migration static check: 10 tables, `ENABLE` + `FORCE ROW LEVEL SECURITY`, append-only triggers | `PASS` | Verified in `supabase/migrations/0001_initial_core_schema.sql` |
| `ARC-002` | Service worker static cache isolation (`public/sw.js`) | `PASS` | Allowlist-only (`isCacheableStaticPath`); excludes `/api/`, `/auth/`, `Authorization`, `Cookie`, `Set-Cookie`, `no-store`, `private` |
| `ARC-003` | Public marketing site isolation (`apps/site`) | `PASS` | Zero Dexie or private app imports; `robots.txt` disallows `/api/` and `/app/` |
| `ARC-004` | Gate 0 AI lock & production bundle secret scan | `PASS` | 0 `@google/genai` imports, 0 secret patterns in `dist/assets/*`, `bun audit` 0 vulnerabilities (277 packages) |
| `SEC-007` | Live Supabase Auth token lifecycle & live Postgres `pgTAP` RLS execution | `BLOCKED` | No live Supabase credentials, `supabase` CLI, `psql`, or Docker in container |
