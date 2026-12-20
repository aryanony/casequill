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
   - Confirmed zero third-party AI client SDK imports across all runtime source files and production build bundles (`dist/assets/*`).
   - Confirmed `apps/site` imports only static draft template metadata from `@casequill/templates` with zero access to Dexie or private user data.
   - Dependency audit (`bun audit`) reported **0 vulnerabilities** across 249 checked packages.

5. **Billing Escalation, Webhook Integrity, Default Plan & Referral Hardening (`apps/api/src/router.ts`)**
   - **Risk found:** `POST /api/v1/billing/subscription/change-plan` allowed authenticated users to switch directly from `free` to paid plans (`pro`, `plus`, `starter`) without payment verification; `createCaseQuillApiApp` defaulted omitted `defaultPlanTier` to `'plus'`; payment webhook signatures were computed over re-serialized JSON instead of raw bytes; sandbox checkout defaulted open even in production; and `claim-referral` accepted client-supplied `emailVerified` / `onboardingActivated` flags.
   - **Fix verified:** Blocked self-service upgrades to paid tiers (`402 PAID_UPGRADE_REQUIRES_CHECKOUT`), leaving only non-destructive downgrade to `free`; changed API factory default to fail-closed `'free'`; captured raw request body bytes (`req.rawBody`) for exact HMAC verification; disabled sandbox payment confirmation unconditionally when `environment === 'production'`; and derived referral verification flags server-side from the authenticated token principal and environment.

6. **Modular Multi-Provider AI Gateway & Encrypted BYOK Vault (`apps/api/src/ai-gateway/*`, `supabase/migrations/0006_ai_gateway_byok_proposed.sql`)**
   - **Controls verified:** Implemented native `fetch` adapters for Google Gemini, OpenAI, Anthropic Claude, and custom OpenAI-compatible HTTPS endpoints with zero frontend AI SDK bundles. Clinical case transmission remains permanently hard-locked OFF (`403 GATE_0_LOCKED`).
   - **Key protection & endpoint guard:** User BYOK credentials are encrypted at rest with AES-256-GCM bound to owner account AAD using `AI_CREDENTIAL_ENCRYPTION_KEY` (never persisted in browser storage, never returned in API responses, last-4 fingerprint only, redacted from error text). Custom provider endpoints strictly allow public HTTPS hosts only and block loopback, private, link-local, and cloud metadata addresses.
   - **Additive schema proposed:** Added `0006_ai_gateway_byok_proposed.sql` (`PROPOSED ONLY — NOT APPLIED`) covering 5 AI tables with `ENABLE` + `FORCE ROW LEVEL SECURITY` while preserving migrations `0001`–`0005` untouched.

## Remaining Environment-Blocked Security Checks

- Live Supabase Auth session lifecycle (email/OTP expiry, password reset, MFA, token revocation) and live PostgreSQL `pgTAP` RLS execution tests are **BLOCKED** in this container because no live Supabase project credentials, `supabase` CLI, `psql`, or Docker daemon are available.
- Live AI provider connectivity probes (Google Gemini, OpenAI, Anthropic, custom endpoints), live Razorpay checkout/webhook settlement, and production SMTP email delivery are **BLOCKED** pending staging/production environment secrets.

---

## PoC Verification

All executable security proof-of-concept tests are automated in `tests/security/api-v1-and-boundaries.test.ts` and `tests/security/end-to-end-integration-and-ai.test.ts` and executed via Vitest against live local HTTP instances of the `/api/v1` router (`32/32` test files, `190/190` tests passing, plus `11/11` config tests passing):

| Check ID | Scenario Tested | Verification Result |
|---|---|---|
| `SEC-001` | Unauthenticated and forged-token requests to `/api/v1/cases` | **PASS** — Rejected with `401 AUTH_REQUIRED` and `401 AUTH_INVALID`. |
| `SEC-002` | Cross-user access attempt: User B calls `GET`, `PATCH`, `DELETE`, `PUT /facts`, `POST /outputs/compose`, `GET /cases`, and `POST /account/export` targeting User A's case ID | **PASS** — Every direct access returned `404 CASE_NOT_FOUND`; User B list and export contained zero User A records. |
| `SEC-003` | Mass-assignment attempt injecting `ownerId` and `role: "admin"` on `POST /api/v1/cases`, plus invalid fact state `"normal"` and unknown template field ID | **PASS** — All rejected with `400` and zero unauthorized mutations. |
| `SEC-004` | Stale version `PATCH` conflict and replayed offline `POST /api/v1/sync/operations` idempotency key | **PASS** — Stale update returned `409 CASE_VERSION_CONFLICT` and preserved a separate `conflict_saved_as_copy` record without overwriting the original; replayed sync key returned `duplicate_replayed` without double-incrementing version. |
| `SEC-005` | Security headers, untrusted CORS origin (`https://evil-attacker.example`), rate limit exhaustion, and structured log spy inspection | **PASS** — Security headers verified, untrusted origin omitted, rate limit triggered `429 RATE_LIMITED` with `Retry-After`, and zero clinical titles, user IDs, or tokens appeared in logs. |
| `SEC-006` | Account deletion request without exact confirmation phrase `"DELETE MY ACCOUNT"` | **PASS** — Rejected with `400`; accepted (`202`) only with exact confirmation phrase. |
| `INT-001` | Fail-closed `free` default tier + self-service `free → pro` escalation attempt on `POST /api/v1/billing/subscription/change-plan` | **PASS** — Default tier verified as `free`; escalation blocked with `402 PAID_UPGRADE_REQUIRES_CHECKOUT`; non-destructive downgrade to `free` succeeded (`200`). |
| `INT-002` | Raw-body HMAC signature verification on payment webhook with custom whitespace + sandbox confirm attempt in `production` | **PASS** — Raw-body HMAC verified (`200`); sandbox confirmation blocked unconditionally in production (`403 SANDBOX_CHECKOUT_DISABLED`). |
| `INT-003` | Full 20-specialty catalogue (9 published) & exact `templateId` preservation across case create and sync | **PASS** — All 20 specialties returned; Surgery and OBGYN `templateId`s preserved intact on create and sync. |
| `AI-001` | Outbound custom endpoint validation against HTTP, loopback (`127.0.0.1`, `localhost`), private IP (`10.x`, `192.168.x`), and cloud metadata (`169.254.169.254`, `metadata.google.internal`) | **PASS** — Public HTTPS allowed; all non-HTTPS, loopback, private, and metadata hosts rejected. |
| `AI-002` | AES-256-GCM BYOK encryption, owner-AAD binding, secret redaction, cross-user test/delete isolation, simulated test probe, and key revocation | **PASS** — Plaintext key absent from ciphertext and API response; cross-owner decryption threw; cross-user test/delete returned `404`; owner revoke returned `200`. |
| `AI-003` | Adapter error normalization (`401`, `404`, `429`, malformed JSON, timeout), Gate 0 hard lock on clinical & locked synthetic generation, Admin AI RBAC & unlock block | **PASS** — Every error class mapped accurately; clinical & locked AI calls returned `403`; admin unlock returned `403 GATE_0_LOCKED`; read-only role mutation denied (`403`). |
| `ARC-001` – `ARC-004` + `0006` | Static verification of `FORCE ROW LEVEL SECURITY` on `0001` (10 tables) and proposed `0006` (5 AI tables), `public/sw.js` cache exclusions, `apps/site` isolation, and zero AI SDK imports | **PASS** — All architectural boundary assertions passed. |
