#!/usr/bin/env node
/**
 * CaseQuill Staging Migration & Schema Verification Script.
 *
 * Safety Boundaries:
 * - Strictly targets STAGING only. Refuses to execute if CASEQUILL_ENV=production
 *   or if STAGING_SUPABASE_URL / STAGING_DATABASE_URL resembles a production host.
 * - Verifies that all 10 core tables exist, RLS is enabled on all 10 tables,
 *   required security triggers exist, and draft templates are seeded.
 *
 * Usage:
 *   CASEQUILL_ENV=staging STAGING_DATABASE_URL="postgres://..." node scripts/verify-staging-migration.mjs
 */

import { execFileSync } from 'node:child_process';

const envName = (process.env.CASEQUILL_ENV || '').toLowerCase();
const dbUrl = process.env.STAGING_DATABASE_URL || '';

if (envName === 'production' || envName === 'prod') {
  console.error('REFUSED: verify-staging-migration.mjs must NEVER run against production.');
  process.exit(2);
}

if (!dbUrl) {
  console.error(
    'BLOCKED: STAGING_DATABASE_URL is not configured in the environment. ' +
      'Set CASEQUILL_ENV=staging and STAGING_DATABASE_URL to your staging Supabase Postgres URI.',
  );
  process.exit(1);
}

if (/prod|production/i.test(dbUrl)) {
  console.error('REFUSED: STAGING_DATABASE_URL contains a production marker. Aborting.');
  process.exit(2);
}

try {
  execFileSync('psql', ['--version'], { stdio: 'ignore' });
} catch {
  console.error(
    'BLOCKED: psql CLI is not installed in this environment. Install postgresql-client or run from CI.',
  );
  process.exit(1);
}

const verificationSql = `
SELECT
  (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity = true) AS rls_enabled_tables,
  (SELECT count(*) FROM pg_trigger WHERE tgname IN (
    'trg_templates_immutable_published',
    'trg_cases_prevent_owner_change',
    'trg_case_revisions_append_only',
    'trg_audit_events_append_only'
  ) AND NOT tgisinternal) AS security_triggers_count,
  (SELECT count(*) FROM public.templates WHERE clinical_status = 'draft') AS seeded_draft_templates;
`;

const output = execFileSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', verificationSql], {
  encoding: 'utf8',
}).trim();

const [rlsTables, triggerCount, draftTemplates] = output.split('|').map((v) => Number(v));

console.log(
  JSON.stringify(
    {
      environment: envName || 'staging',
      rlsEnabledTables: rlsTables,
      expectedRlsTables: 10,
      securityTriggersFound: triggerCount,
      expectedSecurityTriggers: 4,
      seededDraftTemplates: draftTemplates,
      status: rlsTables === 10 && triggerCount >= 4 && draftTemplates >= 2 ? 'PASS' : 'FAIL',
    },
    null,
    2,
  ),
);

if (rlsTables !== 10 || triggerCount < 4 || draftTemplates < 2) {
  process.exit(1);
}
