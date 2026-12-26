import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';

const USERS: Record<string, AuthPrincipal> = {
  'tok-peer-inviter': { userId: 's20-int-inviter', role: 'student', displayName: 'Inviter Priya' },
  'tok-friend-1': { userId: 's20-int-friend-1', role: 'student', displayName: 'Friend One' },
  'tok-friend-2': { userId: 's20-int-friend-2', role: 'intern', displayName: 'Friend Two' },
  'tok-creator-partner': {
    userId: 's20-int-creator',
    role: 'doctor',
    displayName: 'Creator Channel',
  },
  'tok-coupon-buyer-1': {
    userId: 's20-int-buyer-1',
    role: 'student',
    displayName: 'Coupon Buyer 1',
  },
  'tok-coupon-buyer-2': {
    userId: 's20-int-buyer-2',
    role: 'postgraduate',
    displayName: 'Coupon Buyer 2',
  },
  'tok-coupon-buyer-3': {
    userId: 's20-int-buyer-3',
    role: 'student',
    displayName: 'Coupon Buyer 3',
  },
};

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-admin-owner': {
    userId: 'adm-s20-int-owner',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    growthRole: 'super_administrator',
    mfaVerified: true,
    sessionId: 'sess-s20-int-1',
  },
};

describe('Stage 20 Integration — Complete Referral Funnel, Wallet Redemption, Affiliate Coupon & Manual Payout Lifecycle', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const created = createCaseQuillApiApp({
      verifyToken: (tok) => USERS[tok] ?? null,
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
      defaultPlanTier: 'free',
      rateLimitMax: 500,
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

  it('executes full Student Referral lifecycle: invite link -> 7-day Plus preview -> checkout -> hold vs unlock -> wallet redemption', async () => {
    // 1. Inviter gets opaque referral code & logs anonymous click
    const invDash1 = await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
      headers: { Authorization: 'Bearer tok-peer-inviter' },
    });
    expect(invDash1.status).toBe(200);
    const invJson1 = (await invDash1.json()) as { referralCode: string };
    const refCode = invJson1.referralCode;

    const clickRes = await fetch(`${baseUrl}/api/v1/growth/click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: refCode, campaignSlug: 'launch-peer-referral' }),
    });
    expect(clickRes.status).toBe(202);

    // 2. Friend 1 claims code and receives non-auto-converting 7-day Plus preview
    const claim1 = await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-friend-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: refCode, campaignSlug: 'launch-peer-referral' }),
    });
    expect(claim1.status).toBe(201);
    const claim1Json = (await claim1.json()) as { previewGranted: boolean };
    expect(claim1Json.previewGranted).toBe(true);

    const entFriend1 = (await (
      await fetch(`${baseUrl}/api/v1/entitlements`, {
        headers: { Authorization: 'Bearer tok-friend-1' },
      })
    ).json()) as {
      account: { planTier: string; previewExpiresAt: string | null };
      limits: { maxActiveCases: number };
    };
    expect(entFriend1.account.planTier).toBe('plus');
    expect(entFriend1.limits.maxActiveCases).toBe(1000);
    expect(entFriend1.account.previewExpiresAt).toBeTruthy();

    // 3. Friend 1 upgrades inside 14-day review hold (days elapsed = 0) -> pending ₹49 wallet credit
    const order1 = (await (
      await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-friend-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: 'starter',
          interval: 'monthly',
          cloudConsentGranted: true,
        }),
      })
    ).json()) as { order: { orderId: string } };

    const confirm1 = await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-friend-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: order1.order.orderId, simulateDaysElapsed: 0 }),
    });
    expect(confirm1.status).toBe(200);

    const invDashPending = (await (
      await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
        headers: { Authorization: 'Bearer tok-peer-inviter' },
      })
    ).json()) as {
      stats: { pendingWalletInrPaise: number; availableWalletInrPaise: number };
    };
    expect(invDashPending.stats.pendingWalletInrPaise).toBe(4900);
    expect(invDashPending.stats.availableWalletInrPaise).toBe(0);

    // 4. Friend 2 joins with same code and clears 14-day refund hold -> available ₹49 wallet credit!
    await fetch(`${baseUrl}/api/v1/growth/claim-referral`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-friend-2',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: refCode }),
    });

    const order2 = (await (
      await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-friend-2',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: 'plus',
          interval: 'monthly',
          cloudConsentGranted: true,
        }),
      })
    ).json()) as { order: { orderId: string } };

    await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-friend-2',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: order2.order.orderId, simulateDaysElapsed: 15 }),
    });

    const invDashUnlocked = (await (
      await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
        headers: { Authorization: 'Bearer tok-peer-inviter' },
      })
    ).json()) as {
      stats: { availableWalletInrPaise: number; qualifiedReferrals: number };
      milestones: Array<{ threshold: number; unlocked: boolean }>;
    };
    expect(invDashUnlocked.stats.availableWalletInrPaise).toBe(4900);
    expect(invDashUnlocked.stats.qualifiedReferrals).toBe(1);
    expect(invDashUnlocked.milestones.find((m) => m.threshold === 1)?.unlocked).toBe(true);

    // 5. Inviter applies ₹49 wallet credit during their own checkout -> order reduces & wallet debited to ₹0
    const invOrderRes = await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-peer-inviter',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        planTier: 'plus',
        interval: 'monthly',
        cloudConsentGranted: true,
        useWalletCredit: true,
      }),
    });
    expect(invOrderRes.status).toBe(201);
    const invOrderJson = (await invOrderRes.json()) as {
      order: { orderId: string; walletCreditAppliedPaise: number; quote: { totalPayableInr: number } };
    };
    expect(invOrderJson.order.walletCreditAppliedPaise).toBe(4900);
    expect(invOrderJson.order.quote.totalPayableInr).toBeLessThan(149);

    await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-peer-inviter',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: invOrderJson.order.orderId }),
    });

    const invDashAfterRedeem = (await (
      await fetch(`${baseUrl}/api/v1/growth/dashboard`, {
        headers: { Authorization: 'Bearer tok-peer-inviter' },
      })
    ).json()) as { stats: { availableWalletInrPaise: number } };
    expect(invDashAfterRedeem.stats.availableWalletInrPaise).toBe(0);
  });

  it('executes Affiliate application -> Admin approval & coupon binding -> net ex-GST commission -> ₹500 threshold payout & dynamic config sync', async () => {
    // 1. Creator applies as Affiliate
    const applyRes = await fetch(`${baseUrl}/api/v1/growth/affiliate/apply`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-creator-partner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        displayName: 'Dr. Kavya MedEd',
        channelName: 'WardRounds India',
        channelType: 'youtube',
        channelUrl: 'https://youtube.com/@wardroundsindia',
        tier: 'standard_affiliate',
        requestedCouponCode: 'WARDKAVYA',
        disclosureAccepted: true,
      }),
    });
    expect(applyRes.status).toBe(201);
    const affId = ((await applyRes.json()) as { affiliate: { affiliateId: string } }).affiliate
      .affiliateId;

    // 2. Admin approves & binds personal coupon WARDKAVYA into shared coupons store at 20% commission
    const reviewRes = await fetch(`${baseUrl}/api/v1/admin/growth/affiliates/${affId}/review`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-admin-owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        decision: 'approved',
        tier: 'standard_affiliate',
        commissionBps: 2000,
        personalCouponCode: 'WARDKAVYA',
        payoutMethodVerified: true,
        payoutMethodType: 'upi',
        payoutHandleMasked: 'ka***@okhdfcbank',
        reason: 'Verified creator channel with disclosure compliance',
      }),
    });
    expect(reviewRes.status).toBe(200);

    // 3. Shared coupon validator immediately recognises WARDKAVYA
    const couponCheck = await fetch(`${baseUrl}/api/v1/billing/coupons/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'WARDKAVYA',
        planTier: 'plus',
        interval: 'monthly',
      }),
    });
    expect(couponCheck.status).toBe(200);
    expect(((await couponCheck.json()) as { valid: boolean }).valid).toBe(true);

    // 4. Buyer 1 converts via coupon on Starter monthly (commission < ₹500 threshold)
    const ordSmall = (await (
      await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-coupon-buyer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: 'starter',
          interval: 'monthly',
          couponCode: 'WARDKAVYA',
          cloudConsentGranted: true,
        }),
      })
    ).json()) as { order: { orderId: string } };
    await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-coupon-buyer-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: ordSmall.order.orderId, simulateDaysElapsed: 15 }),
    });

    // Payout below ₹500 threshold fails cleanly with 400 PAYOUT_BELOW_THRESHOLD
    const smallPayout = await fetch(`${baseUrl}/api/v1/admin/growth/payouts`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-admin-owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        affiliateId: affId,
        periodLabel: '2026-04',
        payoutMethod: 'upi',
        destinationMasked: 'ka***@okhdfcbank',
        reason: 'Verify minimum payout threshold block',
      }),
    });
    expect(smallPayout.status).toBe(400);
    expect(((await smallPayout.json()) as { error: { code: string } }).error.code).toBe(
      'PAYOUT_BELOW_THRESHOLD',
    );

    // 5. Buyer 2 & Buyer 3 buy Plus Yearly with WARDKAVYA -> pushes affiliate commission well above ₹500
    for (const buyerTok of ['tok-coupon-buyer-2', 'tok-coupon-buyer-3']) {
      const ordBig = (await (
        await fetch(`${baseUrl}/api/v1/billing/checkout/order`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${buyerTok}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            planTier: 'plus',
            interval: 'yearly',
            couponCode: 'WARDKAVYA',
            cloudConsentGranted: true,
          }),
        })
      ).json()) as { order: { orderId: string } };
      await fetch(`${baseUrl}/api/v1/billing/checkout/sandbox-confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${buyerTok}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId: ordBig.order.orderId, simulateDaysElapsed: 15 }),
      });
    }

    const affMe = (await (
      await fetch(`${baseUrl}/api/v1/growth/affiliate/me`, {
        headers: { Authorization: 'Bearer tok-creator-partner' },
      })
    ).json()) as {
      enrolled: boolean;
      dashboard: {
        analytics: {
          approvedCommissionInrPaise: number;
          eligibleForNextPayout: boolean;
        };
      };
    };
    expect(affMe.enrolled).toBe(true);
    expect(affMe.dashboard.analytics.approvedCommissionInrPaise).toBeGreaterThanOrEqual(50000);
    expect(affMe.dashboard.analytics.eligibleForNextPayout).toBe(true);

    // Manual payout batch now succeeds!
    const payoutRes = await fetch(`${baseUrl}/api/v1/admin/growth/payouts`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer tok-admin-owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        affiliateId: affId,
        periodLabel: '2026-04',
        payoutMethod: 'upi',
        destinationMasked: 'ka***@okhdfcbank',
        markPaidImmediately: true,
        reason: 'Monthly reviewed affiliate settlement batch',
      }),
    });
    expect(payoutRes.status).toBe(201);
    const payoutJson = (await payoutRes.json()) as {
      payout: { statementNumber: string; status: string; totalInrPaise: number };
    };
    expect(payoutJson.payout.statementNumber).toMatch(/^CQ-PAY-/);
    expect(payoutJson.payout.status).toBe('paid');
    expect(payoutJson.payout.totalInrPaise).toBeGreaterThanOrEqual(50000);

    // 6. Admin updates Growth config -> public-config immediately reflects updated rules
    const overview = (await (
      await fetch(`${baseUrl}/api/v1/admin/growth/overview`, {
        headers: { Authorization: 'Bearer tok-admin-owner' },
      })
    ).json()) as { config: Record<string, unknown> };

    const updateCfg = await fetch(`${baseUrl}/api/v1/admin/growth/config`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer tok-admin-owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        config: {
          ...overview.config,
          friendPreviewDays: 10,
          referrerRewardInrPaise: 7500,
        },
        reason: 'Semester kickoff promotion update',
      }),
    });
    expect(updateCfg.status).toBe(200);

    const pubAfter = (await (await fetch(`${baseUrl}/api/v1/growth/public-config`)).json()) as {
      config: { friendPreviewDays: number; referrerRewardInrPaise: number };
    };
    expect(pubAfter.config.friendPreviewDays).toBe(10);
    expect(pubAfter.config.referrerRewardInrPaise).toBe(7500);
  });
});
