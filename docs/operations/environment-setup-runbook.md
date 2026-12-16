# CaseQuill Environment Setup Runbook (Staging & Production)

## 1. Prerequisites (External Provisioning Required)
This runbook documents the exact operator steps to move from local verification to live Staging. Remote provisioning is currently **BLOCKED** pending external cloud credentials and governance approvals (`D-02`, `D-05`, `D-13`).

## 2. Step-by-Step Staging Setup
1. **Create Isolated Hosting Projects**:
   - Provision separate Vercel projects (or equivalent) for `apps/site`, `apps/app`, `apps/api`, and `apps/admin` (using `vercel.admin.staging.json`).
   - Bind subdomains: `staging.casequill.in`, `app-staging.casequill.in`, `api-staging.casequill.in`, `admin-staging.casequill.in`.
2. **Provision Dedicated Staging Supabase Project (D-05)**:
   - Select the approved Indian region (`ap-south-1` Mumbai, provisional D-05).
   - Enable Google OAuth and Email Magic Link redirect URLs strictly for `https://app-staging.casequill.in`.
   - Enforce TOTP/WebAuthn MFA for all administrator accounts.
3. **Configure Secrets Exclusively in Host Secret Manager**:
   - Backend API only: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_CORS_ORIGINS`, optional `SENTRY_DSN_BACKEND`, optional `WEB_PUSH_VAPID_PRIVATE_KEY`.
   - Frontend PWA only (public RLS-bound): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`, `VITE_STAGING_AUTH_ENABLED=true` (only after D-02 check).
4. **Apply Versioned Migrations & Verify Live RLS**:
   - Apply `supabase/migrations/0001_initial_core_schema.sql` via Supabase CLI.
   - Run cross-user RLS verification tests (`User A` vs `User B` on `cases`, `case_facts`, `case_fact_revisions`, `case_outputs`, `consent_records`, `audit_events`).
   - After D-13 approval, apply `supabase/migrations/0002_admin_operations_feedback.sql` and verify `FORCE ROW LEVEL SECURITY` and `trg_admin_audit_no_update`.
5. **Smoke-Test Health & Security**:
   - Verify `GET /healthz`, `GET /readyz`, `GET /api/v1/status`, and confirm unauthenticated `GET /api/v1/admin/overview` returns `401`.
   - Confirm `PATCH /api/v1/admin/feature-flags/ai_assistance_enabled` returns `403 GATE_0_LOCKED`.
