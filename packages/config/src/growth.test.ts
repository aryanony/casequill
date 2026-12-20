import test from 'node:test';
import assert from 'node:assert/strict';
import {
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
} from './growth.ts';

test('formatInrFromPaise formats exact integer paise cleanly', () => {
  assert.equal(formatInrFromPaise(4900), '₹49');
  assert.equal(formatInrFromPaise(50000), '₹500');
  assert.equal(formatInrFromPaise(4950), '₹49.50');
  assert.equal(formatInrFromPaise(-4900), '-₹49');
});

test('integer-paise commission excludes GST, refunds, and non-cash wallet credits', () => {
  const net = computeNetCommissionablePaise({
    grossCollectedInrPaise: 14900, // ₹149 Plus monthly total
    taxInrPaise: 2273, // ~18% GST portion excluded
    walletCreditAppliedInrPaise: 4900, // ₹49 wallet credit non-commissionable
    refundedInrPaise: 0,
  });
  assert.equal(net, 7727);

  const comm20 = computeAffiliateCommissionPaise({
    netCommissionableInrPaise: net,
    commissionBps: 2000, // 20%
    maxCommissionPerConversionInrPaise: 250000,
  });
  assert.equal(comm20, Math.floor((7727 * 2000) / 10000)); // 1545 paise = ₹15.45

  const capped = computeAffiliateCommissionPaise({
    netCommissionableInrPaise: 2_000_000,
    commissionBps: 2000,
    maxCommissionPerConversionInrPaise: 250_000,
  });
  assert.equal(capped, 250_000);
});

test('wallet redemption clamps safely to available credit and payable amount', () => {
  const r1 = calculateWalletRedemptionPaise({
    availableWalletInrPaise: 4900,
    payableAmountInrPaise: 14900,
  });
  assert.equal(r1.appliedWalletInrPaise, 4900);
  assert.equal(r1.remainingPayableInrPaise, 10000);

  const r2 = calculateWalletRedemptionPaise({
    availableWalletInrPaise: 20000,
    payableAmountInrPaise: 14900,
  });
  assert.equal(r2.appliedWalletInrPaise, 14900);
  assert.equal(r2.remainingPayableInrPaise, 0);
});

test('viral coefficient follows invites-per-active * invite-to-activated conversion rate', () => {
  // 200 invites from 100 active users (avg 2) * 25% activation (50/200) = 0.5
  assert.equal(
    computeViralCoefficient({
      invitationsSent: 200,
      activeUsersCount: 100,
      activatedReferredUsersCount: 50,
    }),
    0.5,
  );
  assert.equal(
    computeViralCoefficient({
      invitationsSent: 0,
      activeUsersCount: 100,
      activatedReferredUsersCount: 0,
    }),
    0,
  );
});

test('attribution conflict resolution blocks self-referrals and protects qualified attributions', () => {
  const selfAttempt = resolveAttributionConflict({
    existingAttribution: null,
    referredUserId: 'usr-1',
    candidateReferrerUserId: 'usr-1',
    candidateSourceChannel: 'referral',
    policy: 'referral_for_preview_affiliate_for_sale',
    nowIso: '2026-04-10T00:00:00.000Z',
  });
  assert.equal(selfAttempt.accepted, false);
  assert.equal(selfAttempt.action, 'reject_self_referral');

  const qualifiedProtected = resolveAttributionConflict({
    existingAttribution: {
      attributionId: 'attr-1',
      referredUserHash: 'usr_a',
      referrerUserHash: 'usr_b',
      affiliateId: null,
      ambassadorId: null,
      codeUsed: 'CQ-PEER11',
      sourceChannel: 'referral',
      campaignId: null,
      status: 'qualified',
      attributionReason: 'Settled',
      riskFlags: [],
      previewGrantedPlan: 'plus',
      previewExpiresAt: '2026-04-17T00:00:00.000Z',
      qualifiedPaidAmountInrPaise: 14900,
      createdAt: '2026-04-01T00:00:00.000Z',
      qualifiedAt: '2026-04-02T00:00:00.000Z',
      expiresAt: '2026-05-01T00:00:00.000Z',
    },
    referredUserId: 'usr-a',
    candidateReferrerUserId: 'usr-c',
    candidateSourceChannel: 'affiliate',
    policy: 'referral_for_preview_affiliate_for_sale',
    nowIso: '2026-04-10T00:00:00.000Z',
  });
  assert.equal(qualifiedProtected.accepted, false);
  assert.equal(qualifiedProtected.action, 'preserve_existing');
});

test('referral qualification enforces email verification, paid status, review hold, and monthly cap', () => {
  const cfg = createDefaultGrowthProgrammeConfig();

  const holdCase = checkReferralQualificationEligibility({
    config: cfg,
    emailVerified: true,
    onboardingActivated: true,
    paidAmountInrPaise: 14900,
    planTier: 'plus',
    billingInterval: 'monthly',
    daysSincePayment: 3,
    monthlySettledCountForReferrer: 2,
    currentReferrerWalletBalancePaise: 4900,
    hasFraudHoldFlags: false,
  });
  assert.equal(holdCase.friendPreviewEligible, true);
  assert.equal(holdCase.referrerWalletEligibleNow, false);
  assert.ok(holdCase.pendingReviewReason?.includes('14-day'));

  const readyCase = checkReferralQualificationEligibility({
    config: cfg,
    emailVerified: true,
    onboardingActivated: true,
    paidAmountInrPaise: 14900,
    planTier: 'plus',
    billingInterval: 'monthly',
    daysSincePayment: 14,
    monthlySettledCountForReferrer: 2,
    currentReferrerWalletBalancePaise: 4900,
    hasFraudHoldFlags: false,
  });
  assert.equal(readyCase.referrerWalletEligibleNow, true);

  const cappedCase = checkReferralQualificationEligibility({
    config: cfg,
    emailVerified: true,
    onboardingActivated: true,
    paidAmountInrPaise: 14900,
    planTier: 'plus',
    billingInterval: 'monthly',
    daysSincePayment: 15,
    monthlySettledCountForReferrer: 20,
    currentReferrerWalletBalancePaise: 4900,
    hasFraudHoldFlags: false,
  });
  assert.equal(cappedCase.referrerWalletEligibleNow, false);
  assert.ok(cappedCase.blockedReasons.some((r) => r.includes('Monthly reward cap')));
});

test('PII sanitizer scrubs patient identifiers and share URLs contain zero usernames or PHI', () => {
  const dirty = sanitizeShareMessageForClinicalPii(
    'Patient name Ramesh UHID: HOSP99881 phone 9876543210 join CaseQuill',
  );
  assert.equal(dirty.safe, false);
  assert.ok(!dirty.sanitizedText.includes('9876543210'));
  assert.ok(!dirty.sanitizedText.includes('HOSP99881'));

  const code = generateDeterministicReferralCode('aryan@example.com');
  assert.match(code, /^CQ-[A-Z0-9]{6}$/);
  assert.ok(!code.toLowerCase().includes('aryan'));

  const urls = buildGrowthShareUrls({
    baseOrigin: 'https://casequill.in',
    referralCode: code,
    campaignSlug: 'launch-peer-referral',
  });
  assert.ok(urls.referralUrl.startsWith('https://casequill.in/referral-programme?ref=CQ-'));
  assert.ok(!urls.whatsappUrl.toLowerCase().includes('aryan'));
});
