# CaseQuill — `/api/v1` Integration Report & Complete Endpoint Inventory (Stage 8)

**Date:** 2026-12-16  
**Local Express `/api/v1` Contract Tests:** `PASS` (all 52 Vitest tests passing across unit, integration, security, multi-device sync, and concurrency suites)  
**Live Staging Supabase-Backed `/api/v1` Verification:** `BLOCKED` (awaiting staging Supabase project & deployed staging API host)

---

## 1. Architectural Rationale

Per `docs/architecture/adr-001-apps-api-contract-layer.md`, `apps/api` serves as the thin versioned HTTP contract layer enforcing strict Zod validation (`.strict()`), optimistic concurrency (`409` duplicate conflict preservation), idempotent sync batching, deterministic server-side composition, sliding-window rate limits, operational health probes, and zero-payload structured logging — while delegating authentication and database isolation to Supabase Auth and PostgreSQL RLS (`apps/api/src/supabase-adapter.ts`).

---

## 2. Complete `/api/v1` Endpoint Inventory

| Method | Route | Auth Required | Input / Output Schema | Authorization Rules | Rate Limit | Status Codes | Error Codes | Verified By |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/healthz` | Public | None -> `{ status, environment, releaseVersion, timestamp }` | Public liveness probe | Exempt | `200` | — | `api-concurrency.test.ts` |
| `GET` | `/readyz` | Public | None -> `{ status, database, environment }` | Public readiness probe | Exempt | `200`, `503` | `DEPENDENCY_UNAVAILABLE` | `api-concurrency.test.ts` |
| `GET` | `/api/v1/status` | Public | None -> `{ status, environment, releaseVersion, aiPolicy }` | Public non-sensitive status (always `aiPolicy.enabled: false`) | Exempt | `200` | — | `api-concurrency.test.ts` |
| `GET` | `/api/v1/departments` | Public | None -> `{ departments[] }` | Public catalog | Exempt | `200` | — | `api-v1-and-boundaries.test.ts` |
| `GET` | `/api/v1/templates` | Public | None -> `{ templates[] }` | Public catalog (`draft_review_pending` clearly tagged) | Exempt | `200` | — | `api-v1-and-boundaries.test.ts` |
| `GET` | `/api/v1/me` | Bearer JWT | None -> `{ user: { userId, role, displayName } }` | Self only (from verified token) | Per-account | `200`, `401`, `429` | `AUTH_REQUIRED`, `AUTH_INVALID`, `RATE_LIMITED` | `api-v1-and-boundaries.test.ts` |
| `GET` | `/api/v1/profile` | Bearer JWT | None -> `{ profile }` | Self only (`ownerId === principal.userId`) | Per-account | `200`, `401`, `429` | `AUTH_REQUIRED`, `AUTH_INVALID`, `RATE_LIMITED` | `api-concurrency.test.ts` |
| `PATCH` | `/api/v1/profile` | Bearer JWT | `PatchProfileBodySchema` (`.strict()`) -> `{ profile }` | Self only; rejects role escalation (`admin`/`clinician`) | Per-account | `200`, `400`, `401`, `413`, `429`, `503` | `CASE_VALIDATION_FAILED`, `MAINTENANCE_MODE`, `MALFORMED_JSON`, `PAYLOAD_TOO_LARGE` | `api-concurrency.test.ts` |
| `GET` | `/api/v1/cases` | Bearer JWT | Query `?includeArchived=true` -> `{ cases[] }` | Strictly `ownerId === principal.userId` | Per-account | `200`, `401`, `429` | `AUTH_REQUIRED`, `AUTH_INVALID`, `RATE_LIMITED` | `api-v1-and-boundaries.test.ts`, `multi-device-sync.test.ts` |
| `POST` | `/api/v1/cases` | Bearer JWT | `CreateCaseBodySchema` (`.strict()`) -> `{ case }` | `ownerId` always forced from token; mass-assignment rejected | Per-account | `201`, `400`, `401`, `413`, `429`, `503` | `CASE_VALIDATION_FAILED`, `MALFORMED_JSON`, `PAYLOAD_TOO_LARGE`, `MAINTENANCE_MODE` | `api-v1-and-boundaries.test.ts`, `api-concurrency.test.ts` |
| `GET` | `/api/v1/cases/:id` | Bearer JWT | Param `id` -> `{ case }` | Owner only; cross-user returns `404` | Per-account | `200`, `401`, `404`, `429` | `CASE_NOT_FOUND` | `api-v1-and-boundaries.test.ts` |
| `PATCH` | `/api/v1/cases/:id` | Bearer JWT | `PatchCaseBodySchema` (`.strict()`, requires `expectedVersion`) -> `{ case }` or `{ conflictCopy }` | Owner only; version mismatch preserves copy (`409`) | Per-account | `200`, `400`, `401`, `404`, `409`, `429`, `503` | `CASE_VERSION_CONFLICT`, `CASE_NOT_FOUND`, `CASE_VALIDATION_FAILED` | `api-v1-and-boundaries.test.ts` |
| `DELETE` | `/api/v1/cases/:id` | Bearer JWT | Param `id` -> `{ deleted: true, caseId }` | Owner only (soft delete) | Per-account | `200`, `401`, `404`, `429`, `503` | `CASE_NOT_FOUND`, `MAINTENANCE_MODE` | `api-v1-and-boundaries.test.ts` |
| `PUT` | `/api/v1/cases/:id/facts/:fieldId` | Bearer JWT | `PutFactBodySchema` (`.strict()`) -> `{ case, revision }` | Owner only; template field validated; append-only revision created | Per-account | `200`, `400`, `401`, `404`, `409`, `429`, `503` | `CASE_NOT_FOUND`, `CASE_VALIDATION_FAILED`, `FACT_STATE_INVALID`, `CASE_VERSION_CONFLICT` | `api-v1-and-boundaries.test.ts`, `api-concurrency.test.ts` |
| `POST` | `/api/v1/cases/:id/outputs/compose` | Bearer JWT | `ComposeBodySchema` (`case_sheet` / `isbar` / `viva_cue_card`) -> `{ outputType, output }` | Owner only; deterministic, zero AI | Per-account | `200`, `400`, `401`, `404`, `429` | `CASE_NOT_FOUND`, `CASE_VALIDATION_FAILED` | `api-v1-and-boundaries.test.ts`, `api-concurrency.test.ts` |
| `POST` | `/api/v1/sync/operations` | Bearer JWT | `SyncOperationsBatchSchema` (`.strict()`) -> `{ results[] }` | Owner only; per-user idempotency key deduplication; `409` conflict preserves both versions | Per-account | `200`, `400`, `401`, `413`, `429`, `503` | `CASE_VALIDATION_FAILED`, `CASE_VERSION_CONFLICT`, `MAINTENANCE_MODE` | `multi-device-sync.test.ts`, `api-v1-and-boundaries.test.ts` |
| `POST` | `/api/v1/account/export` | Bearer JWT | None -> `{ exportedAt, cases[], revisions[], auditEvents[] }` | Strictly self-owned records only | Per-account | `200`, `401`, `429` | `AUTH_REQUIRED`, `AUTH_INVALID` | `api-v1-and-boundaries.test.ts` |
| `POST` | `/api/v1/account/delete-request` | Bearer JWT | `{ confirm: true }` -> `{ status: 'scheduled', requestId }` | Self only; records audit event | Per-account | `202`, `400`, `401`, `429`, `503` | `CASE_VALIDATION_FAILED`, `MAINTENANCE_MODE` | `api-v1-and-boundaries.test.ts` |

---

## 3. Security & Resilience Controls Verified

- **Malformed JSON Guard:** Invalid JSON payload returns `400 MALFORMED_JSON` with zero stack trace leakage (`PASS`).
- **Payload Size Guard:** Body > 256 KB returns `413 PAYLOAD_TOO_LARGE` (`PASS`).
- **Maintenance Mode Guard:** `maintenanceMode() === true` blocks all state-changing mutations (`POST`, `PUT`, `PATCH`, `DELETE`) with `503 MAINTENANCE_MODE` while keeping read-only endpoints and `/healthz` responsive (`PASS`).
- **Zero-Payload Logging:** Verified `StructuredApiLog` records request metadata and hashed user IDs only, never clinical titles, facts, or Bearer tokens (`PASS`).
- **CORS Allowlist & Security Headers:** Only explicitly allowlisted origins receive CORS headers; responses carry `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer` (`PASS`).
