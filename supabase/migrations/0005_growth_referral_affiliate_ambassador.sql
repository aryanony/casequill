-- CaseQuill Migration 0005 (PROPOSED ADDITIVE MIGRATION — STAGING-GATED)
-- Scope: Viral Growth, Student Referral Programme, Affiliate Partner Programme,
--        Campus Ambassador Programme, Auditable INR-Paise Reward & Commission Ledgers,
--        Payout Reconciliation, Growth Campaigns, A/B Experiments & Immutable Audit Logs.
--
-- Security & Privacy Invariants:
--   * Never alters migrations 0001–0004.
--   * Every table enforces ENABLE + FORCE ROW LEVEL SECURITY.
--   * Zero PII/PHI inside referral codes, clicks, campaign attribution, or analytics tables.
--   * Monetary amounts stored strictly in integer INR paise (1 INR = 100 paise).
--   * Wallet credits are promotional subscription credits (never ordinary withdrawable cash).

-- 1. Growth Programme Configuration (Admin-Editable Source of Truth)
CREATE TABLE IF NOT EXISTS public.growth_programme_config (
  id text PRIMARY KEY DEFAULT 'default',
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  referral_programme_enabled boolean NOT NULL DEFAULT true,
  affiliate_programme_enabled boolean NOT NULL DEFAULT true,
  ambassador_programme_enabled boolean NOT NULL DEFAULT true,
  friend_preview_days integer NOT NULL DEFAULT 7 CHECK (friend_preview_days BETWEEN 0 AND 60),
  friend_preview_plan_tier text NOT NULL DEFAULT 'plus' CHECK (friend_preview_plan_tier IN ('free', 'starter', 'plus', 'pro')),
  referrer_reward_inr_paise integer NOT NULL DEFAULT 4900 CHECK (referrer_reward_inr_paise >= 0),
  require_email_verification boolean NOT NULL DEFAULT true,
  require_activation_before_reward boolean NOT NULL DEFAULT true,
  require_first_paid_for_wallet_reward boolean NOT NULL DEFAULT true,
  refund_review_hold_days integer NOT NULL DEFAULT 14 CHECK (refund_review_hold_days BETWEEN 0 AND 60),
  monthly_referral_reward_cap_count integer NOT NULL DEFAULT 20 CHECK (monthly_referral_reward_cap_count >= 1),
  max_wallet_balance_inr_paise integer NOT NULL DEFAULT 500000 CHECK (max_wallet_balance_inr_paise >= 0),
  wallet_credit_expiry_days integer NOT NULL DEFAULT 180 CHECK (wallet_credit_expiry_days >= 30),
  referral_attribution_window_days integer NOT NULL DEFAULT 30 CHECK (referral_attribution_window_days >= 1),
  affiliate_attribution_window_days integer NOT NULL DEFAULT 30 CHECK (affiliate_attribution_window_days >= 1),
  attribution_conflict_policy text NOT NULL DEFAULT 'referral_for_preview_affiliate_for_sale'
    CHECK (attribution_conflict_policy IN ('first_touch_preserved', 'referral_for_preview_affiliate_for_sale', 'explicit_last_touch_pre_signup')),
  minimum_payout_inr_paise integer NOT NULL DEFAULT 50000 CHECK (minimum_payout_inr_paise >= 10000),
  auto_payouts_enabled boolean NOT NULL DEFAULT false,
  programme_budget_cap_inr_paise bigint NOT NULL DEFAULT 100000000 CHECK (programme_budget_cap_inr_paise >= 0),
  config_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by_hash text NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.growth_programme_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_programme_config FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS growth_config_public_read ON public.growth_programme_config;
CREATE POLICY growth_config_public_read ON public.growth_programme_config
  FOR SELECT USING (true);

-- 2. Personal Opaque Referral Codes (Zero Usernames / Zero PHI)
CREATE TABLE IF NOT EXISTS public.referral_codes (
  code text PRIMARY KEY CHECK (code ~ '^CQ-[A-Z0-9-]{4,24}$'),
  owner_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_role text NOT NULL DEFAULT 'student' CHECK (owner_role IN ('student', 'affiliate', 'ambassador')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_codes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS referral_codes_select_own ON public.referral_codes;
CREATE POLICY referral_codes_select_own ON public.referral_codes
  FOR SELECT USING (auth.uid() = owner_id);

-- 3. Affiliate Profiles & Partner Applications
CREATE TABLE IF NOT EXISTS public.affiliate_profiles (
  id text PRIMARY KEY,
  owner_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_user_hash text NOT NULL,
  display_name text NOT NULL,
  channel_name text NOT NULL,
  channel_type text NOT NULL CHECK (channel_type IN ('youtube', 'instagram', 'telegram_discord', 'medical_blog', 'newsletter', 'student_org', 'education_partner')),
  channel_url text NOT NULL DEFAULT '',
  tier text NOT NULL DEFAULT 'standard_affiliate'
    CHECK (tier IN ('campus_ambassador', 'standard_affiliate', 'approved_creator_partner', 'institutional_partner')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paused', 'rejected', 'terminated')),
  referral_code text UNIQUE NOT NULL REFERENCES public.referral_codes(code),
  personal_coupon_code text NULL,
  commission_bps integer NOT NULL DEFAULT 2000 CHECK (commission_bps BETWEEN 0 AND 6000),
  commission_duration_months integer NOT NULL DEFAULT 6 CHECK (commission_duration_months BETWEEN 1 AND 36),
  payout_method_verified boolean NOT NULL DEFAULT false,
  payout_method_type text NOT NULL DEFAULT 'pending_verification' CHECK (payout_method_type IN ('upi', 'bank_neft', 'pending_verification')),
  payout_handle_masked text NOT NULL DEFAULT 'Pending verification',
  disclosure_accepted boolean NOT NULL DEFAULT true,
  approved_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.affiliate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS affiliate_profiles_select_own ON public.affiliate_profiles;
CREATE POLICY affiliate_profiles_select_own ON public.affiliate_profiles
  FOR SELECT USING (auth.uid() = owner_id);

-- 4. Campus Ambassador Profiles (Strict Zero-MLM Progression)
CREATE TABLE IF NOT EXISTS public.ambassador_profiles (
  id text PRIMARY KEY,
  owner_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_user_hash text NOT NULL,
  applicant_name text NOT NULL,
  medical_college text NOT NULL,
  city_state text NOT NULL,
  academic_cohort text NOT NULL CHECK (academic_cohort IN ('mbbs_year_1_2', 'mbbs_year_3_final', 'intern_crri', 'pg_student', 'club_lead')),
  level text NOT NULL DEFAULT 'campus_representative'
    CHECK (level IN ('campus_representative', 'campus_ambassador', 'senior_campus_ambassador', 'regional_ambassador')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paused', 'rejected')),
  referral_code text UNIQUE NOT NULL REFERENCES public.referral_codes(code),
  commission_bps integer NOT NULL DEFAULT 1500 CHECK (commission_bps BETWEEN 0 AND 5000),
  demos_conducted_count integer NOT NULL DEFAULT 0 CHECK (demos_conducted_count >= 0),
  qualified_referrals_count integer NOT NULL DEFAULT 0 CHECK (qualified_referrals_count >= 0),
  compliance_confirmed boolean NOT NULL DEFAULT true,
  requirements_completed_for_cert boolean NOT NULL DEFAULT false,
  certificate_issued_at timestamptz NULL,
  certificate_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ambassador_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ambassador_profiles_select_own ON public.ambassador_profiles;
CREATE POLICY ambassador_profiles_select_own ON public.ambassador_profiles
  FOR SELECT USING (auth.uid() = owner_id);

-- 5. Growth & Affiliate Campaigns
CREATE TABLE IF NOT EXISTS public.affiliate_campaigns (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  campaign_type text NOT NULL,
  audience text NOT NULL,
  target_institution text NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NULL,
  reward_type text NOT NULL CHECK (reward_type IN ('wallet_credit_paise', 'plus_preview_days', 'affiliate_bonus_bps')),
  reward_value integer NOT NULL CHECK (reward_value >= 0),
  budget_inr_paise bigint NOT NULL DEFAULT 0 CHECK (budget_inr_paise >= 0),
  spent_inr_paise bigint NOT NULL DEFAULT 0 CHECK (spent_inr_paise >= 0),
  max_rewards integer NOT NULL DEFAULT 1000 CHECK (max_rewards >= 1),
  issued_rewards_count integer NOT NULL DEFAULT 0 CHECK (issued_rewards_count >= 0),
  eligible_plans_jsonb jsonb NOT NULL DEFAULT '["starter","plus","pro"]'::jsonb,
  linked_coupon_code text NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.affiliate_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_campaigns FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS affiliate_campaigns_public_read ON public.affiliate_campaigns;
CREATE POLICY affiliate_campaigns_public_read ON public.affiliate_campaigns
  FOR SELECT USING (status = 'active');

-- 6. First-Party Click Tracking (No Device Fingerprinting / Zero PII)
CREATE TABLE IF NOT EXISTS public.referral_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_used text NOT NULL,
  campaign_id text NULL REFERENCES public.affiliate_campaigns(id) ON DELETE SET NULL,
  source_channel text NOT NULL CHECK (source_channel IN ('referral', 'affiliate', 'campus_ambassador', 'campaign')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_clicks FORCE ROW LEVEL SECURITY;

-- 7. Referral Attributions (Protected Server-Authoritative Conversion Chain)
CREATE TABLE IF NOT EXISTS public.referral_attributions (
  id text PRIMARY KEY,
  referred_user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_hash text NOT NULL,
  referrer_user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  referrer_user_hash text NULL,
  affiliate_id text NULL REFERENCES public.affiliate_profiles(id) ON DELETE SET NULL,
  ambassador_id text NULL REFERENCES public.ambassador_profiles(id) ON DELETE SET NULL,
  code_used text NOT NULL,
  source_channel text NOT NULL CHECK (source_channel IN ('referral', 'affiliate', 'campus_ambassador', 'campaign')),
  campaign_id text NULL REFERENCES public.affiliate_campaigns(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'signed_up'
    CHECK (status IN ('clicked', 'signed_up', 'verified_onboarded', 'preview_active', 'paid_pending_review', 'qualified', 'flagged_review', 'reversed', 'expired')),
  attribution_reason text NOT NULL,
  risk_flags_jsonb jsonb NOT NULL DEFAULT '[]'::jsonb,
  preview_granted_plan text NULL CHECK (preview_granted_plan IN ('free', 'starter', 'plus', 'pro')),
  preview_expires_at timestamptz NULL,
  qualified_paid_amount_inr_paise integer NOT NULL DEFAULT 0 CHECK (qualified_paid_amount_inr_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  qualified_at timestamptz NULL,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_referral_attributions_referrer
  ON public.referral_attributions (referrer_user_id, status);
CREATE INDEX IF NOT EXISTS idx_referral_attributions_affiliate
  ON public.referral_attributions (affiliate_id, status);

ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS referral_attributions_select_participant ON public.referral_attributions;
CREATE POLICY referral_attributions_select_participant ON public.referral_attributions
  FOR SELECT USING (auth.uid() = referred_user_id OR auth.uid() = referrer_user_id);

-- 8. Referral Funnel Events (Append-Only Lifecycle Trace)
CREATE TABLE IF NOT EXISTS public.referral_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attribution_id text NOT NULL REFERENCES public.referral_attributions(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  metadata_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_events FORCE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_referral_events_append_only ON public.referral_events;
CREATE TRIGGER trg_referral_events_append_only
  BEFORE UPDATE OR DELETE ON public.referral_events
  FOR EACH ROW EXECUTE FUNCTION public.enforce_append_only();

-- 9. Student Wallet Reward Ledger (Promotional Non-Withdrawable Credit, Integer INR Paise)
CREATE TABLE IF NOT EXISTS public.reward_ledger (
  id text PRIMARY KEY,
  beneficiary_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  beneficiary_user_hash text NOT NULL,
  source_attribution_id text NULL REFERENCES public.referral_attributions(id) ON DELETE SET NULL,
  idempotency_key text UNIQUE NOT NULL,
  reward_type text NOT NULL CHECK (reward_type IN ('referral_wallet_credit', 'milestone_bonus', 'admin_adjustment', 'redemption_debit')),
  amount_inr_paise integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid_or_redeemed', 'rejected', 'reversed')),
  note text NOT NULL,
  reversal_ref_id text NULL,
  expires_at timestamptz NULL,
  approved_at timestamptz NULL,
  settled_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reward_ledger_beneficiary
  ON public.reward_ledger (beneficiary_user_id, status);

ALTER TABLE public.reward_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_ledger FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reward_ledger_select_own ON public.reward_ledger;
CREATE POLICY reward_ledger_select_own ON public.reward_ledger
  FOR SELECT USING (auth.uid() = beneficiary_user_id);

-- 10. Affiliate Conversions & Auditable Commission Ledger (Integer INR Paise Excl. GST)
CREATE TABLE IF NOT EXISTS public.payout_records (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES public.affiliate_profiles(id) ON DELETE CASCADE,
  period_label text NOT NULL,
  total_inr_paise integer NOT NULL CHECK (total_inr_paise >= 0),
  payout_method text NOT NULL CHECK (payout_method IN ('upi', 'bank_neft')),
  destination_masked text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'approved_manual_review', 'paid', 'rejected', 'held')),
  statement_number text UNIQUE NOT NULL,
  notes text NOT NULL DEFAULT '',
  approved_at timestamptz NULL,
  paid_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payout_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_records FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payout_records_select_own ON public.payout_records;
CREATE POLICY payout_records_select_own ON public.payout_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.affiliate_profiles a
      WHERE a.id = affiliate_id AND a.owner_id = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS public.commission_ledger (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES public.affiliate_profiles(id) ON DELETE CASCADE,
  source_transaction_id text NOT NULL,
  idempotency_key text UNIQUE NOT NULL,
  gross_collected_inr_paise integer NOT NULL CHECK (gross_collected_inr_paise >= 0),
  tax_excluded_inr_paise integer NOT NULL CHECK (tax_excluded_inr_paise >= 0),
  net_commissionable_inr_paise integer NOT NULL CHECK (net_commissionable_inr_paise >= 0),
  commission_bps integer NOT NULL CHECK (commission_bps BETWEEN 0 AND 6000),
  commission_inr_paise integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid_or_redeemed', 'rejected', 'reversed')),
  payout_batch_id text NULL REFERENCES public.payout_records(id) ON DELETE SET NULL,
  reversal_ref_id text NULL,
  approved_at timestamptz NULL,
  settled_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commission_ledger_affiliate
  ON public.commission_ledger (affiliate_id, status);

ALTER TABLE public.commission_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_ledger FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS commission_ledger_select_own ON public.commission_ledger;
CREATE POLICY commission_ledger_select_own ON public.commission_ledger
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.affiliate_profiles a
      WHERE a.id = affiliate_id AND a.owner_id = auth.uid()
    )
  );

-- 11. Affiliate Conversions Link Table
CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id text NOT NULL REFERENCES public.affiliate_profiles(id) ON DELETE CASCADE,
  attribution_id text NOT NULL REFERENCES public.referral_attributions(id) ON DELETE CASCADE,
  source_transaction_id text NOT NULL,
  commission_entry_id text NOT NULL REFERENCES public.commission_ledger(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_transaction_id, affiliate_id)
);

ALTER TABLE public.affiliate_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_conversions FORCE ROW LEVEL SECURITY;

-- 12. Controlled Growth A/B Experiments
CREATE TABLE IF NOT EXISTS public.growth_experiments (
  id text PRIMARY KEY,
  name text NOT NULL,
  hypothesis text NOT NULL,
  principal_variable text NOT NULL,
  audience text NOT NULL,
  primary_metric text NOT NULL,
  control_label text NOT NULL,
  variant_label text NOT NULL,
  evaluation_window_days integer NOT NULL CHECK (evaluation_window_days BETWEEN 7 AND 90),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'rolled_out', 'rolled_back')),
  control_exposures integer NOT NULL DEFAULT 0 CHECK (control_exposures >= 0),
  control_conversions integer NOT NULL DEFAULT 0 CHECK (control_conversions >= 0),
  variant_exposures integer NOT NULL DEFAULT 0 CHECK (variant_exposures >= 0),
  variant_conversions integer NOT NULL DEFAULT 0 CHECK (variant_conversions >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.growth_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_experiments FORCE ROW LEVEL SECURITY;

-- 13. Immutable Growth & Payout Admin Audit Log (Append-Only)
CREATE TABLE IF NOT EXISTS public.growth_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_hash text NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text NOT NULL,
  reason text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('allowed', 'denied')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.growth_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_audit_logs FORCE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_growth_audit_logs_append_only ON public.growth_audit_logs;
CREATE TRIGGER trg_growth_audit_logs_append_only
  BEFORE UPDATE OR DELETE ON public.growth_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_append_only();
