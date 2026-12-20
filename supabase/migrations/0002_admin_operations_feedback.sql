-- ============================================================================
-- CaseQuill Additive Migration Proposal 0002: Admin Operations & Feedback
-- ============================================================================
-- STATUS: PROPOSED ONLY — NOT APPLIED TO ANY REMOTE DATABASE (See DECISIONS.md D-13)
-- RULE:   0001_initial_core_schema.sql MUST remain 100% untouched.
-- PRIVACY & SECURITY BOUNDARIES:
--   1. NO table in this migration stores raw API secrets, passwords, or private keys.
--   2. NO admin policy grants SELECT access to private user clinical case bodies.
--   3. admin_audit_events is strictly append-only (enforced by database trigger).
--   4. Every table enables AND forces Row Level Security (FORCE ROW LEVEL SECURITY).
-- ============================================================================

BEGIN;

-- 1. Trusted Admin Role Bindings (NEVER derived from user-editable profiles table)
CREATE TABLE IF NOT EXISTS public.admin_role_bindings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL UNIQUE,
  admin_role        TEXT NOT NULL CHECK (
    admin_role IN (
      'owner',
      'platform_admin',
      'operations_admin',
      'security_admin',
      'clinical_reviewer',
      'support_readonly'
    )
  ),
  mfa_required      BOOLEAN NOT NULL DEFAULT TRUE,
  granted_by        UUID,
  granted_reason    TEXT NOT NULL CHECK (char_length(granted_reason) >= 8),
  revoked_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Non-Secret Environment Configuration (Zero raw credentials or secrets)
CREATE TABLE IF NOT EXISTS public.admin_environment_configs (
  environment           TEXT PRIMARY KEY CHECK (environment IN ('development', 'staging', 'production')),
  site_url              TEXT NOT NULL,
  app_url               TEXT NOT NULL,
  api_url               TEXT NOT NULL,
  admin_url             TEXT NOT NULL,
  supabase_region       TEXT NOT NULL,
  allowed_cors_origins  JSONB NOT NULL DEFAULT '[]'::jsonb,
  maintenance_mode      BOOLEAN NOT NULL DEFAULT FALSE,
  max_sync_batch_size   INTEGER NOT NULL DEFAULT 50 CHECK (max_sync_batch_size BETWEEN 10 AND 100),
  rate_limit_per_min    INTEGER NOT NULL DEFAULT 60 CHECK (rate_limit_per_min BETWEEN 20 AND 600),
  updated_by            UUID,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Integration & Credential Metadata Registry (METADATA ONLY — zero secret values)
CREATE TABLE IF NOT EXISTS public.admin_integration_registry (
  id                     TEXT PRIMARY KEY,
  name                   TEXT NOT NULL,
  category               TEXT NOT NULL CHECK (category IN ('database', 'auth', 'hosting', 'monitoring', 'notifications', 'email')),
  environment            TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production')),
  env_var_name           TEXT NOT NULL,
  required               BOOLEAN NOT NULL DEFAULT TRUE,
  status                 TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('configured', 'missing', 'unknown')),
  provider_console_url   TEXT NOT NULL,
  owner_team             TEXT NOT NULL,
  rotation_interval_days INTEGER NOT NULL DEFAULT 180,
  last_verified_at       TIMESTAMPTZ,
  notes                  TEXT NOT NULL DEFAULT '',
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Environment-Scoped Feature Flags (Gate 0 AI lock enforced via CHECK constraint)
CREATE TABLE IF NOT EXISTS public.admin_feature_flags (
  flag_key               TEXT NOT NULL,
  environment            TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production')),
  enabled                BOOLEAN NOT NULL DEFAULT FALSE,
  locked_by_gate_0       BOOLEAN NOT NULL DEFAULT FALSE,
  description            TEXT NOT NULL DEFAULT '',
  updated_by             UUID,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (flag_key, environment),
  CONSTRAINT chk_gate_0_ai_locked_off CHECK (
    NOT (locked_by_gate_0 = TRUE AND enabled = TRUE)
  )
);

-- 5. User Feedback Intelligence & Triage (Separate from private clinical cases)
CREATE TABLE IF NOT EXISTS public.feedback_submissions (
  id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by_hash            TEXT NOT NULL,
  environment                  TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production')),
  category                     TEXT NOT NULL CHECK (
    category IN ('bug', 'feature_request', 'clinical_template', 'usability', 'praise_testimonial')
  ),
  severity                     TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status                       TEXT NOT NULL DEFAULT 'new' CHECK (
    status IN (
      'new', 'under_review', 'needs_info', 'accepted', 'planned',
      'in_progress', 'resolved', 'released', 'rejected', 'duplicate', 'closed'
    )
  ),
  title                        TEXT NOT NULL CHECK (char_length(title) <= 200),
  summary                      TEXT NOT NULL CHECK (char_length(summary) <= 2000),
  device_summary               TEXT NOT NULL DEFAULT '',
  explicit_testimonial_consent BOOLEAN NOT NULL DEFAULT FALSE,
  public_testimonial_approved  BOOLEAN NOT NULL DEFAULT FALSE,
  duplicate_of_id              UUID REFERENCES public.feedback_submissions(id),
  assignee_role                TEXT,
  internal_notes               JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_testimonial_requires_consent CHECK (
    NOT (public_testimonial_approved = TRUE AND explicit_testimonial_consent = FALSE)
  )
);

-- 6. Clinical Template Review Sign-Off Records (Separation of Duties: clinical_reviewer only)
CREATE TABLE IF NOT EXISTS public.clinical_template_reviews (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id       TEXT NOT NULL,
  template_version  TEXT NOT NULL,
  decision          TEXT NOT NULL CHECK (decision IN ('clinician_approved', 'changes_requested')),
  reviewer_user_id  UUID NOT NULL,
  clinical_notes    TEXT NOT NULL CHECK (char_length(clinical_notes) >= 10),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Operational Incidents & Maintenance Banners
CREATE TABLE IF NOT EXISTS public.operational_incidents (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  environment        TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production')),
  severity           TEXT NOT NULL CHECK (severity IN ('sev3_minor', 'sev2_major', 'sev1_critical')),
  status             TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'mitigated', 'resolved')),
  title              TEXT NOT NULL CHECK (char_length(title) <= 160),
  public_banner_text TEXT NOT NULL CHECK (char_length(public_banner_text) <= 280),
  created_by         UUID NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Append-Only Admin Audit Log (NEVER stores secrets or clinical case text)
CREATE TABLE IF NOT EXISTS public.admin_audit_events (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id_hash TEXT NOT NULL,
  actor_role         TEXT NOT NULL,
  mfa_verified       BOOLEAN NOT NULL,
  action             TEXT NOT NULL,
  resource_type      TEXT NOT NULL,
  resource_id        TEXT NOT NULL,
  environment        TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production', 'global')),
  reason             TEXT NOT NULL,
  outcome            TEXT NOT NULL CHECK (outcome IN ('allowed', 'denied')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce strict immutability (append-only) on admin_audit_events
CREATE OR REPLACE FUNCTION public.prevent_admin_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_events is strictly append-only; UPDATE and DELETE are prohibited';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_no_update ON public.admin_audit_events;
CREATE TRIGGER trg_admin_audit_no_update
  BEFORE UPDATE OR DELETE ON public.admin_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_admin_audit_mutation();

-- Enable AND Force RLS on all new operational tables (default deny for anon/authenticated)
ALTER TABLE public.admin_role_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_role_bindings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.admin_environment_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_environment_configs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.admin_integration_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_integration_registry FORCE ROW LEVEL SECURITY;

ALTER TABLE public.admin_feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_feature_flags FORCE ROW LEVEL SECURITY;

ALTER TABLE public.feedback_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_submissions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.clinical_template_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_template_reviews FORCE ROW LEVEL SECURITY;

ALTER TABLE public.operational_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_incidents FORCE ROW LEVEL SECURITY;

ALTER TABLE public.admin_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_events FORCE ROW LEVEL SECURITY;

-- Zero client-side policies granted on admin operational tables:
-- All privileged admin access MUST pass exclusively through the trusted server-side
-- /api/v1/admin/* control plane after JWT + admin_role_bindings + MFA verification.

COMMIT;
