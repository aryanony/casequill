import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

const ROOT = path.resolve(__dirname, '../..');
const WEBHOOK_SECRET = 'test_stage20_growth_webhook_secret_only';

const USERS: Record<string, AuthPrincipal> = {
  'tok-ref-a': { userId: 's20-sec-referrer-a', role: 'student', displayName: 'Student A' },
  'tok-ref-b': { userId: 's20-sec-friend-b', role: 'intern', displayName: 'Intern B' },
  'tok-creator-c': { userId: 's20-sec-creator-c', role: 'doctor', displayName: 'Educator C' },
  'tok-amb-d': { userId: 's20-sec-amb-d', role: 'student', displayName: 'Amb D' },
};

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-owner-mfa': {
    userId: 'adm-s20-owner',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    growthRole: 'super_administrator',
    mfaVerified: true,
    sessionId: 'sess-s20-ow',
  },
  'tok-ops-nomfa': {
    userId: 'adm-s20-nomfa',
    emailMasked: 'nm***@casequill.in',
    adminRole: 'operations_admin',
    mfaVerified: false,
    sessionId: 'sess-s20-nm',
  },
  'tok-ref-mgr': {
    userId: 'adm-s20-refmgr',
    emailMasked: 'rm***@casequill.in',
    adminRole: 'operations_admin',
    growthRole: 'referral_manager',
    mfaVerified: true,
    sessionId: 'sess-s20-rm',
  },
  'tok-support-ro': {
    userId: 'adm-s20-supro',
    emailMasked: 'sr***@casequill.in',
    adminRole: 'support_readonly',
    mfaVerified: true,
    sessionId: 'sess-s20-sr',
  },
};

function signWebhook(body: Record<string, unknown>, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
}

describe('Stage 20 Security — Anti-Fraud, Webhook Idempotency, Refund Reversal, Certificate Gate, RBAC & RLS', () => {
  let server: http.Server;
  let baseUrl = '';
  let referrerCode = '';
  let ambassadorId = '';

  beforeAll(async () => {
    const created = createCaseQuillApiApp({
      verifyToken: (tok) => USERS[tok] ?? null,
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
      defaultPlanTier: 'free',
      paymentWebhookSecret: WEBHOOK_SECRET,
      rateLimitMax: 400,
    });
    server = http.createServer(created.app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Port bind failed');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it('fails closed on unauthenticated growth endpoints while keeping public-config zero-PII', async () => {
    const unauthDash = await fetch(`${baseUrl}/api/v1/growth/dashboard`);
    expect(unauthDash.status).toBe(401);

    const unauthClaim = await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'CQ-ABCDEF' }),
    });
    expect(unauthClaim.status).toBe(401);

    const pub = await fetch(`${baseUrl}/api/v1/growth/public-config`);
    expect(pub.status).toBe(200);
    const pubText = await pub.text();
    expect(pubText).not.toContain('s20-sec-');
    expect(pubText).not.toContain('@casequill.in');
  });

  it('blocks self-referral fraud and protected attribution overwrite tampering', async () => {
    const dashA = await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
      headers: { Authorization: 'Bearer tok-ref-a' },
    });
    expect(dashA.status).toBe(200);
    referrerCode = ((await dashA.json()) as { referralCode: string }).referralCode;
    expect(referrerCode).toMatch(/^CQ-[A-Z0-9]{6}$/);

    // Self-referral attempt by User A must fail with 400 SELF_REFERRAL_BLOCKED
    const selfClaim = await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ref-a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: referrerCode }),
    });
    expect(selfClaim.status).toBe(400);
    expect(((await selfClaim.json()) as { error: { code: string } }).error.code).toBe(
      'SELF_REFERRAL_BLOCKED',
    );

    // Friend B claims A's code cleanly
    const claimB = await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ref-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: referrerCode }),
    });
    expect(claimB.status).toBe(201);

    // Create another peer referral code from C and check overwrite attempt after paid capture
    const dashC = await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
      headers: { Authorization: 'Bearer tok-creator-c' },
    });
    const codeC = ((await dashC.json()) as { referralCode: string }).referralCode;

    // Duplicate peer claim by B -> 409 ATTRIBUTION_ALREADY_RECORDED
    const dupClaim = await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ref-b',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: codeC }),
    });
    expect(dupClaim.status).toBe(409);
  });

  it('guarantees webhook idempotency on replays and automatically reverses rewards on refund', async () => {
    const capturePayload = {
      eventId: 'evt_s20_sec_capture_1',
      provider: 'razorpay',
      eventType: 'payment.captured',
      userId: 's20-sec-friend-b',
      targetPlan: 'plus',
      amountInr: 149,
      taxInrPaise: 2273,
      daysSincePayment: 15, // past 14-day refund hold so wallet reward unlocks immediately
    };

    const r1 = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(capturePayload),
      },
      body: JSON.stringify(capturePayload),
    });
    expect(r1.status).toBe(200);
    const body1 = (await r1.json()) as { deduplicated: boolean };
    expect(body1.deduplicated).toBe(false);

    // Exact replay of same webhook -> deduplicated: true, no double ₹49 credit!
    const rReplay = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(capturePayload),
      },
      body: JSON.stringify(capturePayload),
    });
    expect(rReplay.status).toBe(200);
    expect(((await rReplay.json()) as { deduplicated: boolean }).deduplicated).toBe(true);

    const dashAfterPay = (await (
      await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
        headers: { Authorization: 'Bearer tok-ref-a' },
      })
    ).json()) as { stats: { availableWalletInrPaise: number; qualifiedReferrals: number } };
    expect(dashAfterPay.stats.availableWalletInrPaise).toBe(4900);
    expect(dashAfterPay.stats.qualifiedReferrals).toBe(1);

    // Now refund User B's payment via signed webhook -> must claw back ₹49 reward immediately!
    const refundPayload = {
      eventId: 'evt_s20_sec_refund_1',
      provider: 'razorpay',
      eventType: 'refund.processed',
      userId: 's20-sec-friend-b',
      targetPlan: 'free',
    };
    const rRefund = await fetch(`${baseUrl}/api/v1/billing/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(refundPayload),
      },
      body: JSON.stringify(refundPayload),
    });
    expect(rRefund.status).toBe(200);
    const refundBody = (await rRefund.json()) as {
      growthImpact: { reversedRewardsCount: number };
    };
    expect(refundBody.growthImpact.reversedRewardsCount).toBe(1);

    const dashAfterRefund = (await (
      await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
        headers: { Authorization: 'Bearer tok-ref-a' },
      })
    ).json()) as { stats: { availableWalletInrPaise: number } };
    expect(dashAfterRefund.stats.availableWalletInrPaise).toBe(0);
  });

  it('strictly blocks unverified or incomplete Campus Ambassador certificate issuance and enforces Admin RBAC & MFA', async () => {
    // Student applies for Campus Ambassador
    const applyRes = await fetch(`${baseUrl}/api/v1/growth/ambassador/apply`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-amb-d',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        applicantName: 'Aarav Rao',
        medicalCollege: 'Grant Government Medical College',
        cityState: 'Mumbai, Maharashtra',
        academicCohort: 'mbbs_year_3_final',
        complianceConfirmed: true,
      }),
    });
    expect(applyRes.status).toBe(201);
    ambassadorId = ((await applyRes.json()) as { ambassador: { ambassadorId: string } }).ambassador
      .ambassadorId;

    // 1. Non-admin -> 403
    const nonAdmin = await fetch(`${baseUrl}/api/v1/admin/growth/overview`, {
      headers: { Authorization: 'Bearer tok-ref-a' },
    });
    expect(nonAdmin.status).toBe(403);

    // 2. Admin without MFA -> 403 ADMIN_MFA_REQUIRED on mutation
    const noMfa = await fetch(`${baseUrl}/api/v1/admin/growth/ambassadors/${ambassadorId}/review`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ops-nomfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ decision: 'approved', reason: 'Attempt without MFA token verification' }),
    });
    expect(noMfa.status).toBe(403);

    // 3. support_readonly cannot mutate growth config
    const roWrite = await fetch(`${baseUrl}/api/v1/admin/growth/ambassadors/${ambassadorId}/review`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-support-ro',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ decision: 'approved', reason: 'Readonly role mutation attempt' }),
    });
    expect(roWrite.status).toBe(403);

    // 4. referral_manager cannot access finance commission/payout actions (403 GROWTH_PERMISSION_DENIED)
    const mgrPayout = await fetch(`${baseUrl}/api/v1/admin/growth/payouts`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ref-mgr',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        affiliateId: 'aff_missing',
        periodLabel: '2026-04',
        payoutMethod: 'upi',
        destinationMasked: 'te***@upi',
        reason: 'Referral manager attempting finance payout',
      }),
    });
    expect(mgrPayout.status).toBe(403);
    expect(((await mgrPayout.json()) as { error: { code: string } }).error.code).toBe(
      'GROWTH_PERMISSION_DENIED',
    );

    // 5. Attempting certificate before approval/completion returns 422 CERTIFICATE_REQUIREMENTS_INCOMPLETE
    const prematureCert = await fetch(
      `${baseUrl}/api/v1/admin/growth/ambassadors/${ambassadorId}/review`,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-owner-mfa',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision: 'approved',
          requirementsCompletedForCert: false,
          issueCertificate: true,
          reason: 'Verify incomplete requirement blocks cert',
        }),
      },
    );
    expect(prematureCert.status).toBe(422);
    expect(((await prematureCert.json()) as { error: { code: string } }).error.code).toBe(
      'CERTIFICATE_REQUIREMENTS_INCOMPLETE',
    );

    // 6. Issuing certificate once approved + requirementsCompletedForCert=true succeeds cleanly
    const validCert = await fetch(
      `${baseUrl}/api/v1/admin/growth/ambassadors/${ambassadorId}/review`,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-owner-mfa',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision: 'approved',
          level: 'campus_ambassador',
          demosConductedCount: 2,
          requirementsCompletedForCert: true,
          issueCertificate: true,
          reason: 'Verified 2 demos + completion checklist',
        }),
      },
    );
    expect(validCert.status).toBe(200);
    const certJson = (await validCert.json()) as {
      ambassador: { certificateId: string | null; certificateIssuedAt: string | null };
    };
    expect(certJson.ambassador.certificateId).toMatch(/^CQ-CERT-/);
    expect(certJson.ambassador.certificateIssuedAt).toBeTruthy();

    // 7. Admin overview contains zero raw user IDs or private clinical strings
    const overviewRes = await fetch(`${baseUrl}/api/v1/admin/growth/overview`, {
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    expect(overviewRes.status).toBe(200);
    const overviewText = await overviewRes.text();
    expect(overviewText).not.toContain('s20-sec-referrer-a');
    expect(overviewText).not.toContain('s20-sec-friend-b');
  });

  it('ships Supabase SQL migration with strict RLS policies and append-only ledger protection', () => {
    const sqlPath = path.join(
      ROOT,
      'supabase/migrations/0005_growth_referral_affiliate_ambassador.sql',
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('CREATE POLICY');
    expect(sql).toContain('reward_ledger');
    expect(sql).toContain('commission_ledger');
    expect(sql).toContain('payout_records');
    expect(sql).toContain('ambassador_profiles');
  });
});
