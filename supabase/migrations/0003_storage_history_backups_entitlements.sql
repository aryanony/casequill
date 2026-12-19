-- CaseQuill Migration 0003 (PROPOSED ADDITIVE MIGRATION — STAGING-GATED)
-- Scope: Freemium Plan Entitlements, Cloud Storage Quotas, Device Registry,
--        Milestone Version Snapshots, Logical Cloud Backups, Payment Webhooks,
--        and Admin Cloud Sync Pause Controls.
-- Invariants preserved:
--   * Never alters 0001_initial_core_schema.sql or 0002_admin_operations_feedback.sql
--   * Every user table enforces ENABLE + FORCE ROW LEVEL SECURITY scoped to auth.uid() = owner_id
--   * Admin operational tables contain ZERO private clinical case text

-- 1. Account Plan Entitlements (server-authoritative source of truth)
CREATE TABLE IF NOT EXISTS public.account_entitlements (
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_tier text NOT NULL DEFAULT 'free'
    CHECK (plan_tier IN ('free', 'plus', 'pro', 'institution_future')),
  subscription_status text NOT NULL DEFAULT 'active'
    CHECK (subscription_status IN ('active', 'grace', 'past_due', 'cancelled', 'downgraded_read_only')),
  cloud_quota_bytes bigint NOT NULL DEFAULT 0 CHECK (cloud_quota_bytes >= 0),
  max_active_devices integer NOT NULL DEFAULT 1 CHECK (max_active_devices >= 0),
  backup_retention_days integer NOT NULL DEFAULT 0 CHECK (backup_retention_days >= 0),
  deleted_recovery_days integer NOT NULL DEFAULT 30 CHECK (deleted_recovery_days >= 7),
  downgrade_grace_ends_at timestamptz NULL,
  billing_provider_customer_ref text NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.account_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_entitlements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS account_entitlements_select_own ON public.account_entitlements;
CREATE POLICY account_entitlements_select_own ON public.account_entitlements
  FOR SELECT USING (auth.uid() = owner_id);

-- Mutations to account_entitlements are performed exclusively by trusted backend service_role
-- via verified payment webhooks or admin lifecycle jobs.

-- 2. Cloud Storage Usage Snapshots (per-owner aggregated footprint)
CREATE TABLE IF NOT EXISTS public.storage_usage_snapshots (
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  cases_bytes bigint NOT NULL DEFAULT 0 CHECK (cases_bytes >= 0),
  snapshots_bytes bigint NOT NULL DEFAULT 0 CHECK (snapshots_bytes >= 0),
  backups_bytes bigint NOT NULL DEFAULT 0 CHECK (backups_bytes >= 0),
  total_bytes bigint GENERATED ALWAYS AS (cases_bytes + snapshots_bytes + backups_bytes) STORED,
  case_count integer NOT NULL DEFAULT 0 CHECK (case_count >= 0),
  snapshot_count integer NOT NULL DEFAULT 0 CHECK (snapshot_count >= 0),
  backup_count integer NOT NULL DEFAULT 0 CHECK (backup_count >= 0),
  computed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.storage_usage_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_usage_snapshots FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS storage_usage_snapshots_select_own ON public.storage_usage_snapshots;
CREATE POLICY storage_usage_snapshots_select_own ON public.storage_usage_snapshots
  FOR SELECT USING (auth.uid() = owner_id);

-- 3. Registered Active Devices (enforces device count caps per tier)
CREATE TABLE IF NOT EXISTS public.registered_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  device_name text NOT NULL,
  platform text NOT NULL,
  browser text NOT NULL,
  last_active_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_registered_devices_owner_active
  ON public.registered_devices (owner_id, last_active_at DESC)
  WHERE revoked_at IS NULL;

ALTER TABLE public.registered_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registered_devices FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS registered_devices_own_all ON public.registered_devices;
CREATE POLICY registered_devices_own_all ON public.registered_devices
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 4. Cloud Case Milestone Snapshots (paid tiers only, owner-isolated)
CREATE TABLE IF NOT EXISTS public.case_version_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  local_revision integer NOT NULL CHECK (local_revision > 0),
  content_hash text NOT NULL,
  origin text NOT NULL CHECK (origin IN ('autosave', 'milestone', 'manual_checkpoint', 'pre_restore', 'conflict_backup', 'import')),
  summary_label text NOT NULL,
  is_protected boolean NOT NULL DEFAULT false,
  facts_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  size_bytes integer NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_case_snapshots_owner_case_created
  ON public.case_version_snapshots (owner_id, case_id, created_at DESC);

ALTER TABLE public.case_version_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_version_snapshots FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS case_version_snapshots_own_all ON public.case_version_snapshots;
CREATE POLICY case_version_snapshots_own_all ON public.case_version_snapshots
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 5. Logical Checksummed Cloud Backups (Plus/Pro accounts)
CREATE TABLE IF NOT EXISTS public.cloud_backups (
  backup_id text PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  integrity_sha256 text NOT NULL,
  case_count integer NOT NULL CHECK (case_count >= 0),
  snapshot_count integer NOT NULL CHECK (snapshot_count >= 0),
  size_bytes integer NOT NULL CHECK (size_bytes >= 0),
  payload_jsonb jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cloud_backups_owner_created
  ON public.cloud_backups (owner_id, created_at DESC);

ALTER TABLE public.cloud_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_backups FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cloud_backups_own_all ON public.cloud_backups;
CREATE POLICY cloud_backups_own_all ON public.cloud_backups
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 6. Idempotent Payment Webhook Events (Backend service_role only; deny direct client access)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  event_id text PRIMARY KEY,
  provider text NOT NULL,
  event_type text NOT NULL,
  owner_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_webhook_events_deny_all ON public.payment_webhook_events;
CREATE POLICY payment_webhook_events_deny_all ON public.payment_webhook_events
  FOR ALL USING (false);

-- 7. Operational Cloud Sync Pause Controls (Backend & MFA Admin only; zero PHI)
CREATE TABLE IF NOT EXISTS public.cloud_sync_controls (
  id integer PRIMARY KEY CHECK (id = 1),
  pause_cloud_sync boolean NOT NULL DEFAULT false,
  pause_cloud_uploads boolean NOT NULL DEFAULT false,
  pause_reason text NULL,
  updated_by_hash text NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.cloud_sync_controls (id, pause_cloud_sync, pause_cloud_uploads)
VALUES (1, false, false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.cloud_sync_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_sync_controls FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cloud_sync_controls_deny_clients ON public.cloud_sync_controls;
CREATE POLICY cloud_sync_controls_deny_clients ON public.cloud_sync_controls
  FOR ALL USING (false);
