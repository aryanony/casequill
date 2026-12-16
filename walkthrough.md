# Security Summary

This security audit reviewed the CaseQuill local-first clinical documentation workspace, the versioned `/api/v1` contract router, the PostgreSQL schema migration, the offline service worker, and the public marketing site boundary.

## What Was Hardened and Verified

1. **Offline Cache Isolation (`public/sw.js`)**
   - **Risk found:** The initial service worker cached generic document responses without inspecting response headers or restricting cached URL paths, creating a risk of caching private or authenticated pages on shared ward devices.
   - **Fix verified:** Upgraded to `casequill-static-v2` with a strict static path allowlist (`isCacheableStaticPath`), rejecting `/api/*`, `/auth/*`, requests carrying `Authorization` or `Cookie` headers, cross-origin responses, `Set-Cookie` responses, and `Cache-Control: no-store` or `private` responses.

2. **API Authentication, Ownership Isolation, and Mass-Assignment Protection (`apps/api/src/router.ts`)**
   - **Controls verified:** Every private `/api/v1` route fails closed without a valid Bearer token (`401 AUTH_REQUIRED` / `AUTH_INVALID`). Case ownership is derived strictly from the verified token principal and checked on every read, update, fact write, compose, sync, export, and delete route; cross-user attempts return `404 CASE_NOT_FOUND` so neither clinical data nor record existence is exposed.
   - **Input & schema strictness:** All JSON bodies are validated with strict schemas that reject unexpected fields such as `ownerId`, `role`, or `isAdmin` (`400 CASE_VALIDATION_FAILED`), reject non-standard fact states such as `"normal"` (`400 FACT_STATE_INVALID`), and reject field IDs not present in the case template.
   - **Abuse & leakage controls:** Per-account sliding-window rate limiting (`429 RATE_LIMITED` with `Retry-After`), strict response security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store, private`), strict CORS origin allowlisting, and zero-payload structured logging (never logs clinical titles, facts, or Bearer tokens).

3. **Database Row-Level Isolation & Append-Only Audit Trail (`supabase/migrations/0001_initial_core_schema.sql`)**
   - **Fix verified:** Enforced `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` on all 10 core tables, added `detail_note` columns to `case_facts` and `case_fact_revisions`, and added database-level `enforce_append_only` triggers preventing updates or deletes on `case_fact_revisions` and `audit_events`.

4. **Zero-AI Boundary & Public/Private Separation**
   - Confirmed zero `@google/genai` or external AI SDK imports across all runtime source files and production build bundles (`dist/assets/*`).
   - Confirmed `apps/site` imports only static draft template metadata from `@casequill/templates` with zero access to Dexie or private user data.
   - Dependency audit (`bun audit`) reported **0 vulnerabilities** across 277 checked packages.

## Remaining Environment-Blocked Security Checks

- Live Supabase Auth session lifecycle (email/OTP expiry, password reset, MFA, token revocation) and live PostgreSQL `pgTAP` RLS execution tests are **BLOCKED** in this container because no live Supabase project credentials, `supabase` CLI, `psql`, or Docker daemon are available. These must be executed against a staging Supabase project before any public launch.

---

## PoC Verification

All executable security proof-of-concept tests are automated in `tests/security/api-v1-and-boundaries.test.ts` and executed via `npm run test:security` against a live local HTTP instance of the `/api/v1` router and static repository artifacts:

| Check ID | Scenario Tested | Verification Result |
|---|---|---|
| `SEC-001` | Unauthenticated and forged-token requests to `/api/v1/cases` | **PASS** — Rejected with `401 AUTH_REQUIRED` and `401 AUTH_INVALID`. |
| `SEC-002` | Cross-user access attempt: User B calls `GET`, `PATCH`, `DELETE`, `PUT /facts`, `POST /outputs/compose`, `GET /cases`, and `POST /account/export` targeting User A's case ID | **PASS** — Every direct access returned `404 CASE_NOT_FOUND`; User B list and export contained zero User A records. |
| `SEC-003` | Mass-assignment attempt injecting `ownerId` and `role: "admin"` on `POST /api/v1/cases`, plus invalid fact state `"normal"` and unknown template field ID | **PASS** — All rejected with `400` and zero unauthorized mutations. |
| `SEC-004` | Stale version `PATCH` conflict and replayed offline `POST /api/v1/sync/operations` idempotency key | **PASS** — Stale update returned `409 CASE_VERSION_CONFLICT` and preserved a separate `conflict_saved_as_copy` record without overwriting the original; replayed sync key returned `duplicate_replayed` without double-incrementing version. |
| `SEC-005` | Security headers, untrusted CORS origin (`https://evil-attacker.example`), rate limit exhaustion, and structured log spy inspection | **PASS** — Security headers verified, untrusted origin omitted, rate limit triggered `429 RATE_LIMITED` with `Retry-After`, and zero clinical titles, user IDs, or tokens appeared in logs. |
| `SEC-006` | Account deletion request without exact confirmation phrase `"DELETE MY ACCOUNT"` | **PASS** — Rejected with `400`; accepted (`202`) only with exact confirmation phrase. |
| `ARC-001` – `ARC-004` | Static verification of 10-table `FORCE ROW LEVEL SECURITY` + append-only triggers, `public/sw.js` cache exclusions, `apps/site` isolation, and zero AI SDK imports | **PASS** — All 4 architectural boundary assertions passed (`10/10` security tests passing). |
