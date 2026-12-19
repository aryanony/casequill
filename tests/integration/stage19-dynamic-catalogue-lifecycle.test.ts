import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { InvoiceRecordSchema, PaymentTransactionRecordSchema } from '@casequill/schemas';
import { createDefaultPricingCatalogueBundle } from '@casequill/config';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

const USERS: Record<string, AuthPrincipal> = {
  'tok-learner': { userId: 's19-int-learner', role: 'student', displayName: 'Ward Learner' },
};

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-platform-admin': {
    userId: 'adm-plat-1',
    emailMasked: 'pl***@casequill.in',
    adminRole: 'platform_admin',
    mfaVerified: true,
    sessionId: 'sess-plat-1',
  },
};

describe('Stage 19 Integration: Admin Draft->Publish Live Catalogue Sync & Non-Destructive Subscription Lifecycle', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const created = createCaseQuillApiApp({
      verifyToken: (tok) => USERS[tok] ?? null,
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
      defaultPlanTier: 'free',
      rateLimitMax: 300,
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

  it('publishes Admin pricing & quota changes atomically to public /api/v1/pricing and /api/v1/entitlements', async () => {
    const invalidDraft = createDefaultPricingCatalogueBundle();
    // Marking Starter as Recommended alongside Plus passes schema validation and hits 422 business invariant
    invalidDraft.plans.find((p) => p.id === 'starter')!.recommended = true;

    // 1. Invalid draft publish fails safely with 422 PRICING_VALIDATION_FAILED without corrupting published state
    const badPublish = await fetch(`${baseUrl}/api/v1/admin/pricing/publish`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-platform-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bundle: invalidDraft,
        reason: 'Attempt invalid dual Recommended plan publish',
      }),
    });
    expect(badPublish.status).toBe(422);

    // 2. Valid Admin draft update -> publish updates Starter price ₹49 -> ₹59 and Free maxActiveCases 15 -> 20
    const nextBundle = createDefaultPricingCatalogueBundle();
    nextBundle.plans.find((p) => p.id === 'starter')!.pricing.monthlyPriceInr = 59;
    nextBundle.plans.find((p) => p.id === 'free')!.maxActiveCases = 20;
    nextBundle.displayCopy.heroHeadline = 'Updated transparent student pricing from Admin Control';

    const saveDraft = await fetch(`${baseUrl}/api/v1/admin/pricing/draft`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer tok-platform-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bundle: nextBundle,
        reason: 'Stage Starter winter update in draft first',
      }),
    });
    expect(saveDraft.status).toBe(200);

    // Public pricing still reflects v1 before publish
    const beforePub = await fetch(`${baseUrl}/api/v1/pricing`);
    const beforeJson = (await beforePub.json()) as {
      catalogue: { version: number; plans: Array<{ id: string; pricing: { monthlyPriceInr: number } }> };
    };
    expect(beforeJson.catalogue.version).toBe(1);
    expect(beforeJson.catalogue.plans.find((p) => p.id === 'starter')?.pricing.monthlyPriceInr).toBe(49);

    // Publish draft live
    const publishRes = await fetch(`${baseUrl}/api/v1/admin/pricing/publish`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-platform-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bundle: nextBundle,
        reason: 'Publish v2 pricing and updated Free limit live',
      }),
    });
    expect(publishRes.status).toBe(200);

    // Public API + user entitlements immediately reflect v2!
    const afterPub = await fetch(`${baseUrl}/api/v1/pricing`);
    const afterJson = (await afterPub.json()) as {
      catalogue: {
        version: number;
        displayCopy: { heroHeadline: string };
        plans: Array<{ id: string; pricing: { monthlyPriceInr: number } }>;
      };
    };
    expect(afterJson.catalogue.version).toBe(2);
    expect(afterJson.catalogue.plans.find((p) => p.id === 'starter')?.pricing.monthlyPriceInr).toBe(59);
    expect(afterJson.catalogue.displayCopy.heroHeadline).toContain('Admin Control');

    const entRes = await fetch(`${baseUrl}/api/v1/entitlements`, {
      headers: { Authorization: 'Bearer tok-learner' },
    });
    const entJson = (await entRes.json()) as { limits: { maxActiveCases: number } };
    expect(entJson.limits.maxActiveCases).toBe(20);
  });

  it('completes Free -> WARD15 coupon checkout -> Invoice -> Cloud case upload -> Non-destructive Cancel/Downgrade lifecycle', async () => {
    // 1. Validate WARD15 coupon cleanly for Plus Monthly
    const couponCheck = await fetch(`${baseUrl}/api/v1/billing/coupons/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'WARD15', planTier: 'plus', interval: 'monthly' }),
    });
    expect(couponCheck.status).toBe(200);
    const couponJson = (await couponCheck.json()) as {
      valid: boolean;
      discountInr: number;
      quote: { totalPayableInr: number };
    };
    expect(couponJson.valid).toBe(true);
    expect(couponJson.discountInr).toBe(22);
    expect(couponJson.quote.totalPayableInr).toBe(150);

    // 2. Create checkout order + confirm via sandbox flow
    const orderRes = await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-learner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        planTier: 'plus',
        interval: 'monthly',
        couponCode: 'WARD15',
        cloudConsentGranted: true,
      }),
    });
    expect(orderRes.status).toBe(201);
    const { order } = (await orderRes.json()) as { order: { orderId: string } };

    const confirmRes = await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-learner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: order.orderId }),
    });
    expect(confirmRes.status).toBe(200);
    const confirmJson = (await confirmRes.json()) as {
      subscription: { planTier: string; status: string };
      transaction: unknown;
      invoice: unknown;
    };
    expect(confirmJson.subscription.planTier).toBe('plus');
    expect(PaymentTransactionRecordSchema.safeParse(confirmJson.transaction).success).toBe(true);
    expect(InvoiceRecordSchema.safeParse(confirmJson.invoice).success).toBe(true);

    // 3. Learner creates a cloud case under Plus entitlement
    const caseRes = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-learner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caseType: 'short',
        title: 'Stage 19 Cloud Sync Continuity Case',
      }),
    });
    expect(caseRes.status).toBe(201);

    // 4. Non-destructive immediate downgrade preserves reads & exports while blocking future uploads
    const cancelRes = await fetch(`${baseUrl}/api/v1/billing/subscription/cancel`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-learner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mode: 'immediate_downgrade' }),
    });
    expect(cancelRes.status).toBe(200);
    expect(((await cancelRes.json()) as { existingDataPreserved: boolean }).existingDataPreserved).toBe(true);

    const readAfter = await fetch(`${baseUrl}/api/v1/cases`, {
      headers: { Authorization: 'Bearer tok-learner' },
    });
    expect(readAfter.status).toBe(200);
    expect(((await readAfter.json()) as { cases: Array<{ title: string }> }).cases).toHaveLength(1);

    const exportAfter = await fetch(`${baseUrl}/api/v1/account/export`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tok-learner' },
    });
    expect(exportAfter.status).toBe(200);

    const uploadBlocked = await fetch(`${baseUrl}/api/v1/cases`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-learner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseType: 'quick', title: 'Blocked post-downgrade upload' }),
    });
    expect(uploadBlocked.status).toBe(403);
  });
});
