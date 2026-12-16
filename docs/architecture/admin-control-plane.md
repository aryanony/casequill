# CaseQuill Privileged Admin Control Plane Architecture (Stage 9C)

## 1. Strict Surface Separation
The CaseQuill Admin Control Centre is architected as a separate operational application (`apps/admin/`), deployed on its own provisional subdomain (`admin.casequill.in` / `admin-staging.casequill.in`, configured via `vercel.admin.staging.json`) with `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store, private`. In local development/preview, it is accessible via `/?surface=admin` or `#/admin` without embedding administrative controls into clinical case capture views.

## 2. All 11 Control Plane Modules + Guided Setup Wizard
Implemented across `apps/admin/src/AdminApp.tsx`, `apps/admin/src/admin-store.ts`, and `apps/api/src/admin-router.ts` (`/api/v1/admin/*`):

1. **Command Centre (`GET /api/v1/admin/overview`)**: Honest environment readiness (`NOT READY` for public launch), Gate 0 AI lock indicator, pending review queues, audit count.
2. **Guided Setup Wizard**: 6-step zero-secret-paste-in onboarding checklist linking directly to external provider consoles and runbooks.
3. **Environment Management (`GET/PATCH /api/v1/admin/environments/:env/config`)**: Prominent color + text banner separating `DEVELOPMENT`, `STAGING`, and `PRODUCTION — RESTRICTED`.
4. **Credential Registry (`GET /api/v1/admin/integrations`, `POST /api/v1/admin/integrations/:id/test`)**: Metadata-only status (`configured` / `missing` / `unknown`), owner, rotation cadence, and console links — zero raw secret storage or display.
5. **Deployments & Releases (`GET /api/v1/admin/deployments`)**: Version matrix across `apps/site`, `apps/app`, `apps/api`, `apps/admin` and rollback rules.
6. **Database Operations (`GET /api/v1/admin/database`)**: Read-only migration ledger (`0001` untouched, `0002` proposed/not applied) and RLS verification status. Strictly **no arbitrary SQL editor**.
7. **Feature Flags (`GET/PATCH /api/v1/admin/feature-flags/:key`)**: Environment-scoped flags with an un-overridable Gate 0 hard lock on `ai_assistance_enabled` (`403 GATE_0_LOCKED`).
8. **Security & RBAC (`GET /api/v1/admin/security`, `POST /api/v1/admin/security/roles/assign`)**: Least-privilege 6-role matrix, mandatory MFA, self-escalation block, and failed auth telemetry.
9. **Feedback Intelligence (`GET/PATCH /api/v1/admin/feedback/:id`)**: 11-state triage workflow (`new` → `released`/`closed`), duplicate linking, and strict private-vs-consent-gated testimonial separation.
10. **Clinical Content Governance (`GET /api/v1/admin/templates`, `POST /api/v1/admin/templates/:id/review`)**: Enforces separation of duties — only a verified `clinical_reviewer` with MFA can record template approval.
11. **Users & Privacy Operations (`GET /api/v1/admin/users`, `GET /api/v1/admin/privacy-requests`)**: Anonymized metadata & DPDP export/deletion queues only — **zero private clinical case browser, zero user impersonation**.
12. **Monitoring, Incidents & Append-Only Audit Log (`GET/POST /api/v1/admin/incidents`, `GET /api/v1/admin/audit`)**: Immutable scrubbed ledger logging every allowed and denied administrative operation.
