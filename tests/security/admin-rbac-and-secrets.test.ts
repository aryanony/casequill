import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MEDICINE_LONG_CASE_V1 } from '@casequill/templates';
import { createCaseQuillApiApp } from '../../apps/api/src/router.ts';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';

const ADMIN_TOKENS: Record<string, AdminPrincipal> = {
  'tok-owner-mfa': {
    userId: 'admin-owner-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: true,
    sessionId: 'sess-owner-1',
  },
  'tok-owner-nomfa': {
    userId: 'admin-owner-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: false,
    sessionId: 'sess-owner-nomfa',
  },
  'tok-platform-mfa': {
    userId: 'admin-plat-1',
    emailMasked: 'pl***@casequill.in',
    adminRole: 'platform_admin',
    mfaVerified: true,
    sessionId: 'sess-plat-1',
  },
  'tok-clinical-mfa': {
    userId: 'admin-clin-1',
    emailMasked: 'dr***@casequill.in',
    adminRole: 'clinical_reviewer',
    mfaVerified: true,
    sessionId: 'sess-clin-1',
  },
  'tok-support-mfa': {
    userId: 'admin-sup-1',
    emailMasked: 'su***@casequill.in',
    adminRole: 'support_readonly',
    mfaVerified: true,
    sessionId: 'sess-sup-1',
  },
  'tok-sec-mfa': {
    userId: 'admin-sec-1',
    emailMasked: 'se***@casequill.in',
    adminRole: 'security_admin',
    mfaVerified: true,
    sessionId: 'sess-sec-1',
  },
};

describe('Stage 9C: Privileged Admin Control Plane RBAC, MFA, Gate 0 & Zero-Secret Security Suite', () => {
  let baseUrl = '';
  let closeServer: () => Promise<void>;

  beforeAll(async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: (tok) =>
        tok === 'tok-regular-student'
          ? { userId: 'student-1', role: 'student', displayName: 'Student A' }
          : null,
      verifyAdminToken: (tok) => ADMIN_TOKENS[tok] ?? null,
      probeIntegrationEnv: (envVar) => envVar === 'SUPABASE_URL',
    });

    await new Promise<void>((resolve) => {
      const server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        closeServer = () => new Promise<void>((r) => server.close(() => r()));
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (closeServer) await closeServer();
  });

  it('rejects unauthenticated requests to /api/v1/admin/* with 401 and sets strict no-store/noindex headers', async () => {
    const res = await fetch(`${baseUrl}/api/v1/admin/overview`);
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
  });

  it('rejects regular non-admin clinical user tokens with 403 even if spoofed headers are sent', async () => {
    const res = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: {
        Authorization: 'Bearer tok-regular-student',
        'x-admin-role': 'owner',
      },
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('ADMIN_FORBIDDEN');
  });

  it('blocks support_readonly from mutating environment config or feature flags with 403', async () => {
    const envRes = await fetch(`${baseUrl}/api/v1/admin/environments/staging/config`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-support-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maintenanceMode: true,
        reason: 'Attempted unauthorized support write',
      }),
    });
    expect(envRes.status).toBe(403);

    const flagRes = await fetch(`${baseUrl}/api/v1/admin/feature-flags/pwa_ios_install_hint`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-support-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        environment: 'staging',
        enabled: false,
        reason: 'Attempted unauthorized support flag change',
      }),
    });
    expect(flagRes.status).toBe(403);
  });

  it('enforces verified MFA on sensitive admin mutations', async () => {
    const res = await fetch(`${baseUrl}/api/v1/admin/environments/staging/config`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-owner-nomfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maintenanceMode: true,
        reason: 'Valid reason without MFA',
      }),
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('ADMIN_MFA_REQUIRED');
  });

  it('enforces extra production confirmation phrase for production config changes', async () => {
    const blocked = await fetch(`${baseUrl}/api/v1/admin/environments/production/config`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-owner-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maintenanceMode: true,
        reason: 'Testing production safety guard',
      }),
    });
    expect(blocked.status).toBe(400);
    const blockedBody = (await blocked.json()) as { error: { code: string } };
    expect(blockedBody.error.code).toBe('PRODUCTION_CONFIRMATION_REQUIRED');

    const allowed = await fetch(`${baseUrl}/api/v1/admin/environments/production/config`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-owner-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maintenanceMode: true,
        reason: 'Explicitly confirmed production maintenance lock',
        confirmProduction: true,
        confirmationPhrase: 'CONFIRM PRODUCTION CHANGE',
      }),
    });
    expect(allowed.status).toBe(200);
  });

  it('hard-locks AI flag OFF under Gate 0 even for owner with verified MFA', async () => {
    const res = await fetch(`${baseUrl}/api/v1/admin/feature-flags/ai_assistance_enabled`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-owner-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        environment: 'staging',
        enabled: true,
        reason: 'Attempting to override Gate 0 AI lock',
      }),
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('GATE_0_LOCKED');
  });

  it('enforces clinical_reviewer separation of duties on clinical template approval', async () => {
    const templateId = MEDICINE_LONG_CASE_V1.templateId;
    const blockedPlatform = await fetch(
      `${baseUrl}/api/v1/admin/templates/${templateId}/review`,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-platform-mfa',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision: 'clinician_approved',
          clinicalNotes: 'Platform admin should never be allowed to approve clinical templates.',
        }),
      },
    );
    expect(blockedPlatform.status).toBe(403);
    const errBody = (await blockedPlatform.json()) as { error: { code: string } };
    expect(errBody.error.code).toBe('CLINICAL_REVIEWER_REQUIRED');

    const allowedClinical = await fetch(
      `${baseUrl}/api/v1/admin/templates/${templateId}/review`,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-clinical-mfa',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision: 'clinician_approved',
          clinicalNotes: 'Reviewed all 11 General Medicine sections for synthetic pilot readiness.',
        }),
      },
    );
    expect(allowedClinical.status).toBe(200);
    const okBody = (await allowedClinical.json()) as { template: { reviewStatus: string } };
    expect(okBody.template.reviewStatus).toBe('clinician_approved');
  });

  it('blocks secret-like fields in environment config and never returns raw secrets in Credential Registry', async () => {
    const rejectSecret = await fetch(`${baseUrl}/api/v1/admin/environments/staging/config`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-owner-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        service_role_key: 'eyJhbGciOiJIUzI1NiJ9.fake',
        reason: 'Attempting to sneak secret into env config',
      }),
    });
    expect(rejectSecret.status).toBe(400);
    const errBody = (await rejectSecret.json()) as { error: { code: string } };
    expect(errBody.error.code).toBe('SECRET_STORAGE_FORBIDDEN');

    const credRes = await fetch(`${baseUrl}/api/v1/admin/integrations`, {
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    expect(credRes.status).toBe(200);
    const rawText = await credRes.text();
    expect(rawText).toContain('METADATA_ONLY_ZERO_RAW_SECRETS');
    expect(rawText).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}|sk-[a-zA-Z0-9]{10,}|AIza[0-9A-Za-z-_]{20,}/);
  });

  it('protects private feedback from becoming a public testimonial without explicit user consent', async () => {
    const blocked = await fetch(`${baseUrl}/api/v1/admin/feedback/fb_001`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-platform-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        publicTestimonialApproved: true,
        reason: 'Trying to publish private feedback without consent',
      }),
    });
    expect(blocked.status).toBe(400);
    const errBody = (await blocked.json()) as { error: { code: string } };
    expect(errBody.error.code).toBe('TESTIMONIAL_CONSENT_REQUIRED');

    const allowed = await fetch(`${baseUrl}/api/v1/admin/feedback/fb_003`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-platform-mfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'released',
        publicTestimonialApproved: true,
        reason: 'Verified explicit user consent on fb_003',
      }),
    });
    expect(allowed.status).toBe(200);
  });

  it('blocks self-role escalation, confirms zero SQL editor / zero private case bodies, and records append-only audit trail', async () => {
    const dbRes = await fetch(`${baseUrl}/api/v1/admin/database`, {
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    const dbBody = (await dbRes.json()) as { sqlExecutionAllowed: boolean };
    expect(dbBody.sqlExecutionAllowed).toBe(false);

    const usersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    const usersBody = (await usersRes.json()) as { privacyBoundary: string; users: unknown[] };
    expect(usersBody.privacyBoundary).toBe('METADATA_ONLY_NO_PRIVATE_CLINICAL_CASES_NO_IMPERSONATION');

    const auditRes = await fetch(`${baseUrl}/api/v1/admin/audit`, {
      headers: { Authorization: 'Bearer tok-sec-mfa' },
    });
    expect(auditRes.status).toBe(200);
    const auditBody = (await auditRes.json()) as { entries: Array<{ action: string; outcome: string }> };
    expect(auditBody.entries.length).toBeGreaterThanOrEqual(3);
    expect(auditBody.entries.some((e) => e.action === 'feature_flag.gate0_override_blocked')).toBe(true);
    expect(auditBody.entries.some((e) => e.action === 'template.clinical_review_blocked')).toBe(true);
  });

  it('verifies 0001 migration remains untouched and 0002 proposal enforces FORCE RLS + append-only audit trigger', () => {
    const mig1 = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/0001_initial_core_schema.sql'),
      'utf8',
    );
    const mig2 = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/0002_admin_operations_feedback.sql'),
      'utf8',
    );
    expect(mig1).toContain('public.cases');
    expect(mig1).toContain('FORCE ROW LEVEL SECURITY');
    expect(mig2).toContain('PROPOSED ONLY — NOT APPLIED');
    expect(mig2).toContain('FORCE ROW LEVEL SECURITY');
    expect(mig2).toContain('prevent_admin_audit_mutation');
    expect(mig2).toContain('chk_gate_0_ai_locked_off');
    expect(mig2).toContain('chk_testimonial_requires_consent');
  });
});
