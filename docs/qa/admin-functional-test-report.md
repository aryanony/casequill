# CaseQuill Admin Control Centre Functional Test Report (Stage 9C)

- **Audit Date:** 2026-12-16
- **Surfaces Tested:** Separate Admin UI (`apps/admin/src/AdminApp.tsx`, served locally via `/?surface=admin`) and Admin API (`apps/api/src/admin-router.ts`)
- **Automated Verification:** Playwright responsive + `axe-core` audit (**PASS**) + Vitest API suite (**11/11 PASS**)
- **Live Remote Backend Connection:** **BLOCKED** (local preview mode clearly labeled; remote staging infrastructure not yet provisioned)

## 1. Functional Module Verification (§15 A–K + §17 Wizard)

| Module | Functional Checks Executed | Status |
| --- | --- | --- |
| **A. Command Centre** | Renders honest `NOT READY` launch status, `GATE 0 — LOCKED OFF`, pending Draft v1 template count, audit count, and 3 privacy/security boundary cards | **PASS** |
| **Guided Setup Wizard (§17)** | Displays 6 sequential setup milestones with verification checks, owner roles, runbook refs, and zero secret paste-in inputs | **PASS** |
| **B. Environments** | Prominent color + text banner separates `DEVELOPMENT`, `STAGING`, and `PRODUCTION — RESTRICTED`; maintenance toggle enforces role, MFA, audit reason, and production confirmation phrase | **PASS** |
| **C. Credential Registry** | Displays `configured` / `missing` status, env var name, owner, rotation interval, non-secret verify check, and provider console link; zero reveal/copy-secret buttons | **PASS** |
| **D. Deployments & Releases** | Lists release matrix across `apps/site`, `apps/app`, `apps/api`, `apps/admin` with honest staging/production status | **PASS** |
| **E. Database Operations** | Shows `0001` untouched and `0002` proposed/not applied with explicit `NO SQL EDITOR` badge | **PASS** |
| **F. Feature Flags** | Environment-scoped toggles work for non-locked flags; clicking `ai_assistance_enabled` triggers `Blocked (403 GATE_0_LOCKED)` notice and denied audit event | **PASS** |
| **G. Security & RBAC** | Displays 6-role least-privilege matrix confirming `NEVER` private case access and mandatory MFA | **PASS** |
| **H. Feedback Intelligence** | 11-state status filter & workflow selector; blocks testimonial approval on private items without explicit user consent | **PASS** |
| **I. Clinical Content** | Blocks `platform_admin` from recording sign-off (`403 CLINICAL_REVIEWER_REQUIRED`); permits `clinical_reviewer` with MFA and `>= 10`-char rationale | **PASS** |
| **J. Users & Privacy Ops** | Displays anonymized user hashes and privacy queue only, with explicit `PROHIBITED` private case boundary | **PASS** |
| **K. Monitoring & Audit** | Append-only audit stream immediately reflects allowed and denied actions from session mutations | **PASS** |
| **Responsive & A11y (`320px`–`1920px`)** | `0px` horizontal overflow across `320`, `390`, `768`, `1024`, `1280`, `1440`, `1920`; `0` `axe-core` violations; `0` console errors | **PASS** |
