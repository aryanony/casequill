# ADR-002: Stage 10 Multi-Surface Architecture, Visual Knowledge Hub & System State Governance

- **Status:** Accepted (Local Verified; Staging Deployment & Legal Sign-Off Pending)
- **Date:** 2026-12-16
- **Related Decisions:** D-02 (Eligibility), D-04 (Gate 0 Zero-AI), D-07 (De-ID), D-08 (Monorepo), D-14 (Unified Route Registry & Multi-Surface Completeness)

## 1. Context
Prior to Stage 10, CaseQuill's clinical workspace, PWA, and isolated Admin preview were operational locally, while the public website (`apps/site`), visual documentation (`/docs`), system error screens (`400`–`503`), and auth recovery flows lacked a single route authority and cohesive user experience.

## 2. Decisions
1. **Single Route Registry (`packages/config/src/route-registry.ts`):** All routes across `site`, `docs`, `app`, `admin`, and `system` are defined in one TypeScript module that programmatically generates `apps/site/public/sitemap.xml` and enforces `indexable: false` / `includeInSitemap: false` for private, admin, auth, API, and system routes.
2. **Strict Public vs Internal Documentation Split:** User-facing learning belongs in the interactive 3-layer Visual Knowledge Hub (`/docs`). Internal runbooks, security architecture, threat boundaries, and legal sign-off registers stay exclusively in repository `/docs/*` and are never published to public `/docs` or `sitemap.xml`.
3. **Calm, Complete Error & Auth Recovery Library:** All 12 HTTP global error states and 13 authentication/recovery states live in reusable components (`SystemStatesLibrary.tsx`, `AuthStatesView.tsx`) that protect local IndexedDB drafts and never expose raw stack traces or secrets.
4. **Honest Pre-Launch Labeling:** Every legal policy carries a prominent `Draft — Pending Qualified Indian Legal Review` banner; Draft v1 clinical templates keep `Draft template — clinical review pending`; PG/Doctor/Faculty personas are explicitly marked `FUTURE`.

## 3. Consequences
- **Positive:** Automated unit tests prevent accidental leakage of private/admin/API routes into `sitemap.xml` and verify exact parity across `robots.txt`, route registry, and HTTP 404 handling.
- **Constraint:** Before public launch, qualified Indian legal counsel must replace bracketed entity/grievance placeholders, clinical faculty must approve Draft v1 templates, and Supabase staging must be provisioned and live-tested.
