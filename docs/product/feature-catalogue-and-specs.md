# CaseQuill Master Feature Catalogue, Functional Specs & Traceability Matrix

## 1. Master Feature Catalogue & Requirements Traceability

| Req ID | Feature | Surface | Pure Package / Module | Safety & Privacy Rule | Release Status | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CQ-F01 | 9 Explicit Clinical Fact States | `app` | `packages/domain` | Blank fields never default to normal | Active and Verified | Unit + Playwright |
| CQ-F02 | Medicine Long / Short / 90s Quick Templates | `app`, `site` | `packages/templates` | Labeled `Draft template — clinical review pending` | Pending Clinical Approval | Unit + UI |
| CQ-F03 | Neutral Readiness & Open Gaps Review | `app` | `packages/domain` | Non-punitive gap list; zero diagnostic grades | Active and Verified | Unit + UI |
| CQ-F04 | Deterministic Case Sheet & Source-Only ISBAR | `app`, `site` | `packages/composer` | Gate 0 Zero-AI; 1-to-1 source mapping | Active and Verified | Unit + Bundle scan |
| CQ-F05 | Viva Cue Cards & 3/7/15m Pacing + A4 Print | `app` | `apps/app/src/components/PrintDocument.tsx` | De-ID check prior to copy/export | Active and Verified | Playwright |
| CQ-F06 | De-Identification Export Confirmation Gate | `app` | `packages/ui`, `LearnView.tsx` | Blocks/warns on names, phones, emails, Aadhaar, UHID | Active and Verified | Unit + UI |
| CQ-F07 | Offline-First Dexie IndexedDB & JSON Export | `app` | `apps/app/src/lib/dexie-db.ts` | Local backup + explicit wipe on shared devices | Active and Verified | Unit + Playwright |
| CQ-F08 | Conflict-Safe Versioned Sync API (`/api/v1`) | `api`, `app` | `apps/api/src/router.ts` | HTTP 409 preserves conflict copy; zero silent overwrite | Needs External Integration | Unit + API tests |
| CQ-F09 | Cross-Platform PWA & Static-Only SW | `app` | `public/sw.js`, `manifest.webmanifest` | Never caches `/api/*` or clinical JSON | Active and Verified | Unit + Playwright |
| CQ-F10 | Isolated Admin Control Centre | `admin` | `apps/admin/src/AdminApp.tsx` | RBAC, MFA policy, zero private clinical endpoints | Needs External Integration | Unit + Playwright |
| CQ-F11 | Multi-Page Public Website & Draft Legal Suite | `site` | `apps/site/src/PublicSiteApp.tsx` | Explicit Draft notices; zero fake certifications | Pending Legal Approval | Unit + Playwright |
| CQ-F12 | Visual-First Knowledge Hub (`/docs`) | `docs` | `apps/site/src/KnowledgeHubApp.tsx` | Public-only guides; internal runbooks excluded | Active and Verified | Unit + Playwright |
| CQ-F13 | 12 HTTP Global Error & 13 Auth/Recovery States | `system`, `app` | `SystemStatesLibrary.tsx`, `AuthStatesView.tsx` | Calm plain language; zero raw stack traces | Active and Verified | Unit + Playwright |
| CQ-F14 | Unified Route Registry & Programmatic Sitemap | `config`, `site` | `packages/config/src/route-registry.ts` | Private/admin/system strictly `noindex` | Active and Verified | Unit tests |
| CQ-F15 | PG Specialties, Faculty Rubrics & Governed AI | `site`, `docs` | None (Not Built) | Strictly gated behind clinical + legal sign-offs | **Future** | N/A |

## 2. Core Functional Specification Standard (Abbreviated 24-Attribute Contract)
Every active feature above adheres to:
- **Deterministic Inputs & Outputs:** Zod schema validation (`@casequill/schemas`) before persistence or API execution.
- **Offline Behavior:** Full read/write/print fidelity offline; idempotent outbox replay on reconnect.
- **Accessibility:** WCAG 2.2 AA contrast, keyboard reachability, 44px mobile touch targets, non-color clinical indicators, zero `axe-core` critical/serious defects.
- **Failure Modes:** Graceful IndexedDB quota banners, calm HTTP 400–503/Maintenance recovery screens, explicit conflict copy creation on HTTP 409.
- **Auditability:** Zero raw PII/PHI in logs, audit events scoped strictly to platform operations, Gate 0 AI lock checked in CI/unit tests.
