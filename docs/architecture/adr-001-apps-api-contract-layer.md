# ADR-001: Dedicated `apps/api` Versioned `/api/v1` Contract Layer

**Status:** Accepted  
**Date:** 2026-12-16  
**Related Decisions:** `D-05`, `D-08`, `D-11`, `D-12`

## Context
The original PRD specifies a React + Vite private PWA (`apps/app`), a public Next.js marketing site (`apps/site`), shared domain/schema/composer packages (`packages/*`), a PostgreSQL + RLS database on Supabase (`supabase/migrations/0001_initial_core_schema.sql`), and a versioned `/api/v1` HTTP contract (PRD §11.11) enforcing:
- Server-side Bearer authentication & authorization,
- Strict Zod validation rejecting mass assignment and invalid fact states,
- Optimistic concurrency conflict-copy preservation (`409 CASE_VERSION_CONFLICT` + `conflict_saved_as_copy`),
- Idempotent offline sync replay (`POST /api/v1/sync/operations`),
- Per-account sliding-window rate limiting (`429 RATE_LIMITED`),
- Strict response security headers, allowlist CORS, request IDs, and zero-payload structured logging.

Relying exclusively on direct browser-to-PostgREST calls cannot enforce custom per-account sliding-window rate limits, deterministic server-side Case Sheet/ISBAR composition using shared `@casequill/composer`, atomic conflict-copy creation with standardized `CASE_VERSION_CONFLICT` payloads, or zero-payload structured API audit logging.

## Decision
Introduce `apps/api` (`@casequill/api`) inside the existing monorepo as a lightweight, stateless Express TypeScript API service hosting `/api/v1/*`, `/healthz`, and `/readyz`:
1. **RLS Is Never Bypassed:** `apps/api/src/supabase-store.ts` executes user reads/writes using a per-request Supabase client bound to the caller's verified `Authorization: Bearer <jwt>` so PostgreSQL `FORCE ROW LEVEL SECURITY` remains the primary database-level isolation boundary even if an API bug occurred.
2. **Pluggable Repository Contract:** `createCaseQuillApiApp` accepts any async `CaseRepository` — running against `SupabaseCaseRepository` in staging/production and `InMemoryCaseContractStore` in deterministic local automated unit/security/concurrency tests without mocking Supabase as a fake live database.
3. **Deployment Compatibility:** Deployable as a dedicated Node service or Vercel Serverless Function (`vercel.api.staging.json`) on `api-staging.<domain>` while keeping `apps/site` strictly isolated from private case data.

## Consequences
- **Positive:** Single source of truth for validation (`@casequill/schemas`), deterministic rendering (`@casequill/composer`), rate limiting, conflict preservation, and zero-payload logging; independently testable locally and in staging.
- **Trade-off:** Adds one additional staging deployment target (`apps/api`) alongside `apps/app` and `apps/site`, configured via `vercel.api.staging.json` and documented in `docs/qa/staging/staging-deployment-checklist.md`.
