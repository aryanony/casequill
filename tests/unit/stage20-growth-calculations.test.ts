import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AFFILIATE_PROMO_ASSETS,
  AFFILIATE_TIER_METADATA,
  AMBASSADOR_LEVEL_METADATA,
  DEFAULT_GROWTH_CAMPAIGNS,
  DEFAULT_GROWTH_EXPERIMENTS,
  DEFAULT_REFERRAL_MILESTONES,
  GROWTH_ROLE_PERMISSIONS,
  buildGrowthShareUrls,
  calculateWalletRedemptionPaise,
  checkReferralQualificationEligibility,
  computeAffiliateCommissionPaise,
  computeNetCommissionablePaise,
  computeViralCoefficient,
  createDefaultGrowthProgrammeConfig,
  formatInrFromPaise,
  generateDeterministicReferralCode,
  resolveAttributionConflict,
  sanitizeShareMessageForClinicalPii,
} from '@casequill/config';
import {
  GrowthCampaignSchema,
  GrowthExperimentSchema,
  GrowthProgrammeConfigSchema,
  type ReferralAttributionRecord,
} from '@casequill/schemas';

const ROOT = path.resolve(__dirname, '../..');

describe('Stage 20 Unit — Growth Pure Calculations, PII Guard, Attribution & Gate 0 Zero-AI', () => {
  it('validates default growth config, campaigns, experiments, and milestone metadata against Zod schemas', () => {
    const config = createDefaultGrowthProgrammeConfig();
    expect(GrowthProgrammeConfigSchema.parse(config).version).toBe(1);
    expect(config.referrerRewardInrPaise).toBe(4900);
    expect(config.friendPreviewDays).toBe(7);
    expect(config.minimumPayoutInrPaise).toBe(50000);
    expect(DEFAULT_REFERRAL_MILESTONES.length).toBe(6);

    for (const c of DEFAULT_GROWTH_CAMPAIGNS) {
      expect(GrowthCampaignSchema.parse(c).status).toBe('active');
    }
    for (const e of DEFAULT_GROWTH_EXPERIMENTS) {
      expect(GrowthExperimentSchema.parse(e).experimentId).toBeTruthy();
    }

    expect(AFFILIATE_TIER_METADATA.standard_affiliate.defaultCommissionBps).toBe(2000);
    expect(AMBASSADOR_LEVEL_METADATA.regional_ambassador.benefitsSummary).toContain('no override');
    expect(AFFILIATE_PROMO_ASSETS.length).toBeGreaterThanOrEqual(4);
    expect(GROWTH_ROLE_PERMISSIONS.finance_operator).toContain('process_payouts');
    expect(GROWTH_ROLE_PERMISSIONS.referral_manager).not.toContain('process_payouts');
  });

  it('computes net commissionable paise, affiliate commissions, caps, and wallet deductions strictly in integer paise', () => {
    expect(formatInrFromPaise(4900)).toBe('₹49');
    expect(formatInrFromPaise(4950)).toBe('₹49.50');
    expect(formatInrFromPaise(0)).toBe('₹0');

    // Gross ₹1,769 (176900 paise) - 18% GST ₹269.85 (26985 paise) - ₹49 wallet credit (4900 paise) = 145015 paise
    const net = computeNetCommissionablePaise({
      grossCollectedInrPaise: 176900,
      taxInrPaise: 26985,
      walletCreditAppliedInrPaise: 4900,
      refundedInrPaise: 0,
    });
    expect(net).toBe(145015);
    expect(Number.isInteger(net)).toBe(true);

    // 20% commission = floor(145015 * 2000 / 10000) = 29003 paise
    const comm20 = computeAffiliateCommissionPaise({
      netCommissionableInrPaise: net,
      commissionBps: 2000,
      maxCommissionPerConversionInrPaise: 250000,
    });
    expect(comm20).toBe(29003);

    // Cap enforcement
    const capped = computeAffiliateCommissionPaise({
      netCommissionableInrPaise: 5_000_000,
      commissionBps: 2500,
      maxCommissionPerConversionInrPaise: 250000,
    });
    expect(capped).toBe(250000);

    // Negative inputs & full refund floor at 0
    expect(
      computeNetCommissionablePaise({
        grossCollectedInrPaise: 14900,
        taxInrPaise: 2273,
        refundedInrPaise: 14900,
      }),
    ).toBe(0);

    // Wallet redemption clamps cleanly
    expect(
      calculateWalletRedemptionPaise({
        availableWalletInrPaise: 9800,
        payableAmountInrPaise: 4900,
      }),
    ).toEqual({ appliedWalletInrPaise: 4900, remainingPayableInrPaise: 0 });
    expect(
      calculateWalletRedemptionPaise({
        availableWalletInrPaise: 4900,
        payableAmountInrPaise: 14900,
      }),
    ).toEqual({ appliedWalletInrPaise: 4900, remainingPayableInrPaise: 10000 });
  });

  it('computes viral coefficient K accurately without division-by-zero', () => {
    expect(
      computeViralCoefficient({
        invitationsSent: 0,
        activeUsersCount: 50,
        activatedReferredUsersCount: 0,
      }),
    ).toBe(0);
    expect(
      computeViralCoefficient({
        invitationsSent: 100,
        activeUsersCount: 50,
        activatedReferredUsersCount: 25,
      }),
    ).toBe(0.5); // (100/50) * (25/100) = 2 * 0.25 = 0.5
  });

  it('enforces attribution conflict policy & blocks self-referrals and overwriting qualified attributions', () => {
    const nowIso = '2026-04-15T10:00:00.000Z';

    const selfDecision = resolveAttributionConflict({
      existingAttribution: null,
      referredUserId: 'usr-1',
      candidateReferrerUserId: 'usr-1',
      candidateSourceChannel: 'referral',
      policy: 'referral_for_preview_affiliate_for_sale',
      nowIso,
    });
    expect(selfDecision.accepted).toBe(false);
    expect(selfDecision.action).toBe('reject_self_referral');

    const baseAttr: ReferralAttributionRecord = {
      attributionId: 'attr_1',
      referredUserHash: 'usr_abc',
      referrerUserHash: 'usr_ref',
      affiliateId: null,
      ambassadorId: null,
      codeUsed: 'CQ-FRIEND1',
      sourceChannel: 'referral',
      campaignId: null,
      status: 'preview_active',
      attributionReason: 'Initial',
      riskFlags: [],
      previewGrantedPlan: 'plus',
      previewExpiresAt: '2026-04-22T10:00:00.000Z',
      qualifiedPaidAmountInrPaise: 0,
      createdAt: '2026-04-10T10:00:00.000Z',
      qualifiedAt: null,
      expiresAt: '2026-05-10T10:00:00.000Z',
    };

    // Under default dual policy, affiliate sale upgrade works prior to conversion
    const affiliateUpgrade = resolveAttributionConflict({
      existingAttribution: baseAttr,
      referredUserId: 'usr-2',
      candidateReferrerUserId: 'usr-aff',
      candidateSourceChannel: 'affiliate',
      policy: 'referral_for_preview_affiliate_for_sale',
      nowIso,
    });
    expect(affiliateUpgrade.accepted).toBe(true);
    expect(affiliateUpgrade.action).toBe('upgrade_affiliate_attribution');

    // Under first_touch_preserved, preserve existing
    const firstTouch = resolveAttributionConflict({
      existingAttribution: baseAttr,
      referredUserId: 'usr-2',
      candidateReferrerUserId: 'usr-aff',
      candidateSourceChannel: 'affiliate',
      policy: 'first_touch_preserved',
      nowIso,
    });
    expect(firstTouch.accepted).toBe(false);

    // Qualified attribution is immutable
    const qualifiedRes = resolveAttributionConflict({
      existingAttribution: { ...baseAttr, status: 'qualified', qualifiedPaidAmountInrPaise: 14900 },
      referredUserId: 'usr-2',
      candidateReferrerUserId: 'usr-aff',
      candidateSourceChannel: 'affiliate',
      policy: 'referral_for_preview_affiliate_for_sale',
      nowIso,
    });
    expect(qualifiedRes.accepted).toBe(false);
    expect(qualifiedRes.action).toBe('preserve_existing');
  });

  it('enforces qualification rules (verification, activation, paid tier, 14-day review hold, monthly & wallet caps)', () => {
    const config = createDefaultGrowthProgrammeConfig();

    const unpaid = checkReferralQualificationEligibility({
      config,
      emailVerified: true,
      onboardingActivated: true,
      paidAmountInrPaise: 0,
      planTier: 'free',
      billingInterval: 'monthly',
      daysSincePayment: 0,
      monthlySettledCountForReferrer: 0,
      currentReferrerWalletBalancePaise: 0,
      hasFraudHoldFlags: false,
    });
    expect(unpaid.friendPreviewEligible).toBe(true);
    expect(unpaid.referrerWalletEligibleNow).toBe(false);

    const pendingHold = checkReferralQualificationEligibility({
      config,
      emailVerified: true,
      onboardingActivated: true,
      paidAmountInrPaise: 14900,
      planTier: 'plus',
      billingInterval: 'monthly',
      daysSincePayment: 5,
      monthlySettledCountForReferrer: 1,
      currentReferrerWalletBalancePaise: 4900,
      hasFraudHoldFlags: false,
    });
    expect(pendingHold.referrerWalletEligibleNow).toBe(false);
    expect(pendingHold.pendingReviewReason).toContain('14-day');

    const cleared = checkReferralQualificationEligibility({
      config,
      emailVerified: true,
      onboardingActivated: true,
      paidAmountInrPaise: 14900,
      planTier: 'plus',
      billingInterval: 'monthly',
      daysSincePayment: 14,
      monthlySettledCountForReferrer: 1,
      currentReferrerWalletBalancePaise: 4900,
      hasFraudHoldFlags: false,
    });
    expect(cleared.referrerWalletEligibleNow).toBe(true);
    expect(cleared.blockedReasons).toEqual([]);

    const capped = checkReferralQualificationEligibility({
      config,
      emailVerified: true,
      onboardingActivated: true,
      paidAmountInrPaise: 14900,
      planTier: 'plus',
      billingInterval: 'monthly',
      daysSincePayment: 14,
      monthlySettledCountForReferrer: config.monthlyReferralRewardCapCount,
      currentReferrerWalletBalancePaise: 0,
      hasFraudHoldFlags: false,
    });
    expect(capped.referrerWalletEligibleNow).toBe(false);
    expect(capped.blockedReasons.length).toBeGreaterThan(0);
  });

  it('blocks clinical PHI, UHID/MRN, phone numbers, and emails from share messages & builds clean opaque URLs', () => {
    const code1 = generateDeterministicReferralCode('user-medical-123');
    const code2 = generateDeterministicReferralCode('user-medical-123');
    expect(code1).toBe(code2);
    expect(code1).toMatch(/^CQ-[A-Z0-9]{6}$/);

    const dirty = sanitizeShareMessageForClinicalPii(
      'Check Ward Bed 4 Patient Name Ramesh UHID: 998123A call +91 9876543210 or mail doc@hospital.in',
    );
    expect(dirty.safe).toBe(false);
    expect(dirty.detectedReasons.length).toBeGreaterThanOrEqual(3);
    expect(dirty.sanitizedText).not.toContain('9876543210');
    expect(dirty.sanitizedText).not.toContain('doc@hospital.in');
    expect(dirty.sanitizedText).not.toContain('998123A');

    const shareUrls = buildGrowthShareUrls({
      baseOrigin: 'https://casequill.in',
      referralCode: code1,
      landingPath: '/referral-programme',
      campaignSlug: 'launch-peer-referral',
      customMessage: 'Patient Name: Suresh +919876543210 join here',
    });
    expect(shareUrls.referralUrl).toBe(
      `https://casequill.in/referral-programme?ref=${code1}&cmp=launch-peer-referral`,
    );
    expect(decodeURIComponent(shareUrls.whatsappUrl)).not.toContain('9876543210');
    expect(shareUrls.appDeepLinkUrl).toContain(`ref=${code1}`);
  });

  it('preserves Gate 0 Zero-AI discipline across every Stage 20 file', () => {
    const stage20Files = [
      'packages/config/src/growth.ts',
      'apps/api/src/growth-store.ts',
      'apps/site/src/components/GrowthPublicPages.tsx',
      'apps/app/src/lib/growth-store.ts',
      'apps/app/src/components/GrowthShareKit.tsx',
      'apps/app/src/features/ReferralsDashboardView.tsx',
      'apps/admin/src/AdminGrowthView.tsx',
    ];
    for (const rel of stage20Files) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(content).not.toContain('@google/genai');
      expect(content).not.toContain('ai.interactions');
    }
  });
});
