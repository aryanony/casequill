-- =============================================================================
-- CASEQUILL ADDITIVE MIGRATION 0006 — MULTI-PROVIDER AI GATEWAY & BYOK VAULT
-- STATUS: PROPOSED ONLY — NOT APPLIED TO ANY LIVE OR STAGING DATABASE
-- =============================================================================
-- Security & Governance Guarantees:
-- - Additive only; preserves migrations 0001–0005 untouched.
-- - Clinical case AI stays locked OFF under Gate 0 (D-04).
-- - Zero raw API keys stored in plaintext: user_ai_connections holds only
--   AES-256-GCM ciphertext, IV, authentication tag, and last-4 fingerprint.
-- - Strict per-user ownership isolation enforced with ENABLE + FORCE RLS.
-- - Admin provider metadata readable/writable only by authorized server roles.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ai_provider_configs (
  provider_id TEXT PRIMARY KEY,
  provider_type TEXT NOT NULL CHECK (
    provider_type IN ('google_gemini', 'openai', 'anthropic', 'openai_compatible')
  ),
  display_name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  api_base_url TEXT NOT NULL CHECK (api_base_url LIKE 'https://%'),
  default_model TEXT NOT NULL,
  allowed_models JSONB NOT NULL DEFAULT '[]'::jsonb,
  timeout_ms INTEGER NOT NULL DEFAULT 15000 CHECK (timeout_ms BETWEEN 1000 AND 60000),
  max_retries INTEGER NOT NULL DEFAULT 1 CHECK (max_retries BETWEEN 0 AND 3),
  priority INTEGER NOT NULL DEFAULT 10 CHECK (priority BETWEEN 1 AND 100),
  allow_fallback_from BOOLEAN NOT NULL DEFAULT FALSE,
  allow_non_sensitive_synthetic_only BOOLEAN NOT NULL DEFAULT TRUE,
  allowed_scopes JSONB NOT NULL DEFAULT '["synthetic_study_preview"]'::jsonb,
  server_env_var_name TEXT,
  byok_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  official_docs_url TEXT NOT NULL,
  api_key_portal_url TEXT NOT NULL,
  last_tested_at TIMESTAMPTZ,
  last_test_status TEXT NOT NULL DEFAULT 'not_configured',
  last_test_latency_ms INTEGER,
  last_test_error_summary TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_ai_connections (
  connection_id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL REFERENCES public.ai_provider_configs(provider_id) ON DELETE CASCADE,
  provider_type TEXT NOT NULL CHECK (
    provider_type IN ('google_gemini', 'openai', 'anthropic', 'openai_compatible')
  ),
  selected_model TEXT NOT NULL,
  custom_base_url TEXT CHECK (custom_base_url IS NULL OR custom_base_url LIKE 'https://%'),
  ciphertext_b64 TEXT NOT NULL,
  iv_b64 TEXT NOT NULL,
  auth_tag_b64 TEXT NOT NULL,
  key_fingerprint_last4 TEXT NOT NULL,
  encryption_mode TEXT NOT NULL DEFAULT 'aes_256_gcm_env',
  status TEXT NOT NULL DEFAULT 'not_configured',
  last_tested_at TIMESTAMPTZ,
  last_error_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_id, provider_id)
);

CREATE TABLE IF NOT EXISTS public.user_ai_preferences (
  owner_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  response_detail_level TEXT NOT NULL DEFAULT 'balanced' CHECK (
    response_detail_level IN ('concise', 'balanced', 'detailed')
  ),
  formatting_style TEXT NOT NULL DEFAULT 'structured_soap' CHECK (
    formatting_style IN ('bulleted', 'structured_soap', 'checklist')
  ),
  preferred_tone TEXT NOT NULL DEFAULT 'academic_clinical' CHECK (
    preferred_tone IN ('academic_clinical', 'direct_ward', 'exam_viva')
  ),
  preferred_provider_id TEXT,
  preferred_model TEXT,
  allow_fallback_within_approved_providers BOOLEAN NOT NULL DEFAULT FALSE,
  prefer_byok_when_connected BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_metadata (
  log_id TEXT PRIMARY KEY,
  user_id_hash TEXT,
  provider_id TEXT NOT NULL,
  provider_type TEXT NOT NULL,
  model TEXT NOT NULL,
  scope TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (
    outcome IN ('success', 'error', 'blocked_gate_0', 'test_probe')
  ),
  status TEXT NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  input_tokens INTEGER,
  output_tokens INTEGER,
  byok_used BOOLEAN NOT NULL DEFAULT FALSE,
  fallback_used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_feedback_events (
  feedback_id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL,
  model TEXT NOT NULL,
  scope TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (
    rating IN ('helpful', 'needs_improvement', 'unsafe_or_inaccurate')
  ),
  reason_code TEXT NOT NULL CHECK (
    reason_code IN ('tone', 'length', 'formatting', 'clarity', 'speed', 'other_non_clinical')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (ENABLE + FORCE)
-- =============================================================================

ALTER TABLE public.ai_provider_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_configs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_ai_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_ai_connections FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_ai_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_ai_preferences FORCE ROW LEVEL SECURITY;

ALTER TABLE public.ai_usage_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_metadata FORCE ROW LEVEL SECURITY;

ALTER TABLE public.ai_feedback_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_feedback_events FORCE ROW LEVEL SECURITY;

-- Public catalogue read only for non-secret provider metadata
DROP POLICY IF EXISTS ai_provider_configs_read_auth ON public.ai_provider_configs;
CREATE POLICY ai_provider_configs_read_auth
  ON public.ai_provider_configs
  FOR SELECT
  TO authenticated
  USING (TRUE);

-- Strict owner-only isolation for encrypted BYOK connections
DROP POLICY IF EXISTS user_ai_connections_owner_all ON public.user_ai_connections;
CREATE POLICY user_ai_connections_owner_all
  ON public.user_ai_connections
  FOR ALL
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Strict owner-only isolation for AI preferences
DROP POLICY IF EXISTS user_ai_preferences_owner_all ON public.user_ai_preferences;
CREATE POLICY user_ai_preferences_owner_all
  ON public.user_ai_preferences
  FOR ALL
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Strictly owner-only insert/select for metadata-only feedback (no clinical text)
DROP POLICY IF EXISTS ai_feedback_owner_select ON public.ai_feedback_events;
CREATE POLICY ai_feedback_owner_select
  ON public.ai_feedback_events
  FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS ai_feedback_owner_insert ON public.ai_feedback_events;
CREATE POLICY ai_feedback_owner_insert
  ON public.ai_feedback_events
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

-- Usage metadata contains zero PII/clinical text and is server-role managed (deny client direct access)
DROP POLICY IF EXISTS ai_usage_metadata_deny_clients ON public.ai_usage_metadata;
CREATE POLICY ai_usage_metadata_deny_clients
  ON public.ai_usage_metadata
  FOR ALL
  TO authenticated, anon
  USING (FALSE)
  WITH CHECK (FALSE);

-- Explicit indexes for ownership lookups & retention pruning
CREATE INDEX IF NOT EXISTS idx_user_ai_connections_owner ON public.user_ai_connections(owner_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_metadata_created ON public.ai_usage_metadata(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_feedback_events_owner ON public.ai_feedback_events(owner_id, created_at DESC);
