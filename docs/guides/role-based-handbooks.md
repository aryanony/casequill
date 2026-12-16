# CaseQuill Internal Role-Based Operational Handbooks

> **CONFIDENTIAL / INTERNAL ONLY:** Never publish these operational procedures into public `/docs` or `sitemap.xml`.

| Role | Core Scope | Permitted Surfaces | Strictly Prohibited |
| :--- | :--- | :--- | :--- |
| **Owner / Founder** | Final sign-off on `D-01`–`D-14`, domain/legal approvals, staging release gates | Public Site, Admin (`owner`), Repo | Viewing private user clinical notes; bypassing Gate 0 without legal sign-off |
| **Platform Admin** | Environment readiness, feature flags (non-AI), integration metadata, incident health | Admin (`platform_admin`) | Reading raw secrets, querying private user cases, editing clinical wording |
| **Operations Admin** | System status notices, announcements, feedback triage (de-identified only) | Admin (`ops_admin`) | Exporting PII/PHI, changing RBAC roles, disabling security headers |
| **Security Admin** | Audit log verification, MFA enforcement, CSP/RLS reviews, vulnerability triage | Admin (`security_admin`) | Impersonating users, running ad-hoc production SQL, reading private notes |
| **Clinical Author / Reviewer** | Authoring & independent clinical sign-off on Draft v1 Medicine templates (`D-03`) | Admin (`clinical_reviewer`), Template Registry | Self-approving own clinical draft; modifying infrastructure flags |
| **Support Admin** | Non-clinical troubleshooting, PWA/iOS guidance, de-identified bug intake | Admin (`support_admin`), Public `/docs` | Asking users to send patient charts/screenshots; browsing private drafts |
| **Developer** | Feature engineering, Zod/RLS/composer invariants, automated tests | Local / Staging Repo | Bundling `@google/genai`, caching `/api/*` in `sw.js`, hardcoding credentials |
| **QA Engineer** | Vitest suite, multi-viewport Playwright + `axe-core`, physical iOS/Android UAT | Local / Staging Test Harness | Signing off public launch while staging RLS or legal gates remain `BLOCKED` |
| **Legal / Privacy Reviewer** | Reviewing Draft Privacy, Terms, D-02 eligibility, DPDP retention & subprocessors | `docs/legal/*`, Public Draft Policies | Publishing unreviewed placeholder entity/grievance text to production |

## Mandatory Escalation & Incident Rules
1. **Suspected PHI Leak in Feedback or Support:** Immediately quarantine/delete the record, log a non-PII incident entry in `audit_logs`, and notify Security Admin.
2. **Gate 0 Integrity Check:** Before any release tag, verify bundle scan shows zero `@google/genai` or generative inference endpoints and `ai.wording_polish.enabled === false`.
3. **Production Admin Mutation:** Requires MFA verification + typed confirmation phrase + append-only audit entry.
