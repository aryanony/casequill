-- ============================================================================
-- CaseQuill Initial Core Migration (0001_initial_core_schema.sql)
-- Strictly 10 core tables ONLY per PRD Section 9 & Hard Rule 8.
-- NOT applied to any remote Supabase project in Phase 1.
-- Explicitly excludes: billing, payments, referrals, KYC, CMS, support tickets,
-- college/org hierarchies, and multi-provider tables.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for updated_at UTC timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- Helper trigger to prevent mutation of published/retired template_versions
CREATE OR REPLACE FUNCTION public.enforce_immutable_template_version()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.review_status IN ('approved', 'retired') THEN
    RAISE EXCEPTION 'TEMPLATE_VERSION_IMMUTABLE: published or retired template versions cannot be modified';
  END IF;
  RETURN NEW;
END;
$$;

-- Helper trigger to prevent mass-assignment mutation of case owner_id
CREATE OR REPLACE FUNCTION public.prevent_case_owner_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.owner_id <> OLD.owner_id THEN
    RAISE EXCEPTION 'CASE_OWNER_IMMUTABLE: owner_id cannot be reassigned';
  END IF;
  RETURN NEW;
END;
$$;

-- Helper trigger to enforce append-only immutability on revisions & audit_events
CREATE OR REPLACE FUNCTION public.enforce_append_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'APPEND_ONLY_TABLE: updates and deletes are disallowed on %', TG_TABLE_NAME;
END;
$$;

-- ============================================================================
-- 1. profiles (no patient data; no DOB unless legally reviewed)
-- ============================================================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 120),
  role text NOT NULL CHECK (role IN ('student', 'intern', 'postgraduate', 'doctor')),
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'hi')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. departments
-- ============================================================================
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. templates
-- ============================================================================
CREATE TABLE public.templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  case_type text NOT NULL CHECK (case_type IN ('long', 'short', 'quick')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_templates_department_id ON public.templates(department_id);

CREATE TRIGGER trg_templates_updated_at
  BEFORE UPDATE ON public.templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. template_versions (published versions immutable)
-- ============================================================================
CREATE TABLE public.template_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.templates(id) ON DELETE RESTRICT,
  version integer NOT NULL CHECK (version > 0),
  definition jsonb NOT NULL,
  review_status text NOT NULL DEFAULT 'draft'
    CHECK (review_status IN ('draft', 'review_pending', 'approved', 'retired')),
  reviewer_name text,
  reviewer_role text,
  review_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (template_id, version)
);

CREATE INDEX idx_template_versions_template_id ON public.template_versions(template_id);

CREATE TRIGGER trg_template_versions_immutable
  BEFORE UPDATE OR DELETE ON public.template_versions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_immutable_template_version();

-- ============================================================================
-- 5. cases (NO patient name, phone, address, ABHA, or hospital number columns)
-- ============================================================================
CREATE TABLE public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_version_id uuid NOT NULL REFERENCES public.template_versions(id) ON DELETE RESTRICT,
  case_ref text NOT NULL CHECK (case_ref ~ '^CQ-[A-Z0-9]{3,6}-[MSQ]$'),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 200),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_progress', 'ready', 'archived')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_cases_owner_active ON public.cases(owner_id, updated_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_cases_template_version_id ON public.cases(template_version_id);

CREATE TRIGGER trg_cases_updated_at
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_cases_owner_immutable
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.prevent_case_owner_change();

-- ============================================================================
-- 6. case_facts (current fact value per case + stable dotted field_id)
-- ============================================================================
CREATE TABLE public.case_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  field_id text NOT NULL CHECK (field_id ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  fact_state text NOT NULL CHECK (fact_state IN (
    'present',
    'negative',
    'not_entered',
    'not_asked',
    'not_examined',
    'not_available',
    'not_applicable',
    'needs_review',
    'conflicting'
  )),
  value jsonb,
  detail_note text CHECK (detail_note IS NULL OR char_length(detail_note) <= 500),
  unit text CHECK (unit IS NULL OR char_length(unit) <= 32),
  source text NOT NULL DEFAULT 'user_manual' CHECK (source IN ('user_manual', 'synthetic_fixture')),
  entered_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (case_id, field_id)
);

CREATE INDEX idx_case_facts_case_id ON public.case_facts(case_id);

CREATE TRIGGER trg_case_facts_updated_at
  BEFORE UPDATE ON public.case_facts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. case_fact_revisions (append-only revision history)
-- ============================================================================
CREATE TABLE public.case_fact_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  field_id text NOT NULL CHECK (field_id ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  revision_number integer NOT NULL CHECK (revision_number > 0),
  fact_state text NOT NULL CHECK (fact_state IN (
    'present',
    'negative',
    'not_entered',
    'not_asked',
    'not_examined',
    'not_available',
    'not_applicable',
    'needs_review',
    'conflicting'
  )),
  value jsonb,
  detail_note text CHECK (detail_note IS NULL OR char_length(detail_note) <= 500),
  unit text CHECK (unit IS NULL OR char_length(unit) <= 32),
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  changed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  change_reason text CHECK (change_reason IS NULL OR char_length(change_reason) <= 160),
  UNIQUE (case_id, field_id, revision_number)
);

CREATE INDEX idx_case_fact_revisions_case_field ON public.case_fact_revisions(case_id, field_id, revision_number DESC);

CREATE TRIGGER trg_case_fact_revisions_append_only
  BEFORE UPDATE OR DELETE ON public.case_fact_revisions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_append_only();

-- ============================================================================
-- 8. case_outputs (AI outputs never clinician-approved by default)
-- ============================================================================
CREATE TABLE public.case_outputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  output_type text NOT NULL CHECK (output_type IN (
    'case_sheet',
    'isbar',
    'presentation',
    'cue_card',
    'plain_text'
  )),
  source_revision integer NOT NULL CHECK (source_revision > 0),
  content jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'user_approved', 'superseded')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_case_outputs_case_id ON public.case_outputs(case_id, created_at DESC);

-- ============================================================================
-- 9. consent_records (purpose-specific, versioned, revocable, never bundled)
-- ============================================================================
CREATE TABLE public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('analytics', 'ai', 'notifications', 'sharing')),
  notice_version text NOT NULL CHECK (char_length(notice_version) BETWEEN 1 AND 40),
  decision text NOT NULL CHECK (decision IN ('granted', 'denied', 'withdrawn')),
  captured_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  withdrawn_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX idx_consent_records_user_purpose ON public.consent_records(user_id, purpose, captured_at DESC);

-- ============================================================================
-- 10. audit_events (allowlisted non-sensitive metadata ONLY; never store case text)
-- ============================================================================
CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action ~ '^[a-z]+(\.[a-z_]+)+$'),
  entity_type text NOT NULL CHECK (char_length(entity_type) BETWEEN 2 AND 60),
  entity_id uuid,
  request_id text NOT NULL CHECK (char_length(request_id) BETWEEN 4 AND 128),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_audit_events_actor_created ON public.audit_events(actor_id, created_at DESC);

CREATE TRIGGER trg_audit_events_append_only
  BEFORE UPDATE OR DELETE ON public.audit_events
  FOR EACH ROW EXECUTE FUNCTION public.enforce_append_only();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Enabled & Forced on ALL 10 tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates FORCE ROW LEVEL SECURITY;
ALTER TABLE public.template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases FORCE ROW LEVEL SECURITY;
ALTER TABLE public.case_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_facts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.case_fact_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_fact_revisions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.case_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_outputs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events FORCE ROW LEVEL SECURITY;

-- profiles: user owns their own profile only
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- departments / templates / template_versions: read-only active/approved catalogue
CREATE POLICY "departments_read_active" ON public.departments
  FOR SELECT TO anon, authenticated USING (status = 'active');
CREATE POLICY "templates_read_active" ON public.templates
  FOR SELECT TO anon, authenticated USING (status = 'active');
CREATE POLICY "template_versions_read_approved" ON public.template_versions
  FOR SELECT TO anon, authenticated USING (review_status = 'approved');

-- cases: strict owner isolation (User A can never read/update/delete User B's cases)
CREATE POLICY "cases_select_own" ON public.cases
  FOR SELECT TO authenticated USING (auth.uid() = owner_id AND deleted_at IS NULL);
CREATE POLICY "cases_insert_own" ON public.cases
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "cases_update_own" ON public.cases
  FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "cases_delete_own" ON public.cases
  FOR DELETE TO authenticated USING (auth.uid() = owner_id);

-- case_facts: isolated via parent case ownership
CREATE POLICY "case_facts_select_own" ON public.case_facts
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid() AND c.deleted_at IS NULL)
  );
CREATE POLICY "case_facts_insert_own" ON public.case_facts
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid() AND c.deleted_at IS NULL)
  );
CREATE POLICY "case_facts_update_own" ON public.case_facts
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid() AND c.deleted_at IS NULL)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid() AND c.deleted_at IS NULL)
  );
CREATE POLICY "case_facts_delete_own" ON public.case_facts
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );

-- case_fact_revisions: append-only (SELECT + INSERT for owner; no UPDATE/DELETE policies)
CREATE POLICY "case_fact_revisions_select_own" ON public.case_fact_revisions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );
CREATE POLICY "case_fact_revisions_insert_own" ON public.case_fact_revisions
  FOR INSERT TO authenticated WITH CHECK (
    actor_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );

-- case_outputs: owner isolated
CREATE POLICY "case_outputs_select_own" ON public.case_outputs
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );
CREATE POLICY "case_outputs_insert_own" ON public.case_outputs
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );
CREATE POLICY "case_outputs_update_own" ON public.case_outputs
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.owner_id = auth.uid())
  );

-- consent_records: owner isolated
CREATE POLICY "consent_records_select_own" ON public.consent_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "consent_records_insert_own" ON public.consent_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- audit_events: actor can read own metadata events; inserts performed via server/API boundary
CREATE POLICY "audit_events_select_own" ON public.audit_events
  FOR SELECT TO authenticated USING (auth.uid() = actor_id);
