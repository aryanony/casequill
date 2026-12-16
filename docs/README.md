# CaseQuill Master Documentation Hub (Internal + Public Index)

**Single Source of Truth Boundary:**
- **Public Indexable Documentation** lives interactively inside the **Visual Knowledge Hub (`/docs`)** (`apps/site/src/KnowledgeHubApp.tsx`) and Public Website (`apps/site/src/PublicSiteApp.tsx`). It contains beginner-friendly 3-layer visual guides, diagrams, FAQs, install steps, and draft legal notices.
- **Internal Operational, Architectural, Security & Legal Approval Documentation** lives under `/docs/*` in this repository. It is **never** exposed in public `/docs` or `sitemap.xml`.

## Internal Documentation Directory

| Area | Document | Audience | Classification |
| :--- | :--- | :--- | :--- |
| Product Completeness | [`docs/product/completeness-audit-stage10.md`](./product/completeness-audit-stage10.md) | Product, QA, Founders | Internal |
| Feature & Spec Matrix | [`docs/product/feature-catalogue-and-specs.md`](./product/feature-catalogue-and-specs.md) | Engineering, QA, Clinical Reviewers | Internal |
| Architecture & Diagrams | [`docs/architecture/architecture-options-and-diagrams.md`](./architecture/architecture-options-and-diagrams.md) | Architects, Developers, Security | Internal |
| Architecture Decisions | [`docs/decisions/ADR-002-stage10-architecture-decisions.md`](./decisions/ADR-002-stage10-architecture-decisions.md) | Engineering, Founders | Internal |
| Role-Based Handbooks | [`docs/guides/role-based-handbooks.md`](./guides/role-based-handbooks.md) | Owner, Admins, Clinicians, Devs, QA, Legal | Internal |
| Roadmap & Changelog | [`docs/roadmap/master-roadmap-and-changelog.md`](./roadmap/master-roadmap-and-changelog.md) | Product, Founders, Release Leads | Internal |
| Legal & Data Governance | [`docs/legal/legal-approval-checklist-and-inventory.md`](./legal/legal-approval-checklist-and-inventory.md) | Legal Counsel, Privacy Lead, Founders | Internal |
| Stage 10 QA Report | [`docs/qa/stage10-completeness-verification-report.md`](./qa/stage10-completeness-verification-report.md) | QA, Engineering, Release Leads | Internal |

## Hard Invariants Enforced Across All Docs
1. **Gate 0 (Zero AI):** AI remains completely disabled. Zero generative model code or inference endpoints exist in client bundles.
2. **No Fabricated Claims:** Draft legal policies carry `Draft — Pending Qualified Indian Legal Review`; Draft v1 templates carry `Draft template — clinical review pending`; PGs/Doctors/Faculty are marked `FUTURE`.
3. **Strict Public/Private Isolation:** `app.casequill.in`, `admin.casequill.in`, `/api/*`, `/auth/*`, and `/system/*` remain `noindex` and excluded from `sitemap.xml`.
