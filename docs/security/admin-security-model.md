# CaseQuill Admin Security Model & Threat Controls (Stage 9C)

## 1. Core Security Principles
1. **Fail-Closed Verification**: `/api/v1/admin/*` denies every request (`401` / `403`) unless a trusted server-side verifier resolves a valid `AdminPrincipal` from server-managed `admin_role_bindings`. Client headers (such as spoofed role headers) and user-editable profile fields are never trusted.
2. **Least-Privilege RBAC (6 Roles)**:
   - `owner`: Platform governance, environment config, feature flags (except Gate 0 AI), role assignment. Cannot approve clinical templates or read private clinical cases.
   - `platform_admin`: Environment config, deployments, non-locked flags, feedback triage.
   - `operations_admin`: Maintenance toggles, incidents, feedback triage, non-secret integration checks.
   - `security_admin`: RBAC role assignment (non-self), security telemetry, audit review.
   - `clinical_reviewer`: Exclusive authority (with MFA) to approve or request changes on clinical templates (`403 CLINICAL_REVIEWER_REQUIRED` for all other roles).
   - `support_readonly`: Read-only operational views; all write endpoints return `403 ADMIN_ROLE_FORBIDDEN`.
3. **Mandatory MFA on Mutations**: All mutating admin endpoints verify `principal.mfaVerified === true` (`403 ADMIN_MFA_REQUIRED` otherwise).
4. **Gate 0 AI Hard Lock**: Attempting to enable `ai_assistance_enabled` returns `403 GATE_0_LOCKED` regardless of role or MFA, and is additionally constrained by a PostgreSQL `CHECK` constraint (`chk_gate_0_ai_locked_off`) in migration proposal `0002`.
5. **Privacy Hard Walls**:
   - Zero endpoints or UI screens expose private user clinical cases or notes.
   - Zero user impersonation capability.
   - Zero arbitrary SQL execution endpoint or SQL editor.
   - Private feedback cannot be converted into a public testimonial unless `explicitTestimonialConsent === true` (`400 TESTIMONIAL_CONSENT_REQUIRED`).
6. **Immutable Audit Logging**: Every allowed and denied sensitive administrative action writes an append-only scrubbed record (`admin_audit_events` guarded by trigger `prevent_admin_audit_mutation`) without raw secrets or clinical text.
7. **HTTP Hardening**: All `/api/v1/admin/*` responses and `vercel.admin.staging.json` enforce `Cache-Control: no-store, private`, `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and strict CSP.
