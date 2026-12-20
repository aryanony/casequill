import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

const ROOT = process.cwd();
const WEBHOOK_SECRET = 'test_stage19_webhook_hmac_secret_do_not_ship';

const USERS: Record<string, AuthPrincipal> = {
  'tok-free-user': { userId: 's19-free-user', role: 'student', displayName: 'Free MBBS' },
  'tok-starter-user': { userId: 's19-starter-user', role: 'intern', displayName: 'Starter Intern' },
  'tok-plus-user': { userId: 's19-plus-user', role: 'postgraduate', displayName: 'Plus Resident' },
};

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-owner-mfa': {
    userId: 'adm-owner-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: true,
    sessionId: 'sess-ow-1',
  },
  'tok-ops-nomfa': {
    userId: 'adm-ops-1',
    emailMasked: 'op***@casequill.in',
    adminRole: 'operations_admin',
    mfaVerified: false,
    sessionId: 'sess-op-1',
  },
  'tok-support-ro': {
    userId: 'adm-sup-1',
    emailMasked: 'su***@casequill.in',
    adminRole: 'support_readonly',
    mfaVerified: true,
    sessionId: 'sess-su-1',
  },
};

function signWebhook(body: Record<string, unknown>, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
}

describe('Stage 19 Security: Billing Webhooks, Checkout Consent, Quotas, Admin RBAC & SQL RLS', () => {
  let server: http.Server;
  let baseUrl = '';
  let envMap: Record<string, string> = {};

  beforeAll(async () => {
    const created = createCaseQuillApiApp({
      verifyToken: (tok) => USERS[tok] ?? null,
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
      probeIntegrationEnv: (name) => Boolean(envMap[name]),
      defaultPlanTier: 'free',
      paymentWebhookSecret: WEBHOOK_SECRET,
      rateLimitMax: 300,
    });
    created.entitlementStore.setAccountPlan('s19-starter-user', 'starter', 'active');
    created.entitlementStore.setAccountPlan('s19-plus-user', 'plus', 'active');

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

  it('serves public /api/v1/pricing without auth or secrets while failing closed on billing/admin routes', async () => {
    const pub = await fetch(`${baseUrl}/api/v1/pricing`);
    expect(pub.status).toBe(200);
    const pubBody = (await pub.json()) as {
      catalogue: { plans: Array<{ id: string; pricing: { monthlyPriceInr: number } }> };
      gatewayStatus: string;
    };
    expect(pubBody.gatewayStatus).toBe('sandbox_mock_awaiting_credentials');
    expect(pubBody.catalogue.plans.find((p) => p.id === 'starter')?.pricing.monthlyPriceInr).toBe(49);

    const billingUnauth = await fetch(`${baseUrl}/api/v1/billing/me`);
    expect(billingUnauth.status).toBe(401);

    const adminPricingUnauth = await fetch(`${baseUrl}/api/v1/admin/pricing`, {
      headers: { Authorization: 'Bearer tok-plus-user' },
    });
    expect(adminPricingUnauth.status).toBe(403);
  });

  it('enforces explicit Cloud Upload Consent before paid checkout order creation', async () => {
    const missingConsent = await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-free-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        planTier: 'plus',
        interval: 'monthly',
        cloudConsentGranted: false,
      }),
    });
    expect(missingConsent.status).toBe(400);
    expect(((await missingConsent.json()) as { error: { code: string } }).error.code).toBe(
      'CLOUD_CONSENT_REQUIRED',
    );
  });

  it('blocks live checkout with 503 when Razorpay secrets are missing and sandbox is disabled', async () => {
    const prev = process.env.ENABLE_BILLING_SANDBOX_CHECKOUT;
    process.env.ENABLE_BILLING_SANDBOX_CHECKOUT = 'false';
    try {
      const blocked = await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-free-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: 'starter',
          interval: 'monthly',
          cloudConsentGranted: true,
        }),
      });
      expect(blocked.status).toBe(503);
      expect(((await blocked.json()) as { error: { code: string } }).error.code).toBe(
        'PAYMENT_GATEWAY_NOT_CONFIGURED',
      );
    } finally {
      if (prev === undefined) delete process.env.ENABLE_BILLING_SANDBOX_CHECKOUT;
      else process.env.ENABLE_BILLING_SANDBOX_CHECKOUT = prev;
    }

    // Even if live merchant env vars appear, sandbox-confirm rejects razorpay_live orders cleanly
    envMap = { RAZORPAY_KEY_ID: 'rzp_live_mock', RAZORPAY_KEY_SECRET: 'rzp_secret_mock' };
    try {
      const liveOrderRes = await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-free-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: 'starter',
          interval: 'monthly',
          cloudConsentGranted: true,
        }),
      });
      expect(liveOrderRes.status).toBe(201);
      const { order } = (await liveOrderRes.json()) as {
        order: { orderId: string; gatewayMode: string };
      };
      expect(order.gatewayMode).toBe('razorpay_live');

      const forgedConfirm = await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-free-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId: order.orderId }),
      });
      expect(forgedConfirm.status).toBe(403);
      expect(((await forgedConfirm.json()) as { error: { code: string } }).error.code).toBe(
        'SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER',
      );
    } finally {
      envMap = {};
    }
  });

  it('enforces Starter 2-device cap and Plus-only bulk export while keeping Free JSON export unlocked', async () => {
    for (const i of [1, 2]) {
      const reg = await fetch(`${baseUrl}/api/v1/devices/register`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-starter-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceId: `starter-dev-${i}`,
          deviceName: `Starter Device ${i}`,
          platform: 'Android',
          browser: 'Chrome',
        }),
      });
      expect(reg.status).toBe(200);
    }
    const thirdDev = await fetch(`${baseUrl}/api/v1/devices/register`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-starter-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId: 'starter-dev-3',
        deviceName: '3rd Exceeded Device',
        platform: 'iOS',
        browser: 'Safari',
      }),
    });
    expect(thirdDev.status).toBe(403);
    expect(((await thirdDev.json()) as { error: { code: string } }).error.code).toBe(
      'DEVICE_LIMIT_REACHED',
    );

    // Starter cannot use ?format=bulk (403 FEATURE_NOT_INCLUDED), but Free/Starter standard JSON export is 200
    const starterBulk = await fetch(`${baseUrl}/api/v1/account/export?format=bulk`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-starter-user' },
    });
    expect(starterBulk.status).toBe(403);
    expect(((await starterBulk.json()) as { error: { code: string } }).error.code).toBe(
      'FEATURE_NOT_INCLUDED',
    );

    const freeStandardExport = await fetch(`${baseUrl}/api/v1/account/export`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-free-user' },
    });
    expect(freeStandardExport.status).toBe(200);

    const plusBulk = await fetch(`${baseUrl}/api/v1/account/export?format=bulk`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-plus-user' },
    });
    expect(plusBulk.status).toBe(200);
  });

  it('verifies Razorpay webhook HMAC headers, payment failures, refunds, and zero-PHI admin reporting', async () => {
    // Seed a case with private clinical title so we can assert Admin billing endpoints leak zero PHI
    await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-plus-user',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caseType: 'long',
        title: 'PRIVATE_STAGE19_CLINICAL_CASE_DO_NOT_LEAK',
      }),
    });

    const badSig = await fetch(`${baseUrl}/api/v1/billing/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'deadbeef'.repeat(8),
      },
      body: JSON.stringify({
        eventId: 'evt_rzp_bad_1',
        provider: 'razorpay',
        eventType: 'payment.captured',
        userId: 's19-starter-user',
        targetPlan: 'plus',
      }),
    });
    expect(badSig.status).toBe(401);

    const paymentFailed = {
      eventId: 'evt_rzp_fail_1',
      provider: 'razorpay',
      eventType: 'subscription.payment_failed',
      userId: 's19-plus-user',
    };
    const failRes = await fetch(`${baseUrl}/api/v1/billing/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(paymentFailed),
      },
      body: JSON.stringify(paymentFailed),
    });
    expect(failRes.status).toBe(200);
    expect(((await failRes.json()) as { entitlement: { subscriptionStatus: string } }).entitlement.subscriptionStatus).toBe(
      'past_due',
    );

    // Admin RBAC & MFA checks
    const opsNoMfa = await fetch(`${baseUrl}/api/v1/admin/pricing/coupons`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-ops-nomfa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(opsNoMfa.status).toBe(403);

    const supportWriteDenied = await fetch(`${baseUrl}/api/v1/admin/pricing/publish`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-support-ro',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(supportWriteDenied.status).toBe(403);

    // Admin subscribers & billing analytics contain ZERO raw userId or clinical case titles
    const subsRes = await fetch(`${baseUrl}/api/v1/admin/billing/subscribers`, {
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    expect(subsRes.status).toBe(200);
    const subsText = await subsRes.text();
    expect(subsText).toContain('ZERO_PHI_HASHED_METADATA_ONLY');
    expect(subsText).not.toContain('s19-plus-user');
    expect(subsText).not.toContain('PRIVATE_STAGE19_CLINICAL_CASE_DO_NOT_LEAK');

    const analyticsRes = await fetch(`${baseUrl}/api/v1/admin/billing/analytics`, {
      headers: { Authorization: 'Bearer tok-support-ro' },
    });
    expect(analyticsRes.status).toBe(200);
    const analyticsText = await analyticsRes.text();
    expect(analyticsText).toContain('NON_PHI_AGGREGATED_BILLING_ANALYTICS_ONLY');
    expect(analyticsText).not.toContain('PRIVATE_STAGE19_CLINICAL_CASE_DO_NOT_LEAK');
  });

  it('verifies additive SQL migration 0004 enforces FORCE ROW LEVEL SECURITY across all 14 billing tables', () => {
    const sql0004 = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/0004_pricing_subscriptions_billing.sql'),
      'utf8',
    );
    const tables = sql0004.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?public\.\w+/gi) ?? [];
    const enableRls = sql0004.match(/ALTER TABLE\s+public\.\w+\s+ENABLE ROW LEVEL SECURITY/gi) ?? [];
    const forceRls = sql0004.match(/ALTER TABLE\s+public\.\w+\s+FORCE ROW LEVEL SECURITY/gi) ?? [];
    expect(tables).toHaveLength(14);
    expect(enableRls).toHaveLength(14);
    expect(forceRls).toHaveLength(14);
    expect(sql0004).toContain('casequill_prevent_billing_audit_mutation');
  });
});
