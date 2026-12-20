/**
 * CaseQuill Viral Growth, Student Referral, Affiliate & Campus Ambassador Engine (Stage 20).
 *
 * Pure deterministic configuration, integer-paise monetary calculations,
 * attribution conflict resolution, anti-fraud & PII sanitization helpers.
 *
 * STRICT INVARIANTS:
 * - Zero floating-point arithmetic for INR paise commissions, wallet credits, or payouts.
 * - Zero patient identifiers, usernames, or private clinical documentation inside URLs or share messages.
 * - Wallet credits are promotional non-withdrawable CaseQuill subscription credits unless explicitly approved by counsel.
 * - Affiliates and Campus Ambassadors earn strictly on eligible net collected subscription revenue (excluding GST, refunds, wallet credits).
 * - Zero multi-level recruitment commissions (no MLM / pyramid payouts).
 * - Gate 0 Zero-AI intact.
 */

import type {
  AffiliateTier,
  AmbassadorLevel,
  AttributionConflictPolicy,
  BillingInterval,
  GrowthCampaign,
  GrowthExperiment,
  GrowthProgrammeConfig,
  PlanTier,
  ReferralAttributionRecord,
  ReferralMilestoneRule,
} from '@casequill/schemas';

export type GrowthAdminPermission =
  | 'view_growth_analytics'
  | 'manage_referral_rules'
  | 'review_flagged_referrals'
  | 'manage_affiliates'
  | 'manage_commissions'
  | 'process_payouts'
  | 'manage_ambassadors'
  | 'issue_ambassador_certificates'
  | 'manage_campaigns'
  | 'adjust_wallet_ledger'
  | 'manage_experiments';

export type GrowthOperatorRole =
  | 'growth_manager'
  | 'referral_manager'
  | 'affiliate_manager'
  | 'finance_operator'
  | 'super_administrator';

export const GROWTH_ROLE_PERMISSIONS: Readonly<
  Record<GrowthOperatorRole, ReadonlyArray<GrowthAdminPermission>>
> = {
  growth_manager: [
    'view_growth_analytics',
    'manage_referral_rules',
    'review_flagged_referrals',
    'manage_affiliates',
    'manage_ambassadors',
    'issue_ambassador_certificates',
    'manage_campaigns',
    'manage_experiments',
  ],
  referral_manager: [
    'view_growth_analytics',
    'manage_referral_rules',
    'review_flagged_referrals',
    'manage_campaigns',
  ],
  affiliate_manager: [
    'view_growth_analytics',
    'manage_affiliates',
    'manage_ambassadors',
    'issue_ambassador_certificates',
    'manage_campaigns',
  ],
  finance_operator: [
    'view_growth_analytics',
    'manage_commissions',
    'process_payouts',
    'adjust_wallet_ledger',
    'review_flagged_referrals',
  ],
  super_administrator: [
    'view_growth_analytics',
    'manage_referral_rules',
    'review_flagged_referrals',
    'manage_affiliates',
    'manage_commissions',
    'process_payouts',
    'manage_ambassadors',
    'issue_ambassador_certificates',
    'manage_campaigns',
    'adjust_wallet_ledger',
    'manage_experiments',
  ],
};

export const DEFAULT_REFERRAL_MILESTONES: ReadonlyArray<ReferralMilestoneRule> = [
  {
    threshold: 1,
    title: 'First Peer Inviter',
    badgeCode: 'PEER_STARTER',
    bonusPreviewDays: 0,
    bonusWalletInrPaise: 0,
    campusRecognitionLabel: 'First Qualified Batch Referral',
    earlyAccessEnabled: false,
    active: true,
  },
  {
    threshold: 3,
    title: 'Ward Study Circle',
    badgeCode: 'WARD_CIRCLE_3',
    bonusPreviewDays: 7,
    bonusWalletInrPaise: 2_500, // ₹25 milestone bonus credit
    campusRecognitionLabel: null,
    earlyAccessEnabled: false,
    active: true,
  },
  {
    threshold: 5,
    title: 'Batch Connector',
    badgeCode: 'BATCH_CONNECTOR_5',
    bonusPreviewDays: 14,
    bonusWalletInrPaise: 5_000, // ₹50 milestone bonus credit
    campusRecognitionLabel: 'Recognised Batch Contributor',
    earlyAccessEnabled: true,
    active: true,
  },
  {
    threshold: 10,
    title: 'Clinical Peer Advocate',
    badgeCode: 'CLINICAL_ADVOCATE_10',
    bonusPreviewDays: 21,
    bonusWalletInrPaise: 10_000, // ₹100 milestone bonus credit
    campusRecognitionLabel: 'Campus Contributor Spotlight Eligible',
    earlyAccessEnabled: true,
    active: true,
  },
  {
    threshold: 25,
    title: 'College Community Builder',
    badgeCode: 'COLLEGE_BUILDER_25',
    bonusPreviewDays: 30,
    bonusWalletInrPaise: 25_000, // ₹250 milestone bonus credit
    campusRecognitionLabel: 'Priority Campus Ambassador Fast-Track',
    earlyAccessEnabled: true,
    active: true,
  },
  {
    threshold: 50,
    title: 'Senior Medical Network Lead',
    badgeCode: 'NETWORK_LEAD_50',
    bonusPreviewDays: 45,
    bonusWalletInrPaise: 50_000, // ₹500 milestone bonus credit
    campusRecognitionLabel: 'Eligible for Approved Partner Track Review',
    earlyAccessEnabled: true,
    active: true,
  },
];

export function createDefaultGrowthProgrammeConfig(): GrowthProgrammeConfig {
  return {
    version: 1,
    referralProgrammeEnabled: true,
    affiliateProgrammeEnabled: true,
    ambassadorProgrammeEnabled: true,
    friendPreviewDays: 7,
    friendPreviewPlanTier: 'plus',
    referrerRewardInrPaise: 4_900, // ₹49 non-withdrawable CaseQuill subscription wallet credit
    requireEmailVerification: true,
    requireActivationBeforeReward: true,
    requireFirstPaidForWalletReward: true,
    refundReviewHoldDays: 14,
    monthlyReferralRewardCapCount: 20,
    maxWalletBalanceInrPaise: 500_000, // ₹5,000 cap
    walletCreditExpiryDays: 180,
    referralAttributionWindowDays: 30,
    affiliateAttributionWindowDays: 30,
    attributionConflictPolicy: 'referral_for_preview_affiliate_for_sale',
    defaultCommissionBpsByTier: {
      campus_ambassador: 1500, // 15.00%
      standard_affiliate: 2000, // 20.00%
      approved_creator_partner: 2500, // 25.00% editable custom agreement
      institutional_partner: 2000, // custom negotiated in individual agreement
    },
    defaultCommissionDurationMonths: 6,
    minimumPayoutInrPaise: 50_000, // ₹500 minimum payout threshold
    payoutCycleLabel: 'Monthly review (1st–7th working days)',
    maxCommissionPerConversionInrPaise: 250_000, // ₹2,500 safety cap per transaction
    eligibleCommissionPlans: ['starter', 'plus', 'pro'],
    eligibleCommissionIntervals: ['monthly', 'yearly'],
    autoPayoutsEnabled: false,
    programmeBudgetCapInrPaise: 100_000_000, // ₹10,00,000 governance ceiling
    milestones: DEFAULT_REFERRAL_MILESTONES.map((m) => ({ ...m })),
    updatedAt: '2026-04-01T00:00:00.000Z',
    updatedByHash: 'sys_default',
  };
}

export const AFFILIATE_TIER_METADATA: Readonly<
  Record<
    AffiliateTier,
    {
      label: string;
      suggestedRewardSummary: string;
      defaultCommissionBps: number;
      defaultDurationMonths: number;
      notes: string;
    }
  >
> = {
  campus_ambassador: {
    label: 'Campus Ambassador',
    suggestedRewardSummary: '15% net commission for 6 months (editable)',
    defaultCommissionBps: 1500,
    defaultDurationMonths: 6,
    notes: 'MBBS students, CRRIs, and student club leads organising voluntary campus workshops.',
  },
  standard_affiliate: {
    label: 'Standard Affiliate',
    suggestedRewardSummary: '20% net commission for first 6 months (editable)',
    defaultCommissionBps: 2000,
    defaultDurationMonths: 6,
    notes: 'Medical educators, MBBS study creators, and community moderators.',
  },
  approved_creator_partner: {
    label: 'Approved Creator Partner',
    suggestedRewardSummary: 'Custom negotiated rate & co-branded educational assets',
    defaultCommissionBps: 2500,
    defaultDurationMonths: 6,
    notes: 'Established medical YouTube channels, newsletters, and exam-prep educators.',
  },
  institutional_partner: {
    label: 'Institutional Partner',
    suggestedRewardSummary: 'Individually approved institutional agreement',
    defaultCommissionBps: 2000,
    defaultDurationMonths: 12,
    notes: 'Medical student associations and recognised education organisations (subject to formal approval).',
  },
};

export const AMBASSADOR_LEVEL_METADATA: Readonly<
  Record<
    AmbassadorLevel,
    {
      label: string;
      progressionCriteria: string;
      benefitsSummary: string;
    }
  >
> = {
  campus_representative: {
    label: 'Campus Representative',
    progressionCriteria: 'Verified MBBS/CRRI status, compliance pledge accepted, and onboarding walkthrough completed.',
    benefitsSummary: 'Official referral kit, 15% eligible commission, and campus Q&A materials.',
  },
  campus_ambassador: {
    label: 'Campus Ambassador',
    progressionCriteria: 'At least 1 voluntary educational demo + 3 verified activated learners + zero spam complaints.',
    benefitsSummary: 'Verified Campus Ambassador certificate eligibility + Plus plan access credit + feedback channel.',
  },
  senior_campus_ambassador: {
    label: 'Senior Campus Ambassador',
    progressionCriteria: 'Consistent ethical campus onboarding across a semester + 10 qualified learners + peer feedback sessions.',
    benefitsSummary: 'Letter of recognition, early feature preview, and priority support during college drives.',
  },
  regional_ambassador: {
    label: 'Regional Ambassador',
    progressionCriteria: 'Multi-college academic mentoring and editorial template feedback across regional student groups (strictly zero MLM recruitment commissions).',
    benefitsSummary: 'Custom partner terms & regional academic workshop support — no override on other ambassadors.',
  },
};

export interface ShareMessageTemplate {
  id: 'batchmates' | 'juniors' | 'communities';
  audienceLabel: string;
  title: string;
  bodyWithPlaceholder: string;
}

export const DEFAULT_SHARE_TEMPLATES: ReadonlyArray<ShareMessageTemplate> = [
  {
    id: 'batchmates',
    audienceLabel: 'Batchmates',
    title: 'For ward & clinical posting batchmates',
    bodyWithPlaceholder:
      "Hey! I've started using CaseQuill to organise clinical case documentation and prepare case presentations. Have a look — you can start free and explore it yourself: {{LINK}}",
  },
  {
    id: 'juniors',
    audienceLabel: 'Juniors & Interns',
    title: 'For MBBS juniors & incoming CRRI interns',
    bodyWithPlaceholder:
      'Sharing a useful clinical learning workspace for MBBS students and interns. CaseQuill helps organise case notes, identify missing information and prepare structured presentations. Explore it here: {{LINK}}',
  },
  {
    id: 'communities',
    audienceLabel: 'Medical Communities',
    title: 'For approved student study groups (respect group rules)',
    bodyWithPlaceholder:
      'Introducing CaseQuill — a clinical documentation and learning workspace for medical students. It supports structured case capture, organisation, presentation preparation and export. Explore the free plan: {{LINK}}',
  },
];

export interface PromoAssetTemplate {
  id: string;
  category: 'story_card' | 'poster' | 'campus_qr' | 'video_script' | 'caption';
  title: string;
  dimensionsOrFormat: string;
  summary: string;
  copyText: string;
}

export const AFFILIATE_PROMO_ASSETS: ReadonlyArray<PromoAssetTemplate> = [
  {
    id: 'asset_story_9x16',
    category: 'story_card',
    title: 'Instagram / WhatsApp Status Story Card',
    dimensionsOrFormat: '1080 x 1920 PNG/SVG',
    summary: 'Clean Deep Clinical Teal vertical story card with zero clinical jargon or fabricated guarantees.',
    copyText:
      'Organise General Medicine Long & Short Cases cleanly offline — 9 explicit clinical certainty states + Case Sheet & ISBAR preview. Start free on CaseQuill.',
  },
  {
    id: 'asset_poster_campus',
    category: 'campus_qr',
    title: 'Medical College Hostel / Study Room QR Poster',
    dimensionsOrFormat: 'A4 Print-Ready SVG/PNG',
    summary: 'Pin only on authorised student notice boards or share in permitted study groups.',
    copyText:
      'Offline Clinical Documentation Practice for MBBS & CRRI Wards. Scan to try synthetic practice cases and a 7-day Plus preview (no card required).',
  },
  {
    id: 'asset_script_60s',
    category: 'video_script',
    title: '60-Second Educator Demo Reel / YouTube Short Script',
    dimensionsOrFormat: 'Spoken Outline (~135 words)',
    summary: 'Honest workflow walkthrough avoiding unsupported clinical/diagnostic claims.',
    copyText:
      '[0–10s] Hook: Leaving a finding blank in a ward case sheet shouldn’t look like "normal". [10–35s] Show synthetic Medicine Long Case CQ-SYN1-M offline, mark Negative vs Not Examined explicitly, and open Readiness gaps. [35–50s] Switch to deterministic Case Sheet and 7-minute Viva cue timer. [50–60s] Disclosure: Link in bio/description is an affiliate referral link; Free plan works offline forever and never requires a card.',
  },
  {
    id: 'asset_caption_disclosure',
    category: 'caption',
    title: 'Disclosure-Compliant Social Caption Template',
    dimensionsOrFormat: 'Instagram / YouTube / Telegram Caption',
    summary: 'Includes mandatory Indian advertising transparency disclosure.',
    copyText:
      'Organising ward postings with structured history & examination states using CaseQuill (educational practice tool — always follow hospital protocol for patient records). #MBBS #ClinicalPostings #MedicalStudentIndia [Partner Disclosure: I may earn a commission if you choose a paid CaseQuill plan via my link, at no extra cost to you.]',
  },
];

export const DEFAULT_GROWTH_CAMPAIGNS: ReadonlyArray<GrowthCampaign> = [
  {
    id: 'cmp_launch_referral',
    slug: 'launch-peer-referral',
    name: 'Launch Peer Referral Campaign',
    description:
      'Invited peers receive a 7-day Plus preview (no card required). Referrers earn ₹49 CaseQuill wallet credit after friend activation & first paid verification.',
    campaignType: 'launch_referral',
    audience: 'Verified MBBS Students & Interns',
    targetInstitution: null,
    startAt: '2026-04-01T00:00:00.000Z',
    endAt: null,
    rewardType: 'wallet_credit_paise',
    rewardValue: 4_900,
    budgetInrPaise: 25_000_000,
    spentInrPaise: 0,
    maxRewards: 5_000,
    issuedRewardsCount: 0,
    eligiblePlans: ['starter', 'plus', 'pro'],
    linkedCouponCode: null,
    status: 'active',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'cmp_semester_start',
    slug: 'clinical-posting-semester-start',
    name: 'Clinical Posting Starter Campaign',
    description:
      'Batch-level ethical sharing at clinical posting orientation with structured synthetic demo links and offline PWA guides.',
    campaignType: 'semester_start',
    audience: '3rd & Final Year MBBS Clinical Batches',
    targetInstitution: null,
    startAt: '2026-04-01T00:00:00.000Z',
    endAt: '2026-10-31T23:59:59.000Z',
    rewardType: 'plus_preview_days',
    rewardValue: 7,
    budgetInrPaise: 10_000_000,
    spentInrPaise: 0,
    maxRewards: 2_500,
    issuedRewardsCount: 0,
    eligiblePlans: ['plus', 'pro'],
    linkedCouponCode: 'MBBSLAUNCH',
    status: 'active',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'cmp_campus_ambassador',
    slug: 'campus-ambassador-cohort-1',
    name: 'Medical College Ambassador Cohort',
    description:
      'Approved student representatives organising voluntary bedside workflow walkthroughs across Indian medical colleges.',
    campaignType: 'campus_ambassador',
    audience: 'Medical College Representatives & CRRIs',
    targetInstitution: null,
    startAt: '2026-04-01T00:00:00.000Z',
    endAt: null,
    rewardType: 'affiliate_bonus_bps',
    rewardValue: 1500,
    budgetInrPaise: 15_000_000,
    spentInrPaise: 0,
    maxRewards: 1_500,
    issuedRewardsCount: 0,
    eligiblePlans: ['starter', 'plus', 'pro'],
    linkedCouponCode: null,
    status: 'active',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
];

export const DEFAULT_GROWTH_EXPERIMENTS: ReadonlyArray<GrowthExperiment> = [
  {
    experimentId: 'exp_cta_placement_v1',
    name: 'Post-Case-Export Referral CTA vs Sidebar Entry',
    hypothesis:
      'Surfacing a subtle non-intrusive peer invite link right after a successful Case Sheet export yields higher genuine invites without interrupting ward capture.',
    principalVariable: 'referral_cta_placement',
    audience: 'Active MBBS learners with >= 1 completed Case Sheet export',
    primaryMetric: 'Referral invitation rate (% exporting users generating link)',
    controlLabel: 'Sidebar Referrals Tab Only',
    variantLabel: 'Sidebar + Subtle Post-Export Card',
    evaluationWindowDays: 21,
    status: 'running',
    controlExposures: 0,
    controlConversions: 0,
    variantExposures: 0,
    variantConversions: 0,
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    experimentId: 'exp_share_copy_v1',
    name: 'Batchmate Practical Prep vs Neutral Documentation Copy',
    hypothesis:
      'Defaulting share copy to ward presentation & Case Sheet readiness improves click-to-signup rate among clinical-year MBBS students.',
    principalVariable: 'share_message_wording',
    audience: 'Logged-in referral dashboard visitors',
    primaryMetric: 'Click-to-verified-registration conversion rate',
    controlLabel: 'Neutral Workspace Copy',
    variantLabel: 'Batchmate Ward Prep Copy',
    evaluationWindowDays: 21,
    status: 'draft',
    controlExposures: 0,
    controlConversions: 0,
    variantExposures: 0,
    variantConversions: 0,
    createdAt: '2026-04-01T00:00:00.000Z',
  },
];

/**
 * Formats integer INR paise cleanly without floating-point errors.
 * Example: 4900 -> "₹49", 4950 -> "₹49.50"
 */
export function formatInrFromPaise(amountPaise: number): string {
  const safe = Math.trunc(amountPaise);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const rupeeFormatted = rupees.toLocaleString('en-IN');
  if (paise === 0) {
    return `${sign}₹${rupeeFormatted}`;
  }
  return `${sign}₹${rupeeFormatted}.${String(paise).padStart(2, '0')}`;
}

/**
 * Computes net commissionable revenue in integer INR paise:
 * Strictly excludes GST/taxes, refunded amounts, and non-cash CaseQuill wallet credits.
 */
export function computeNetCommissionablePaise(params: {
  grossCollectedInrPaise: number;
  taxInrPaise: number;
  walletCreditAppliedInrPaise?: number;
  refundedInrPaise?: number;
}): number {
  const gross = Math.max(0, Math.trunc(params.grossCollectedInrPaise));
  const tax = Math.max(0, Math.trunc(params.taxInrPaise));
  const walletCredit = Math.max(0, Math.trunc(params.walletCreditAppliedInrPaise ?? 0));
  const refunded = Math.max(0, Math.trunc(params.refundedInrPaise ?? 0));
  return Math.max(0, gross - tax - walletCredit - refunded);
}

/**
 * Deterministic integer-paise affiliate commission math with basis points (e.g. 2000 bps = 20%)
 * and safety cap enforcement. Zero floating-point operations.
 */
export function computeAffiliateCommissionPaise(params: {
  netCommissionableInrPaise: number;
  commissionBps: number;
  maxCommissionPerConversionInrPaise: number;
}): number {
  const net = Math.max(0, Math.trunc(params.netCommissionableInrPaise));
  const bps = Math.max(0, Math.min(6000, Math.trunc(params.commissionBps)));
  const cap = Math.max(0, Math.trunc(params.maxCommissionPerConversionInrPaise));
  const raw = Math.floor((net * bps) / 10_000);
  return cap > 0 ? Math.min(raw, cap) : raw;
}

/**
 * Computes how much non-withdrawable CaseQuill wallet credit (in paise) can apply to a checkout quote.
 * Never exceeds payable pre-wallet amount or available balance.
 */
export function calculateWalletRedemptionPaise(params: {
  availableWalletInrPaise: number;
  payableAmountInrPaise: number;
}): { appliedWalletInrPaise: number; remainingPayableInrPaise: number } {
  const avail = Math.max(0, Math.trunc(params.availableWalletInrPaise));
  const payable = Math.max(0, Math.trunc(params.payableAmountInrPaise));
  const appliedWalletInrPaise = Math.min(avail, payable);
  return {
    appliedWalletInrPaise,
    remainingPayableInrPaise: payable - appliedWalletInrPaise,
  };
}

/**
 * Viral coefficient equation per specification:
 * K = Average invitations per active user * invitation-to-activated-user conversion rate
 */
export function computeViralCoefficient(params: {
  invitationsSent: number;
  activeUsersCount: number;
  activatedReferredUsersCount: number;
}): number {
  const invites = Math.max(0, params.invitationsSent);
  const active = Math.max(0, params.activeUsersCount);
  const activated = Math.max(0, params.activatedReferredUsersCount);
  if (active === 0 || invites === 0) return 0;
  const avgInvitesPerActive = invites / active;
  const inviteToActivatedRate = Math.min(1, activated / invites);
  return Number((avgInvitesPerActive * inviteToActivatedRate).toFixed(4));
}

export interface AttributionConflictDecision {
  accepted: boolean;
  action: 'preserve_existing' | 'create_new' | 'upgrade_affiliate_attribution' | 'reject_self_referral';
  reason: string;
}

/**
 * Transparent server-side attribution conflict resolver.
 * Never allows self-referrals and never silently overwrites an already-qualified attribution.
 */
export function resolveAttributionConflict(params: {
  existingAttribution: ReferralAttributionRecord | null;
  referredUserId: string;
  candidateReferrerUserId: string | null;
  candidateSourceChannel: 'referral' | 'affiliate' | 'campus_ambassador' | 'campaign';
  policy: AttributionConflictPolicy;
  nowIso: string;
}): AttributionConflictDecision {
  if (
    params.candidateReferrerUserId &&
    params.candidateReferrerUserId === params.referredUserId
  ) {
    return {
      accepted: false,
      action: 'reject_self_referral',
      reason: 'Self-referrals are prohibited under programme rules.',
    };
  }

  const existing = params.existingAttribution;
  if (!existing) {
    return {
      accepted: true,
      action: 'create_new',
      reason: 'First explicit verified attribution recorded cleanly.',
    };
  }

  // Never overwrite qualified, reversed, or already-paid attributions
  if (
    existing.status === 'qualified' ||
    existing.status === 'paid_pending_review' ||
    existing.status === 'reversed' ||
    existing.status === 'flagged_review'
  ) {
    return {
      accepted: false,
      action: 'preserve_existing',
      reason: `Existing attribution (${existing.codeUsed}) already entered protected status "${existing.status}" and cannot be overwritten.`,
    };
  }

  const expired = existing.expiresAt <= params.nowIso || existing.status === 'expired';
  if (expired) {
    return {
      accepted: true,
      action: 'create_new',
      reason: 'Previous attribution window expired; new explicit attribution recorded.',
    };
  }

  if (params.policy === 'first_touch_preserved') {
    return {
      accepted: false,
      action: 'preserve_existing',
      reason: `First-touch policy preserved existing attribution (${existing.codeUsed}).`,
    };
  }

  if (
    params.policy === 'referral_for_preview_affiliate_for_sale' &&
    existing.sourceChannel === 'referral' &&
    (params.candidateSourceChannel === 'affiliate' || params.candidateSourceChannel === 'campus_ambassador') &&
    existing.qualifiedPaidAmountInrPaise === 0
  ) {
    return {
      accepted: true,
      action: 'upgrade_affiliate_attribution',
      reason: 'Preserved friend preview attribution while attributing paid partner coupon/link per overlap policy.',
    };
  }

  if (
    params.policy === 'explicit_last_touch_pre_signup' &&
    existing.status === 'clicked'
  ) {
    return {
      accepted: true,
      action: 'create_new',
      reason: 'Updated pre-signup attribution from explicit user-clicked code.',
    };
  }

  return {
    accepted: false,
    action: 'preserve_existing',
    reason: `Existing pre-conversion attribution (${existing.codeUsed}) preserved.`,
  };
}

export interface QualificationCheckInput {
  config: GrowthProgrammeConfig;
  emailVerified: boolean;
  onboardingActivated: boolean;
  paidAmountInrPaise: number;
  planTier: PlanTier;
  billingInterval: BillingInterval;
  daysSincePayment: number;
  monthlySettledCountForReferrer: number;
  currentReferrerWalletBalancePaise: number;
  hasFraudHoldFlags: boolean;
}

export interface QualificationCheckResult {
  friendPreviewEligible: boolean;
  referrerWalletEligibleNow: boolean;
  pendingReviewReason: string | null;
  blockedReasons: string[];
}

export function checkReferralQualificationEligibility(
  input: QualificationCheckInput,
): QualificationCheckResult {
  const blockedReasons: string[] = [];
  let pendingReviewReason: string | null = null;

  if (!input.config.referralProgrammeEnabled) {
    blockedReasons.push('Referral programme is currently paused by administration.');
  }
  if (input.config.requireEmailVerification && !input.emailVerified) {
    blockedReasons.push('Invited user must verify their email before rewards unlock.');
  }
  if (input.config.requireActivationBeforeReward && !input.onboardingActivated) {
    blockedReasons.push('Invited user must complete workspace onboarding activation.');
  }
  if (input.hasFraudHoldFlags) {
    blockedReasons.push('Attribution is flagged for manual anti-fraud review.');
  }

  const friendPreviewEligible =
    input.config.referralProgrammeEnabled &&
    input.config.friendPreviewDays > 0 &&
    (!input.config.requireEmailVerification || input.emailVerified) &&
    !input.hasFraudHoldFlags;

  if (input.config.requireFirstPaidForWalletReward && input.paidAmountInrPaise <= 0) {
    blockedReasons.push('Referrer wallet credit requires a completed qualifying paid subscription.');
  }

  if (
    input.paidAmountInrPaise > 0 &&
    !input.config.eligibleCommissionPlans.includes(input.planTier)
  ) {
    blockedReasons.push(`Selected plan "${input.planTier}" is not in eligible referral reward plans.`);
  }

  if (input.monthlySettledCountForReferrer >= input.config.monthlyReferralRewardCapCount) {
    blockedReasons.push(
      `Monthly reward cap (${input.config.monthlyReferralRewardCapCount} qualified referrals/month) reached.`,
    );
  }

  if (
    input.currentReferrerWalletBalancePaise + input.config.referrerRewardInrPaise >
    input.config.maxWalletBalanceInrPaise
  ) {
    blockedReasons.push(
      `Referrer wallet ceiling (${formatInrFromPaise(input.config.maxWalletBalanceInrPaise)}) reached.`,
    );
  }

  if (
    blockedReasons.length === 0 &&
    input.daysSincePayment < input.config.refundReviewHoldDays
  ) {
    pendingReviewReason = `Payment verified; awaiting ${input.config.refundReviewHoldDays}-day refund/chargeback review window (${input.daysSincePayment}/${input.config.refundReviewHoldDays} days elapsed).`;
  }

  return {
    friendPreviewEligible,
    referrerWalletEligibleNow: blockedReasons.length === 0 && pendingReviewReason === null,
    pendingReviewReason,
    blockedReasons,
  };
}

const CLINICAL_PHI_PATTERNS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(?:uhid|mrn|ipd|opd)\s*[:#-]?\s*[a-z0-9]{4,}/i, reason: 'Hospital ID / UHID / MRN pattern detected' },
  { pattern: /(?:\+91[\s-]?)?[6-9]\d{9}\b/, reason: 'Phone number pattern detected' },
  { pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, reason: 'Email address detected' },
  { pattern: /\b(?:patient\s+name|ward\s+bed|dob\s*:|aadhaar)\b/i, reason: 'Patient identifier phrase detected' },
];

/**
 * Prevents accidental patient/clinical content or personal phone/email identifiers
 * from ever entering referral URLs or outbound share messages.
 */
export function sanitizeShareMessageForClinicalPii(message: string): {
  safe: boolean;
  sanitizedText: string;
  detectedReasons: string[];
} {
  const detectedReasons: string[] = [];
  let sanitizedText = message.trim();

  for (const rule of CLINICAL_PHI_PATTERNS) {
    if (rule.pattern.test(sanitizedText)) {
      detectedReasons.push(rule.reason);
      sanitizedText = sanitizedText.replace(
        new RegExp(rule.pattern.source, rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`),
        '[REDACTED]',
      );
    }
  }

  return {
    safe: detectedReasons.length === 0,
    sanitizedText,
    detectedReasons,
  };
}

/**
 * Generates clean, privacy-safe first-party referral URLs & channel share intents.
 * Strictly strips any unexpected query keys or PII.
 */
export function buildGrowthShareUrls(params: {
  baseOrigin: string;
  referralCode: string;
  landingPath?: '/referral-programme' | '/affiliate' | '/campus-ambassador' | '/';
  campaignSlug?: string | null;
  customMessage?: string;
}): {
  referralUrl: string;
  appDeepLinkUrl: string;
  whatsappUrl: string;
  telegramUrl: string;
  emailUrl: string;
} {
  const cleanOrigin = params.baseOrigin.replace(/\/+$/, '');
  const safeCode = params.referralCode
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 28);
  const path = params.landingPath ?? '/referral-programme';

  const urlObj = new URL(`${cleanOrigin}${path}`);
  urlObj.searchParams.set('ref', safeCode);
  if (params.campaignSlug) {
    const safeCampaign = params.campaignSlug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64);
    if (safeCampaign) urlObj.searchParams.set('cmp', safeCampaign);
  }
  const referralUrl = urlObj.toString();

  const appUrlObj = new URL(`${cleanOrigin}/?surface=app`);
  appUrlObj.searchParams.set('ref', safeCode);
  if (params.campaignSlug) {
    appUrlObj.searchParams.set('cmp', params.campaignSlug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64));
  }
  const appDeepLinkUrl = appUrlObj.toString();

  const rawMsg =
    params.customMessage?.trim() ||
    DEFAULT_SHARE_TEMPLATES[0].bodyWithPlaceholder.replace('{{LINK}}', referralUrl);
  const msgWithLink = rawMsg.includes(referralUrl) ? rawMsg : `${rawMsg} ${referralUrl}`;
  const { sanitizedText } = sanitizeShareMessageForClinicalPii(msgWithLink);

  const encodedMsg = encodeURIComponent(sanitizedText);
  const encodedUrl = encodeURIComponent(referralUrl);

  return {
    referralUrl,
    appDeepLinkUrl,
    whatsappUrl: `https://wa.me/?text=${encodedMsg}`,
    telegramUrl: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(
      sanitizedText.replace(referralUrl, '').trim(),
    )}`,
    emailUrl: `mailto:?subject=${encodeURIComponent(
      'Explore CaseQuill — Structured Clinical Learning Workspace',
    )}&body=${encodedMsg}`,
  };
}

export function generateDeterministicReferralCode(seed: string, prefix = 'CQ'): string {
  // Deterministic non-PII opaque code (zero username, email, phone, or clinical info)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = '';
  let state = hash >>> 0;
  for (let i = 0; i < 6; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out += alphabet[state % alphabet.length];
  }
  return `${prefix}-${out}`;
}
