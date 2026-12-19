# CaseQuill Master Documentation Hub

**Single Source of Truth Boundary:**
- **Public Indexable Documentation** lives interactively inside the **Visual Knowledge Hub (`/docs`)** (`apps/site/src/KnowledgeHubApp.tsx`) and Public Website (`apps/site/src/PublicSiteApp.tsx`, including `/roadmap`, `/sitemap`, `/pricing`, and `/status`). It contains beginner-friendly 3-layer visual guides, diagrams, FAQs, install steps, and draft legal notices.
- **Internal Engineering, Architecture, Operations, QA, Security & Legal Approval Docs** live under `/docs/*` in this repository. They are **never** exposed in public `/docs` or `sitemap.xml`.

---

## 🚀 Start Here

| Purpose | Document |
| :--- | :--- |
| **Combined Vercel + Supabase Deployment** | [`operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md`](./operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md) |
| **Dependency-Gated Roadmap & Changelog** | [`roadmap/master-roadmap-and-changelog.md`](./roadmap/master-roadmap-and-changelog.md) |
| **Integration & AI Readiness Audit** | [`qa/SYSTEM_INTEGRATION_AND_AI_READINESS_REPORT.md`](./qa/SYSTEM_INTEGRATION_AND_AI_READINESS_REPORT.md) |
| **Verified Clinical Inventory Report** | [`qa/CORE_CLINICAL_DOCUMENTATION_REPORT.md`](./qa/CORE_CLINICAL_DOCUMENTATION_REPORT.md) |
| **Role-Based Handbooks** | [`guides/role-based-handbooks.md`](./guides/role-based-handbooks.md) |

---

## 🏗 Architecture & Decisions (`architecture/`, `decisions/`, `api/`)

- [`architecture/system-architecture.md`](./architecture/system-architecture.md) — Overall monorepo & runtime architecture
- [`architecture/architecture-options-and-diagrams.md`](./architecture/architecture-options-and-diagrams.md) — Options & diagrams
- [`architecture/adr-001-apps-api-contract-layer.md`](./architecture/adr-001-apps-api-contract-layer.md) — `/api/v1` contract layer ADR
- [`decisions/ADR-002-stage10-architecture-decisions.md`](./decisions/ADR-002-stage10-architecture-decisions.md) — Route registry & surface isolation ADR
- [`architecture/database.md`](./architecture/database.md) — Schema & RLS model
- [`architecture/data-lifecycle-and-freemium-architecture.md`](./architecture/data-lifecycle-and-freemium-architecture.md) — Local-first vs cloud lifecycle
- [`architecture/sync-design.md`](./architecture/sync-design.md) — Offline sync & conflict-copy handling
- [`architecture/pwa-architecture.md`](./architecture/pwa-architecture.md) — Static-only service worker & installability
- [`architecture/admin-control-plane.md`](./architecture/admin-control-plane.md) — Isolated admin surface architecture
- [`architecture/pricing-and-unit-economics-report.md`](./architecture/pricing-and-unit-economics-report.md) — Plan structure & unit economics
- [`architecture/growth-referral-affiliate-architecture.md`](./architecture/growth-referral-affiliate-architecture.md) — Referral, affiliate & ambassador design
- [`architecture/environment-management.md`](./architecture/environment-management.md) — Environment isolation rules
- [`architecture/dependency-inventory.md`](./architecture/dependency-inventory.md) — Approved dependencies
- [`architecture/responsive-experience.md`](./architecture/responsive-experience.md) — Viewport & layout architecture
- [`api/billing-and-pricing-api.md`](./api/billing-and-pricing-api.md) — Pricing, subscription & webhook API contract
- [`api/growth-referral-affiliate-api.md`](./api/growth-referral-affiliate-api.md) — Growth programme API contract

---

## ⚙️ Operations & Launch (`operations/`)

- [`operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md`](./operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md) — Combined Git → Vercel + Supabase deployment & smoke tests
- [`operations/environment-setup-runbook.md`](./operations/environment-setup-runbook.md) — Local & staging environment setup
- [`operations/data-migration-backup-cost-runbook.md`](./operations/data-migration-backup-cost-runbook.md) — Migration, backup & cost controls
- [`operations/backup-restore.md`](./operations/backup-restore.md) — Backup & restore procedure
- [`operations/account-export-deletion.md`](./operations/account-export-deletion.md) — Export & hard-delete workflows
- [`operations/provider-kill-switch.md`](./operations/provider-kill-switch.md) — Emergency provider kill switch
- [`operations/release-checklist.md`](./operations/release-checklist.md) — Release readiness checklist
- [`operations/admin-pricing-and-launch-checklist.md`](./operations/admin-pricing-and-launch-checklist.md) — Pricing launch verification
- [`operations/admin-growth-affiliate-ambassador-handbook.md`](./operations/admin-growth-affiliate-ambassador-handbook.md) — Growth operations handbook
- [`operations/pwa-installation-and-support.md`](./operations/pwa-installation-and-support.md) — Device install & troubleshooting
- [`operations/support-policy.md`](./operations/support-policy.md) — Support & de-identification policy

---

## 🛡 Security, Legal & AI Governance (`security/`, `legal/`, `ai/`)

- [`security/admin-security-model.md`](./security/admin-security-model.md) — Admin RBAC & MFA model
- [`security/threat-model.md`](./security/threat-model.md) — Threat model & trust boundaries
- [`security/secrets-management-policy.md`](./security/secrets-management-policy.md) — Server-only secret handling
- [`security/incident-response.md`](./security/incident-response.md) — Incident response playbook
- [`security/security-disclosure.md`](./security/security-disclosure.md) — Coordinated disclosure policy
- [`security/subprocessors.md`](./security/subprocessors.md) — Subprocessor register
- [`legal/legal-approval-checklist-and-inventory.md`](./legal/legal-approval-checklist-and-inventory.md) — Pending Indian legal counsel sign-offs
- [`legal/legal-review-register.md`](./legal/legal-review-register.md) — Policy review register
- [`legal/growth-programme-terms-draft.md`](./legal/growth-programme-terms-draft.md) — Draft referral/affiliate/ambassador terms
- [`ai/ai-governance.md`](./ai/ai-governance.md) — Gate 0 Zero-AI policy & future governance gates
- [`ai/synthetic-evaluation-plan.md`](./ai/synthetic-evaluation-plan.md) — Synthetic-only evaluation protocol

---

## 🩺 Clinical, Product, Design & UX (`clinical/`, `product/`, `design/`, `ux/`)

- [`product/PRD.md`](./product/PRD.md) — Product requirements document
- [`product/feature-catalogue-and-specs.md`](./product/feature-catalogue-and-specs.md) — Feature catalogue & spec matrix
- [`product/completeness-audit-stage10.md`](./product/completeness-audit-stage10.md) — Stage 10 completeness audit
- [`clinical/medicine-template-authoring.md`](./clinical/medicine-template-authoring.md) — Template authoring specification
- [`clinical/template-review-checklist.md`](./clinical/template-review-checklist.md) — Clinical faculty review checklist
- [`design/visual-language.md`](./design/visual-language.md) & [`design/semantic-colour-system.md`](./design/semantic-colour-system.md) — Teal design system & semantic tokens
- [`design/component-guidelines.md`](./design/component-guidelines.md), [`design/iconography-guidelines.md`](./design/iconography-guidelines.md), [`design/plain-language-guidelines.md`](./design/plain-language-guidelines.md)
- [`design/interaction-design-system.md`](./design/interaction-design-system.md), [`design/micro-interactions.md`](./design/micro-interactions.md), [`design/animation-guidelines.md`](./design/animation-guidelines.md), [`design/haptic-feedback-matrix.md`](./design/haptic-feedback-matrix.md), [`design/notification-design-system.md`](./design/notification-design-system.md), [`design/ux-principles.md`](./design/ux-principles.md)
- [`ux/universal-gestures-and-shortcuts.md`](./ux/universal-gestures-and-shortcuts.md) — Keyboard shortcuts & gesture guide

---

## 📈 Analytics, SEO & Growth (`analytics/`, `seo-marketing/`)

- [`analytics/event-taxonomy-and-privacy-policy.md`](./analytics/event-taxonomy-and-privacy-policy.md) — Consent-gated analytics taxonomy
- [`analytics/google-integrations-setup-runbook.md`](./analytics/google-integrations-setup-runbook.md) — GA4, GTM & Search Console runbook
- [`analytics/browser-device-compatibility-matrix.md`](./analytics/browser-device-compatibility-matrix.md) — Compatibility matrix
- [`seo-marketing/01-glossary-and-master-strategy.md`](./seo-marketing/01-glossary-and-master-strategy.md) through [`seo-marketing/05-performance-marketing-and-12-month-roadmap.md`](./seo-marketing/05-performance-marketing-and-12-month-roadmap.md)

---

## 🧪 QA & Verification Reports (`qa/`, `qa/staging/`)

- [`qa/SYSTEM_INTEGRATION_AND_AI_READINESS_REPORT.md`](./qa/SYSTEM_INTEGRATION_AND_AI_READINESS_REPORT.md)
- [`qa/CORE_CLINICAL_DOCUMENTATION_REPORT.md`](./qa/CORE_CLINICAL_DOCUMENTATION_REPORT.md)
- [`qa/STAGE_18_STORAGE_PERSISTENCE_READINESS_REPORT.md`](./qa/STAGE_18_STORAGE_PERSISTENCE_READINESS_REPORT.md)
- [`qa/STAGE_19_MONETISATION_QA_SECURITY_REPORT.md`](./qa/STAGE_19_MONETISATION_QA_SECURITY_REPORT.md)
- [`qa/STAGE_20_GROWTH_QA_SECURITY_FRAUD_REPORT.md`](./qa/STAGE_20_GROWTH_QA_SECURITY_FRAUD_REPORT.md)
- [`qa/STAGE_21_PERFORMANCE_UX_REPORT.md`](./qa/STAGE_21_PERFORMANCE_UX_REPORT.md)
- [`qa/stage10-completeness-verification-report.md`](./qa/stage10-completeness-verification-report.md)
- [`qa/security-test-report.md`](./qa/security-test-report.md), [`qa/privacy-test-report.md`](./qa/privacy-test-report.md), [`qa/clinical-safety-tests.md`](./qa/clinical-safety-tests.md), [`qa/accessibility-test-report.md`](./qa/accessibility-test-report.md), [`qa/performance-test-report.md`](./qa/performance-test-report.md), [`qa/reliability-test-report.md`](./qa/reliability-test-report.md)
- [`qa/staging/`](./qa/staging/) — Live staging checklists, Supabase staging setup, RLS `pgTAP`, backup/restore, load & concurrency test templates

---

## Hard Invariants Enforced Across All Docs
1. **Gate 0 (Zero AI):** AI remains completely disabled by default behind `CASEQUILL_AI_ENABLED="false"` and `VITE_AI_ENABLED="false"`. Zero `@google/genai` or `GoogleGenAI` imports exist in `src/`, `apps/`, or `packages/`.
2. **No Fabricated Claims:** Draft legal policies carry `Draft v1.0 — Pending Qualified Indian Legal Review`; Draft v1 templates carry `Draft template — clinical review pending`; future milestones carry honest gate labels.
3. **Strict Public/Private Isolation:** `/app`, `/admin`, `/api/*`, `/auth/*`, and `/system/*` remain `noindex` and excluded from `sitemap.xml`.
