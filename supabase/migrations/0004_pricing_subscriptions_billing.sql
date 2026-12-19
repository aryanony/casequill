-- CaseQuill Migration 0004 (PROPOSED ADDITIVE MIGRATION — STAGING-GATED)
-- Scope: Dynamic Pricing Catalogue, Multi-Tier Subscriptions, Razorpay-Ready
--        INR Payments, Invoices, Coupons, Usage Counters, Entitlement Overrides,
--        and Immutable Billing Audit Logs.
-- Invariants preserved:
--   * Never alters 0001_initial_core_schema.sql, 0002_admin_operations_feedback.sql,
--     or 0003_storage_history_backups_entitlements.sql
--   * Every table enforces ENABLE + FORCE ROW LEVEL SECURITY
--   * Zero PHI: all admin & billing records contain only masked user hashes & plan metadata

-- 1. Plans Catalogue (Dynamic Admin-Editable Source of Truth)
CREATE TABLE IF NOT EXISTS public.plans (
  id text PRIMARY KEY CHECK (id IN ('free', 'starter', 'plus', 'pro', 'institution_future')),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  short_label text NOT NULL,
  badge_text text NULL,
  recommended boolean NOT NULL DEFAULT false,
  is_enabled_in_mvp boolean NOT NULL DEFAULT true,
  visibility text NOT NULL DEFAULT 'published' CHECK (visibility IN ('draft', 'preview', 'published', 'archived')),
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  tagline text NOT NULL,
  target_audience text NOT NULL,
  cta_label text NOT NULL DEFAULT 'Continue',
  highlights_jsonb jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by_hash text NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS plans_public_read_published ON public.plans;
CREATE POLICY plans_public_read_published ON public.plans
  FOR SELECT USING (visibility = 'published');

-- 2. Plan Prices (Independent Monthly/Yearly INR + Promo & Tax Mode)
CREATE TABLE IF NOT EXISTS public.plan_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id text NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  billing_interval text NOT NULL CHECK (billing_interval IN ('monthly', 'yearly')),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  amount_inr integer NOT NULL CHECK (amount_inr >= 0),
  promo_discount_pct integer NOT NULL DEFAULT 0 CHECK (promo_discount_pct BETWEEN 0 AND 90),
  promo_expires_at timestamptz NULL,
  tax_display_mode text NOT NULL DEFAULT 'exclusive_gst'
    CHECK (tax_display_mode IN ('exclusive_gst', 'inclusive_gst', 'tax_exempt')),
  gst_rate_pct integer NOT NULL DEFAULT 18 CHECK (gst_rate_pct BETWEEN 0 AND 28),
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, billing_interval)
);

ALTER TABLE public.plan_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_prices FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS plan_prices_public_read_active ON public.plan_prices;
CREATE POLICY plan_prices_public_read_active ON public.plan_prices
  FOR SELECT USING (active = true);

-- 3. Central Feature Catalogue (Keyed by Stable Capability IDs)
CREATE TABLE IF NOT EXISTS public.feature_catalogue (
  key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('workspace', 'storage_sync', 'backup_recovery', 'exports', 'support')),
  unit_label text NOT NULL DEFAULT 'included',
  enabled boolean NOT NULL DEFAULT true,
  availability text NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'planned')),
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.feature_catalogue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_catalogue FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS feature_catalogue_public_read ON public.feature_catalogue;
CREATE POLICY feature_catalogue_public_read ON public.feature_catalogue
  FOR SELECT USING (true);

-- 4. Plan Entitlements Matrix (Feature Toggles & Numerical Quotas per Plan)
CREATE TABLE IF NOT EXISTS public.plan_entitlements (
  plan_id text PRIMARY KEY REFERENCES public.plans(id) ON DELETE CASCADE,
  max_active_cases integer NOT NULL CHECK (max_active_cases >= 1),
  cloud_storage_quota_bytes bigint NOT NULL DEFAULT 0 CHECK (cloud_storage_quota_bytes >= 0),
  max_active_devices integer NOT NULL DEFAULT 1 CHECK (max_active_devices >= 1),
  local_snapshot_limit_per_case integer NOT NULL DEFAULT 10 CHECK (local_snapshot_limit_per_case >= 1),
  cloud_snapshot_limit_per_case integer NOT NULL DEFAULT 0 CHECK (cloud_snapshot_limit_per_case >= 0),
  backup_retention_days integer NOT NULL DEFAULT 0 CHECK (backup_retention_days >= 0),
  deleted_recovery_days integer NOT NULL DEFAULT 30 CHECK (deleted_recovery_days >= 7),
  cloud_sync_enabled boolean NOT NULL DEFAULT false,
  cloud_backup_enabled boolean NOT NULL DEFAULT false,
  bulk_export_enabled boolean NOT NULL DEFAULT false,
  advanced_exports_enabled boolean NOT NULL DEFAULT false,
  priority_support_enabled boolean NOT NULL DEFAULT false,
  feature_matrix_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_entitlements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS plan_entitlements_public_read ON public.plan_entitlements;
CREATE POLICY plan_entitlements_public_read ON public.plan_entitlements
  FOR SELECT USING (true);

-- 5. Pricing Publications (Versioned Draft -> Preview -> Publish Snapshots)
CREATE TABLE IF NOT EXISTS public.pricing_publications (
  id text PRIMARY KEY,
  version integer NOT NULL CHECK (version >= 1),
  status text NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
  bundle_jsonb jsonb NOT NULL,
  published_by_hash text NULL,
  published_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pricing_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_publications FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pricing_publications_public_read_published ON public.pricing_publications;
CREATE POLICY pricing_publications_public_read_published ON public.pricing_publications
  FOR SELECT USING (status = 'published');

-- 6. User Subscriptions (Server-Authoritative Plan Lifecycle)
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL REFERENCES public.plans(id),
  billing_interval text NOT NULL DEFAULT 'monthly' CHECK (billing_interval IN ('monthly', 'yearly')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'grace', 'past_due', 'cancelled', 'expired', 'downgraded_read_only')),
  cloud_consent_granted boolean NOT NULL DEFAULT false,
  cloud_consent_granted_at timestamptz NULL,
  provider text NOT NULL DEFAULT 'sandbox_mock',
  provider_subscription_ref text NULL,
  current_period_start timestamptz NULL,
  current_period_end timestamptz NULL,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  downgrade_grace_ends_at timestamptz NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan_status
  ON public.user_subscriptions (plan_id, status);

ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_subscriptions_select_own ON public.user_subscriptions;
CREATE POLICY user_subscriptions_select_own ON public.user_subscriptions
  FOR SELECT USING (auth.uid() = owner_id);

-- 7. Payment Transactions (INR Settlement & Sandbox Audit)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES public.user_subscriptions(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('razorpay', 'sandbox_mock', 'admin_manual')),
  provider_order_id text NULL,
  provider_payment_id text NULL,
  plan_id text NOT NULL REFERENCES public.plans(id),
  billing_interval text NOT NULL CHECK (billing_interval IN ('monthly', 'yearly')),
  amount_inr integer NOT NULL CHECK (amount_inr >= 0),
  discount_inr integer NOT NULL DEFAULT 0 CHECK (discount_inr >= 0),
  tax_amount_inr integer NOT NULL DEFAULT 0 CHECK (tax_amount_inr >= 0),
  total_paid_inr integer NOT NULL CHECK (total_paid_inr >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  coupon_code text NULL,
  status text NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded', 'sandbox_simulated')),
  failure_reason text NULL,
  refunded_amount_inr integer NOT NULL DEFAULT 0 CHECK (refunded_amount_inr >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_owner_created
  ON public.payment_transactions (owner_id, created_at DESC);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_transactions_select_own ON public.payment_transactions;
CREATE POLICY payment_transactions_select_own ON public.payment_transactions
  FOR SELECT USING (auth.uid() = owner_id);

-- 8. GST-Ready Invoices / Receipts
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text UNIQUE NOT NULL,
  transaction_id uuid NOT NULL REFERENCES public.payment_transactions(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_name text NOT NULL,
  billing_interval text NOT NULL CHECK (billing_interval IN ('monthly', 'yearly')),
  subtotal_inr integer NOT NULL CHECK (subtotal_inr >= 0),
  discount_inr integer NOT NULL DEFAULT 0 CHECK (discount_inr >= 0),
  tax_rate_pct integer NOT NULL DEFAULT 0 CHECK (tax_rate_pct >= 0),
  tax_amount_inr integer NOT NULL DEFAULT 0 CHECK (tax_amount_inr >= 0),
  total_inr integer NOT NULL CHECK (total_inr >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  tax_display_mode text NOT NULL CHECK (tax_display_mode IN ('exclusive_gst', 'inclusive_gst', 'tax_exempt')),
  status text NOT NULL CHECK (status IN ('issued', 'sandbox_receipt', 'void', 'refunded')),
  issued_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS invoices_select_own ON public.invoices;
CREATE POLICY invoices_select_own ON public.invoices
  FOR SELECT USING (auth.uid() = owner_id);

-- 9. Promo Coupons (Managed exclusively by backend service_role + MFA Admin)
CREATE TABLE IF NOT EXISTS public.coupons (
  code text PRIMARY KEY,
  description text NOT NULL,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed_inr')),
  discount_value integer NOT NULL CHECK (discount_value >= 0),
  applicable_plans text[] NOT NULL DEFAULT ARRAY['starter', 'plus', 'pro'],
  applicable_intervals text[] NOT NULL DEFAULT ARRAY['monthly', 'yearly'],
  max_redemptions integer NULL CHECK (max_redemptions IS NULL OR max_redemptions >= 1),
  redemption_count integer NOT NULL DEFAULT 0 CHECK (redemption_count >= 0),
  valid_from timestamptz NULL,
  expires_at timestamptz NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS coupons_deny_clients ON public.coupons;
CREATE POLICY coupons_deny_clients ON public.coupons
  FOR ALL USING (false);

-- 10. Coupon Redemptions (Tracks single-account usage safely)
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code text NOT NULL REFERENCES public.coupons(code) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_id uuid NULL REFERENCES public.payment_transactions(id) ON DELETE SET NULL,
  discount_applied_inr integer NOT NULL CHECK (discount_applied_inr >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS coupon_redemptions_select_own ON public.coupon_redemptions;
CREATE POLICY coupon_redemptions_select_own ON public.coupon_redemptions
  FOR SELECT USING (auth.uid() = owner_id);

-- 11. Subscription Lifecycle Events (Idempotent State Audit)
CREATE TABLE IF NOT EXISTS public.subscription_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NULL REFERENCES public.user_subscriptions(id) ON DELETE SET NULL,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  previous_plan text NULL,
  next_plan text NULL,
  previous_status text NULL,
  next_status text NULL,
  metadata_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subscription_events_select_own ON public.subscription_events;
CREATE POLICY subscription_events_select_own ON public.subscription_events
  FOR SELECT USING (auth.uid() = owner_id);

-- 12. Real-Time Usage Counters (Cases, Cloud Bytes, Active Devices)
CREATE TABLE IF NOT EXISTS public.usage_counters (
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  active_case_count integer NOT NULL DEFAULT 0 CHECK (active_case_count >= 0),
  cloud_bytes_used bigint NOT NULL DEFAULT 0 CHECK (cloud_bytes_used >= 0),
  active_device_count integer NOT NULL DEFAULT 0 CHECK (active_device_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.usage_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_counters FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS usage_counters_select_own ON public.usage_counters;
CREATE POLICY usage_counters_select_own ON public.usage_counters
  FOR SELECT USING (auth.uid() = owner_id);

-- 13. Admin Entitlement Overrides (Promo / Institutional / Support Grants)
CREATE TABLE IF NOT EXISTS public.entitlement_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  override_plan_id text NULL REFERENCES public.plans(id),
  extra_cases integer NOT NULL DEFAULT 0 CHECK (extra_cases >= 0),
  extra_storage_bytes bigint NOT NULL DEFAULT 0 CHECK (extra_storage_bytes >= 0),
  extra_devices integer NOT NULL DEFAULT 0 CHECK (extra_devices >= 0),
  reason text NOT NULL,
  granted_by_hash text NOT NULL,
  expires_at timestamptz NULL,
  revoked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.entitlement_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlement_overrides FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS entitlement_overrides_select_own ON public.entitlement_overrides;
CREATE POLICY entitlement_overrides_select_own ON public.entitlement_overrides
  FOR SELECT USING (auth.uid() = owner_id);

-- 14. Append-Only Immutable Admin Billing Audit Log (Zero PHI)
CREATE TABLE IF NOT EXISTS public.admin_billing_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id_hash text NOT NULL,
  actor_role text NOT NULL,
  mfa_verified boolean NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_ref text NOT NULL,
  reason text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('allowed', 'denied')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_billing_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_billing_audit_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_billing_audit_deny_clients ON public.admin_billing_audit_logs;
CREATE POLICY admin_billing_audit_deny_clients ON public.admin_billing_audit_logs
  FOR ALL USING (false);

CREATE OR REPLACE FUNCTION public.casequill_prevent_billing_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'admin_billing_audit_logs is append-only; updates and deletes are forbidden.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_billing_audit_update ON public.admin_billing_audit_logs;
CREATE TRIGGER trg_prevent_billing_audit_update
  BEFORE UPDATE OR DELETE ON public.admin_billing_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.casequill_prevent_billing_audit_mutation();
