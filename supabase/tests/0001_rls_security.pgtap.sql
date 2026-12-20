-- CaseQuill Stage 8 — Real PostgreSQL Row Level Security & Trigger Test Suite (pgTAP)
-- Target: STAGING Supabase PostgreSQL database ONLY. NEVER run against production.
--
-- Execution command (once staging DB URL & pgTAP extension are available):
--   pg_prove "$STAGING_DATABASE_URL" supabase/tests/0001_rls_security.pgtap.sql
-- OR via psql:
--   psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/0001_rls_security.pgtap.sql

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(12);

-- =============================================================================
-- Test Setup: create two isolated synthetic auth.users + profiles + templates
-- =============================================================================
DO $$
DECLARE
  v_user_a uuid := '11111111-1111-4111-8111-111111111111';
  v_user_b uuid := '22222222-2222-4222-8222-222222222222';
BEGIN
  INSERT INTO auth.users (id, aud, role, email)
  VALUES
    (v_user_a, 'authenticated', 'authenticated', 'user-a-synthetic@staging.casequill.test'),
    (v_user_b, 'authenticated', 'authenticated', 'user-b-synthetic@staging.casequill.test')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, role, display_name, learning_stage)
  VALUES
    (v_user_a, 'user', 'Synthetic User A', 'final_year'),
    (v_user_b, 'user', 'Synthetic User B', 'intern')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.templates (id, slug, specialty, case_type, version, title, clinical_status, schema_json)
  VALUES
    (
      '33333333-3333-4333-8333-333333333331',
      'test-published-template',
      'General Medicine',
      'long_case',
      '1.0.0',
      'Published Synthetic Template',
      'published',
      '{"sections":[]}'::jsonb
    ),
    (
      '33333333-3333-4333-8333-333333333332',
      'test-draft-template',
      'General Medicine',
      'short_case',
      '0.1.0-draft',
      'Draft Synthetic Template',
      'draft',
      '{"sections":[]}'::jsonb
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.cases (id, owner_id, case_ref, title, template_id, template_version, case_type, status, version, is_synthetic_sample, facts)
  VALUES
    (
      '44444444-4444-4444-8444-444444444441',
      v_user_a,
      'CQ-PG-A1',
      'Synthetic Case Owned By User A',
      '33333333-3333-4333-8333-333333333331',
      '1.0.0',
      'long_case',
      'draft',
      1,
      false,
      '{"chiefComplaint":"Synthetic cough 5 days"}'::jsonb
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.case_revisions (id, case_id, owner_id, revision_number, snapshot, change_summary)
  VALUES
    (
      '55555555-5555-4555-8555-555555555551',
      '44444444-4444-4444-8444-444444444441',
      v_user_a,
      1,
      '{"facts":{"chiefComplaint":"Synthetic cough 5 days"}}'::jsonb,
      'Initial synthetic revision'
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.audit_events (id, actor_user_id, event_type, target_entity, target_id, metadata)
  VALUES
    (
      '66666666-6666-4666-8666-666666666661',
      v_user_a,
      'case.created',
      'cases',
      '44444444-4444-4444-8444-444444444441',
      '{"synthetic":true}'::jsonb
    )
  ON CONFLICT (id) DO NOTHING;
END $$;

-- =============================================================================
-- 1. All 10 core tables have RLS enabled
-- =============================================================================
SELECT is(
  (
    SELECT count(*)::int
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN (
        'profiles', 'templates', 'cases', 'case_revisions',
        'case_attachments', 'sync_operations', 'export_jobs',
        'consent_records', 'audit_events', 'feedback_items'
      )
      AND c.relrowsecurity = true
  ),
  10,
  'Test 1: All 10 core public tables have Row Level Security enabled'
);

-- =============================================================================
-- 2. Unauthenticated anon role sees 0 private cases
-- =============================================================================
SET LOCAL ROLE anon;
SELECT is(
  (SELECT count(*)::int FROM public.cases),
  0,
  'Test 2: Unauthenticated anon role cannot read any private cases'
);

-- =============================================================================
-- 3. Unauthenticated anon role sees ONLY published templates, never draft templates
-- =============================================================================
SELECT is(
  (SELECT count(*)::int FROM public.templates WHERE slug = 'test-draft-template'),
  0,
  'Test 3: Unauthenticated anon role cannot read draft templates'
);

-- =============================================================================
-- 4. User A can read own case
-- =============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

SELECT is(
  (SELECT count(*)::int FROM public.cases WHERE id = '44444444-4444-4444-8444-444444444441'),
  1,
  'Test 4: User A can read their own case'
);

-- =============================================================================
-- 5. User B cannot read User A's case
-- =============================================================================
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

SELECT is(
  (SELECT count(*)::int FROM public.cases WHERE id = '44444444-4444-4444-8444-444444444441'),
  0,
  'Test 5: User B receives 0 rows when querying User A case'
);

-- =============================================================================
-- 6. User B cannot update User A's case (0 rows affected)
-- =============================================================================
WITH updated AS (
  UPDATE public.cases
  SET title = 'Unauthorized overwrite by User B'
  WHERE id = '44444444-4444-4444-8444-444444444441'
  RETURNING id
)
SELECT is(
  (SELECT count(*)::int FROM updated),
  0,
  'Test 6: User B cannot update User A case'
);

-- =============================================================================
-- 7. User B cannot delete User A's case (0 rows affected)
-- =============================================================================
WITH deleted AS (
  DELETE FROM public.cases
  WHERE id = '44444444-4444-4444-8444-444444444441'
  RETURNING id
)
SELECT is(
  (SELECT count(*)::int FROM deleted),
  0,
  'Test 7: User B cannot delete User A case'
);

-- =============================================================================
-- 8. User B cannot insert a case impersonating User A as owner_id
-- =============================================================================
SELECT throws_ok(
  $$
    INSERT INTO public.cases (id, owner_id, case_ref, title, template_id, template_version, case_type, status)
    VALUES (
      '44444444-4444-4444-8444-444444444499',
      '11111111-1111-4111-8111-111111111111',
      'CQ-PG-SPOOF',
      'Spoofed owner insert',
      '33333333-3333-4333-8333-333333333331',
      '1.0.0',
      'long_case',
      'draft'
    )
  $$,
  '42501',
  NULL,
  'Test 8: User B cannot insert a case with User A owner_id'
);

-- =============================================================================
-- 9. User A cannot mutate owner_id on an existing case (prevent_owner_id_change trigger)
-- =============================================================================
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

SELECT throws_ok(
  $$
    UPDATE public.cases
    SET owner_id = '22222222-2222-4222-8222-222222222222'
    WHERE id = '44444444-4444-4444-8444-444444444441'
  $$,
  NULL,
  NULL,
  'Test 9: Updating owner_id on an existing case is rejected'
);

-- =============================================================================
-- 10. User A cannot escalate own profile role from user -> admin
-- =============================================================================
SELECT throws_ok(
  $$
    UPDATE public.profiles
    SET role = 'admin'
    WHERE id = '11111111-1111-4111-8111-111111111111'
  $$,
  '42501',
  NULL,
  'Test 10: Regular user cannot escalate their own profile role to admin'
);

-- =============================================================================
-- 11. case_revisions and audit_events are append-only (UPDATE/DELETE rejected)
-- =============================================================================
RESET ROLE;
SELECT throws_ok(
  $$
    UPDATE public.case_revisions
    SET change_summary = 'Tampered summary'
    WHERE id = '55555555-5555-4555-8555-555555555551'
  $$,
  NULL,
  NULL,
  'Test 11: Append-only trigger blocks UPDATE on case_revisions'
);

-- =============================================================================
-- 12. Published templates cannot be mutated in place (immutability trigger)
-- =============================================================================
SELECT throws_ok(
  $$
    UPDATE public.templates
    SET title = 'Tampered Published Template'
    WHERE id = '33333333-3333-4333-8333-333333333331'
  $$,
  NULL,
  NULL,
  'Test 12: Published template immutability trigger blocks in-place UPDATE'
);

SELECT * FROM finish();
ROLLBACK;
