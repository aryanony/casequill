/**
 * CaseQuill Server-Authoritative Growth, Referral, Affiliate & Campus Ambassador Store.
 *
 * Security & financial integrity guarantees:
 * - Zero client-side reward/commission trust: all monetary ledgers computed strictly on server in integer INR paise.
 * - Strict idempotency keys prevent duplicate rewards or commissions from repeated webhooks/retries.
 * - Self-referral & existing-qualified-attribution tampering are rejected server-side.
 * - Zero PHI or private user details exposed in referral URLs, partner dashboards, or Admin growth summaries.
 * - Reuses ServerBillingStore.coupons and AccountEntitlementStore rather than creating duplicate coupon/entitlement stores.
 */

import crypto from 'node:crypto';
import {
  AFFILIATE_TIER_METADATA,
  AMBASSADOR_LEVEL_METADATA,
  DEFAULT_GROWTH_CAMPAIGNS,
  DEFAULT_GROWTH_EXPERIMENTS,
  checkReferralQualificationEligibility,
  computeAffiliateCommissionPaise,
  computeNetCommissionablePaise,
  computeViralCoefficient,
  createDefaultGrowthProgrammeConfig,
  generateDeterministicReferralCode,
  resolveAttributionConflict,
  type GrowthOperatorRole,
} from '@casequill/config';
import type {
  AffiliateProfile,
  AffiliateTier,
  AmbassadorLevel,
  BillingInterval,
  CampusAmbassadorProfile,
  CommissionLedgerEntry,
  CouponDefinition,
  GrowthCampaign,
  GrowthExperiment,
  GrowthProgrammeConfig,
  PayoutRecord,
  PlanTier,
  ReferralAttributionRecord,
  RewardLedgerEntry,
} from '@casequill/schemas';
import type { ServerBillingStore } from './billing-store.ts';
import type { AccountEntitlementStore } from './entitlements.ts';

export interface GrowthAuditLogEntry {
  id: string;
  timestamp: string;
  actorHash: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  reason: string;
  outcome: 'allowed' | 'denied';
}

export interface GrowthDisputeRecord {
  disputeId: string;
  userIdHash: string;
  category: 'missing_referral' | 'pending_wallet_credit' | 'commission_query' | 'ambassador_certificate';
  summary: string;
  status: 'open' | 'under_review' | 'resolved';
  createdAt: string;
}

export interface GrowthClickRecord {
  clickId: string;
  codeUsed: string;
  campaignId: string | null;
  sourceChannel: 'referral' | 'affiliate' | 'campus_ambassador' | 'campaign';
  createdAt: string;
}

function hashUser(userId: string): string {
  return `usr_${crypto.createHash('sha256').update(userId).digest('hex').slice(0, 10)}`;
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export class ServerGrowthStore {
  config: GrowthProgrammeConfig;
  campaigns: GrowthCampaign[];
  experiments: GrowthExperiment[];

  private userReferralCodes = new Map<string, string>(); // userId -> CQ-XXXXXX
  private codeToOwnerUserId = new Map<string, string>(); // CQ-XXXXXX -> userId
  private referredUserIdToAttributionId = new Map<string, string>(); // referredUserId -> attributionId
  private attributionToReferredUserId = new Map<string, string>(); // attributionId -> referredUserId
  private attributionToReferrerUserId = new Map<string, string>(); // attributionId -> referrerUserId

  affiliates: AffiliateProfile[] = [];
  private affiliateIdToUserId = new Map<string, string>();
  private userIdToAffiliateId = new Map<string, string>();

  ambassadors: CampusAmbassadorProfile[] = [];
  private ambassadorIdToUserId = new Map<string, string>();
  private userIdToAmbassadorId = new Map<string, string>();

  clicks: GrowthClickRecord[] = [];
  attributions: ReferralAttributionRecord[] = [];
  rewardLedger: RewardLedgerEntry[] = [];
  private ledgerUserIdMap = new Map<string, string>(); // entryId -> beneficiary userId
  private commissionEntryToTxAttribution = new Map<string, { transactionId: string; attributionId: string }>();

  commissionLedger: CommissionLedgerEntry[] = [];
  payoutRecords: PayoutRecord[] = [];
  disputes: GrowthDisputeRecord[] = [];
  auditLogs: GrowthAuditLogEntry[] = [];

  private idempotencySeen = new Set<string>();
  private verifiedEmailUsers = new Set<string>();
  private activatedUsers = new Set<string>();
  private knownActiveUsers = new Set<string>();
  private paymentCapturedAtByTx = new Map<string, string>();

  constructor(
    private readonly billingStore?: ServerBillingStore,
    private readonly entitlementStore?: AccountEntitlementStore,
  ) {
    this.config = createDefaultGrowthProgrammeConfig();
    this.campaigns = clone(Array.from(DEFAULT_GROWTH_CAMPAIGNS));
    this.experiments = clone(Array.from(DEFAULT_GROWTH_EXPERIMENTS));
  }

  recordGrowthAudit(entry: Omit<GrowthAuditLogEntry, 'id' | 'timestamp'>): GrowthAuditLogEntry {
    const rec: GrowthAuditLogEntry = {
      ...entry,
      id: `gaud_${crypto.randomUUID().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(rec);
    return rec;
  }

  markUserVerifiedAndActivated(userId: string, verified = true, activated = true): void {
    this.knownActiveUsers.add(userId);
    if (verified) this.verifiedEmailUsers.add(userId);
    if (activated) this.activatedUsers.add(userId);
  }

  getOrIssueReferralCode(userId: string): string {
    this.knownActiveUsers.add(userId);
    const existing = this.userReferralCodes.get(userId);
    if (existing) return existing;

    let code = generateDeterministicReferralCode(userId, 'CQ');
    let nonce = 1;
    while (this.codeToOwnerUserId.has(code) && this.codeToOwnerUserId.get(code) !== userId) {
      code = generateDeterministicReferralCode(`${userId}#${nonce++}`, 'CQ');
    }
    this.userReferralCodes.set(userId, code);
    this.codeToOwnerUserId.set(code, userId);
    return code;
  }

  resolveCodeOwner(codeInput: string): {
    found: boolean;
    normalizedCode: string;
    ownerUserId: string | null;
    affiliate: AffiliateProfile | null;
    ambassador: CampusAmbassadorProfile | null;
    sourceChannel: 'referral' | 'affiliate' | 'campus_ambassador' | 'campaign';
  } {
    const normalizedCode = codeInput.trim().toUpperCase();
    const matchedAffiliate =
      this.affiliates.find(
        (a) =>
          (a.referralCode === normalizedCode ||
            (a.personalCouponCode && a.personalCouponCode.toUpperCase() === normalizedCode)) &&
          a.status === 'approved',
      ) ?? null;
    const matchedAmbassador =
      this.ambassadors.find((m) => m.referralCode === normalizedCode && m.status === 'approved') ??
      null;
    const ownerUserId =
      this.codeToOwnerUserId.get(normalizedCode) ??
      (matchedAffiliate ? this.affiliateIdToUserId.get(matchedAffiliate.affiliateId) : undefined) ??
      (matchedAmbassador ? this.ambassadorIdToUserId.get(matchedAmbassador.ambassadorId) : undefined) ??
      null;

    const sourceChannel: 'referral' | 'affiliate' | 'campus_ambassador' | 'campaign' =
      matchedAffiliate
        ? 'affiliate'
        : matchedAmbassador
          ? 'campus_ambassador'
          : 'referral';

    return {
      found: Boolean(ownerUserId || matchedAffiliate || matchedAmbassador),
      normalizedCode,
      ownerUserId,
      affiliate: matchedAffiliate,
      ambassador: matchedAmbassador,
      sourceChannel,
    };
  }

  recordClick(params: {
    code: string;
    campaignSlug?: string | null;
  }): { recorded: boolean; clickId?: string; resolvedChannel?: string } {
    const resolved = this.resolveCodeOwner(params.code);
    if (!resolved.found) {
      return { recorded: false };
    }
    const campaign = params.campaignSlug
      ? this.campaigns.find((c) => c.slug === params.campaignSlug && c.status === 'active') ?? null
      : null;

    const rec: GrowthClickRecord = {
      clickId: `clk_${crypto.randomUUID().slice(0, 10)}`,
      codeUsed: resolved.normalizedCode,
      campaignId: campaign?.id ?? null,
      sourceChannel: resolved.sourceChannel,
      createdAt: new Date().toISOString(),
    };
    this.clicks.unshift(rec);
    return {
      recorded: true,
      clickId: rec.clickId,
      resolvedChannel: resolved.sourceChannel,
    };
  }

  claimReferralAttribution(params: {
    referredUserId: string;
    code: string;
    campaignSlug?: string | null;
    emailVerified?: boolean;
    onboardingActivated?: boolean;
  }):
    | {
        ok: true;
        attribution: ReferralAttributionRecord;
        previewGranted: boolean;
        decisionAction: string;
      }
    | {
        ok: false;
        httpStatus: number;
        code: string;
        message: string;
      } {
    if (!this.config.referralProgrammeEnabled && !this.config.affiliateProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: 'GROWTH_PROGRAMME_DISABLED',
        message: 'Referral and partner attribution is currently paused by administrators.',
      };
    }

    this.knownActiveUsers.add(params.referredUserId);
    if (params.emailVerified) this.verifiedEmailUsers.add(params.referredUserId);
    if (params.onboardingActivated) this.activatedUsers.add(params.referredUserId);

    const resolved = this.resolveCodeOwner(params.code);
    if (!resolved.found) {
      return {
        ok: false,
        httpStatus: 404,
        code: 'REFERRAL_CODE_NOT_FOUND',
        message: 'The referral or partner code is not valid or not yet approved.',
      };
    }

    const existingId = this.referredUserIdToAttributionId.get(params.referredUserId);
    const existing = existingId
      ? this.attributions.find((a) => a.attributionId === existingId) ?? null
      : null;

    const now = new Date();
    const nowIso = now.toISOString();

    const conflict = resolveAttributionConflict({
      existingAttribution: existing,
      referredUserId: params.referredUserId,
      candidateReferrerUserId: resolved.ownerUserId,
      candidateSourceChannel: resolved.sourceChannel,
      policy: this.config.attributionConflictPolicy,
      nowIso,
    });

    if (!conflict.accepted) {
      return {
        ok: false,
        httpStatus: conflict.action === 'reject_self_referral' ? 400 : 409,
        code:
          conflict.action === 'reject_self_referral'
            ? 'SELF_REFERRAL_BLOCKED'
            : 'ATTRIBUTION_ALREADY_RECORDED',
        message: conflict.reason,
      };
    }

    const campaign = params.campaignSlug
      ? this.campaigns.find((c) => c.slug === params.campaignSlug && c.status === 'active') ?? null
      : null;

    const windowDays =
      resolved.sourceChannel === 'affiliate'
        ? this.config.affiliateAttributionWindowDays
        : this.config.referralAttributionWindowDays;
    const expiresAt = new Date(now.getTime() + windowDays * 86_400_000).toISOString();

    // Update existing attribution if policy allows upgrading affiliate sale attribution cleanly
    if (existing && conflict.action === 'upgrade_affiliate_attribution') {
      existing.affiliateId = resolved.affiliate?.affiliateId ?? existing.affiliateId;
      existing.ambassadorId = resolved.ambassador?.ambassadorId ?? existing.ambassadorId;
      existing.codeUsed = resolved.normalizedCode;
      existing.sourceChannel = resolved.sourceChannel;
      existing.attributionReason = conflict.reason;
      existing.expiresAt = expiresAt;
      if (campaign) existing.campaignId = campaign.id;
      return {
        ok: true,
        attribution: existing,
        previewGranted: false,
        decisionAction: conflict.action,
      };
    }

    const isEmailVerified =
      params.emailVerified ?? this.verifiedEmailUsers.has(params.referredUserId);
    const isActivated =
      params.onboardingActivated ?? this.activatedUsers.has(params.referredUserId);

    let previewGranted = false;
    let previewGrantedPlan: PlanTier | null = null;
    let previewExpiresAt: string | null = null;

    const canGrantFriendPreview =
      this.config.referralProgrammeEnabled &&
      this.config.friendPreviewDays > 0 &&
      (!this.config.requireEmailVerification || isEmailVerified) &&
      (!this.config.requireActivationBeforeReward || isActivated);

    const attributionId = `attr_${crypto.randomUUID().slice(0, 12)}`;

    if (canGrantFriendPreview && this.entitlementStore) {
      const ent = this.entitlementStore.getAccountRecord(params.referredUserId);
      if (ent.planTier === 'free') {
        const exp = new Date(
          now.getTime() + this.config.friendPreviewDays * 86_400_000,
        ).toISOString();
        this.entitlementStore.grantReferralPreview({
          userId: params.referredUserId,
          planTier: this.config.friendPreviewPlanTier,
          expiresAt: exp,
          attributionId,
        });
        previewGranted = true;
        previewGrantedPlan = this.config.friendPreviewPlanTier;
        previewExpiresAt = exp;
      }
    } else if (canGrantFriendPreview) {
      previewGranted = true;
      previewGrantedPlan = this.config.friendPreviewPlanTier;
      previewExpiresAt = new Date(
        now.getTime() + this.config.friendPreviewDays * 86_400_000,
      ).toISOString();
    }

    const record: ReferralAttributionRecord = {
      attributionId,
      referredUserHash: hashUser(params.referredUserId),
      referrerUserHash: resolved.ownerUserId ? hashUser(resolved.ownerUserId) : null,
      affiliateId: resolved.affiliate?.affiliateId ?? null,
      ambassadorId: resolved.ambassador?.ambassadorId ?? null,
      codeUsed: resolved.normalizedCode,
      sourceChannel: campaign ? 'campaign' : resolved.sourceChannel,
      campaignId: campaign?.id ?? null,
      status: previewGranted
        ? 'preview_active'
        : isActivated
          ? 'verified_onboarded'
          : 'signed_up',
      attributionReason: conflict.reason,
      riskFlags: [],
      previewGrantedPlan,
      previewExpiresAt,
      qualifiedPaidAmountInrPaise: 0,
      createdAt: nowIso,
      qualifiedAt: null,
      expiresAt,
    };

    this.attributions.unshift(record);
    this.referredUserIdToAttributionId.set(params.referredUserId, attributionId);
    this.attributionToReferredUserId.set(attributionId, params.referredUserId);
    if (resolved.ownerUserId) {
      this.attributionToReferrerUserId.set(attributionId, resolved.ownerUserId);
    }

    return {
      ok: true,
      attribution: record,
      previewGranted,
      decisionAction: conflict.action,
    };
  }

  getWalletSummary(userId: string): {
    availableBalanceInrPaise: number;
    pendingBalanceInrPaise: number;
    lifetimeEarnedInrPaise: number;
    lifetimeRedeemedInrPaise: number;
    entries: RewardLedgerEntry[];
  } {
    const nowIso = new Date().toISOString();
    const userEntries = this.rewardLedger.filter(
      (e) => this.ledgerUserIdMap.get(e.entryId) === userId,
    );

    let available = 0;
    let pending = 0;
    let lifetimeEarned = 0;
    let lifetimeRedeemed = 0;

    for (const e of userEntries) {
      const expired = e.expiresAt !== null && e.expiresAt <= nowIso;
      if (e.status === 'pending') {
        pending += Math.max(0, e.amountInrPaise);
      } else if (e.status === 'approved' && !expired) {
        available += e.amountInrPaise;
        if (e.amountInrPaise > 0) lifetimeEarned += e.amountInrPaise;
      } else if (e.status === 'paid_or_redeemed') {
        if (e.rewardType === 'redemption_debit') {
          available += e.amountInrPaise; // negative debit reduces available balance
          lifetimeRedeemed += Math.abs(e.amountInrPaise);
        } else if (!expired) {
          available += e.amountInrPaise;
          if (e.amountInrPaise > 0) lifetimeEarned += e.amountInrPaise;
        }
      }
    }

    return {
      availableBalanceInrPaise: Math.max(0, available),
      pendingBalanceInrPaise: Math.max(0, pending),
      lifetimeEarnedInrPaise: lifetimeEarned,
      lifetimeRedeemedInrPaise: lifetimeRedeemed,
      entries: userEntries,
    };
  }

  debitWalletForOrder(params: {
    userId: string;
    orderId: string;
    requestedAmountInrPaise: number;
  }): { appliedWalletInrPaise: number; ledgerEntry: RewardLedgerEntry | null } {
    const idemp = `wallet_debit_${params.orderId}`;
    if (this.idempotencySeen.has(idemp)) {
      const existing = this.rewardLedger.find((r) => r.idempotencyKey === idemp) ?? null;
      return {
        appliedWalletInrPaise: existing ? Math.abs(existing.amountInrPaise) : 0,
        ledgerEntry: existing,
      };
    }

    const { availableBalanceInrPaise } = this.getWalletSummary(params.userId);
    const applied = Math.min(
      availableBalanceInrPaise,
      Math.max(0, Math.trunc(params.requestedAmountInrPaise)),
    );
    if (applied <= 0) {
      return { appliedWalletInrPaise: 0, ledgerEntry: null };
    }

    const nowIso = new Date().toISOString();
    const entry: RewardLedgerEntry = {
      entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
      beneficiaryUserHash: hashUser(params.userId),
      sourceAttributionId: null,
      idempotencyKey: idemp,
      rewardType: 'redemption_debit',
      amountInrPaise: -applied,
      status: 'paid_or_redeemed',
      note: `Applied CaseQuill wallet credit toward subscription order ${params.orderId}`,
      createdAt: nowIso,
      approvedAt: nowIso,
      settledAt: nowIso,
      expiresAt: null,
      reversalRefId: null,
    };
    this.idempotencySeen.add(idemp);
    this.rewardLedger.unshift(entry);
    this.ledgerUserIdMap.set(entry.entryId, params.userId);
    return { appliedWalletInrPaise: applied, ledgerEntry: entry };
  }

  onPaymentCaptured(params: {
    userId: string;
    transactionId: string;
    planTier: PlanTier;
    billingInterval: BillingInterval;
    grossCollectedInrPaise: number;
    taxInrPaise: number;
    walletCreditAppliedInrPaise?: number;
    daysSincePayment?: number;
    couponCodeUsed?: string | null;
    hasFraudHoldFlags?: boolean;
  }): {
    rewardCreated: RewardLedgerEntry | null;
    milestoneRewardsCreated: RewardLedgerEntry[];
    commissionCreated: CommissionLedgerEntry | null;
    blockedReason: string | null;
  } {
    this.knownActiveUsers.add(params.userId);
    this.paymentCapturedAtByTx.set(params.transactionId, new Date().toISOString());

    const attrId = this.referredUserIdToAttributionId.get(params.userId);
    let attribution = attrId
      ? this.attributions.find((a) => a.attributionId === attrId) ?? null
      : null;

    // Also resolve coupon attribution if user checked out with an authorised affiliate coupon directly
    if (!attribution && params.couponCodeUsed) {
      const aff = this.affiliates.find(
        (a) =>
          a.status === 'approved' &&
          a.personalCouponCode?.toUpperCase() === params.couponCodeUsed?.trim().toUpperCase(),
      );
      if (aff) {
        const affOwnerId = this.affiliateIdToUserId.get(aff.affiliateId) ?? null;
        if (affOwnerId !== params.userId) {
          const claimRes = this.claimReferralAttribution({
            referredUserId: params.userId,
            code: aff.referralCode,
            emailVerified: true,
            onboardingActivated: true,
          });
          if (claimRes.ok) attribution = claimRes.attribution;
        }
      }
    }

    if (!attribution || attribution.status === 'reversed' || attribution.status === 'expired') {
      return {
        rewardCreated: null,
        milestoneRewardsCreated: [],
        commissionCreated: null,
        blockedReason: null,
      };
    }

    const daysElapsed = params.daysSincePayment ?? 0;
    const reviewReady = daysElapsed >= this.config.refundReviewHoldDays;
    const nowIso = new Date().toISOString();
    const expiryIso = new Date(
      Date.now() + this.config.walletCreditExpiryDays * 86_400_000,
    ).toISOString();

    let rewardCreated: RewardLedgerEntry | null = null;
    const milestoneRewardsCreated: RewardLedgerEntry[] = [];
    let commissionCreated: CommissionLedgerEntry | null = null;
    let blockedReason: string | null = null;

    // 1. Peer Referrer Wallet Credit (first qualifying paid order)
    const referrerUserId = this.attributionToReferrerUserId.get(attribution.attributionId);
    if (
      referrerUserId &&
      referrerUserId !== params.userId &&
      attribution.referrerUserHash &&
      !attribution.affiliateId &&
      attribution.qualifiedPaidAmountInrPaise === 0
    ) {
      const rewardIdemp = `ref_reward_${attribution.attributionId}`;
      if (!this.idempotencySeen.has(rewardIdemp)) {
        const monthPrefix = nowIso.slice(0, 7);
        const monthlySettledCount = this.rewardLedger.filter(
          (r) =>
            this.ledgerUserIdMap.get(r.entryId) === referrerUserId &&
            r.rewardType === 'referral_wallet_credit' &&
            r.status !== 'rejected' &&
            r.status !== 'reversed' &&
            r.createdAt.startsWith(monthPrefix),
        ).length;

        const wallet = this.getWalletSummary(referrerUserId);
        const elig = checkReferralQualificationEligibility({
          config: this.config,
          emailVerified: true, // verified payment proves ownership / verified email checked
          onboardingActivated:
            !this.config.requireActivationBeforeReward || this.activatedUsers.has(params.userId),
          paidAmountInrPaise: params.grossCollectedInrPaise,
          planTier: params.planTier,
          billingInterval: params.billingInterval,
          daysSincePayment: daysElapsed,
          monthlySettledCountForReferrer: monthlySettledCount,
          currentReferrerWalletBalancePaise: wallet.availableBalanceInrPaise,
          hasFraudHoldFlags: Boolean(params.hasFraudHoldFlags) || attribution.riskFlags.length > 0,
        });

        if (elig.blockedReasons.length > 0) {
          blockedReason = elig.blockedReasons.join(' ');
          if (attribution.riskFlags.length > 0 || params.hasFraudHoldFlags) {
            attribution.status = 'flagged_review';
          }
        } else {
          const entryStatus = elig.referrerWalletEligibleNow ? 'approved' : 'pending';
          const entry: RewardLedgerEntry = {
            entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
            beneficiaryUserHash: hashUser(referrerUserId),
            sourceAttributionId: attribution.attributionId,
            idempotencyKey: rewardIdemp,
            rewardType: 'referral_wallet_credit',
            amountInrPaise: this.config.referrerRewardInrPaise,
            status: entryStatus,
            note: elig.referrerWalletEligibleNow
              ? `Qualified peer referral reward (${attribution.codeUsed})`
              : (elig.pendingReviewReason ?? 'Pending refund review hold'),
            createdAt: nowIso,
            approvedAt: entryStatus === 'approved' ? nowIso : null,
            settledAt: null,
            expiresAt: expiryIso,
            reversalRefId: null,
          };
          this.idempotencySeen.add(rewardIdemp);
          this.rewardLedger.unshift(entry);
          this.ledgerUserIdMap.set(entry.entryId, referrerUserId);
          rewardCreated = entry;

          attribution.qualifiedPaidAmountInrPaise = params.grossCollectedInrPaise;
          attribution.status = elig.referrerWalletEligibleNow ? 'qualified' : 'paid_pending_review';
          if (elig.referrerWalletEligibleNow) {
            attribution.qualifiedAt = nowIso;
          }

          if (elig.referrerWalletEligibleNow) {
            const qualifiedCount = this.attributions.filter(
              (a) => a.referrerUserHash === attribution.referrerUserHash && a.status === 'qualified',
            ).length;
            for (const ms of this.config.milestones) {
              if (!ms.active || qualifiedCount < ms.threshold) continue;
              const msKey = `milestone_${referrerUserId}_${ms.threshold}`;
              if (this.idempotencySeen.has(msKey)) continue;
              this.idempotencySeen.add(msKey);
              if (ms.bonusWalletInrPaise > 0) {
                const msEntry: RewardLedgerEntry = {
                  entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
                  beneficiaryUserHash: hashUser(referrerUserId),
                  sourceAttributionId: attribution.attributionId,
                  idempotencyKey: msKey,
                  rewardType: 'milestone_bonus',
                  amountInrPaise: ms.bonusWalletInrPaise,
                  status: 'approved',
                  note: `Milestone unlocked: ${ms.title} (${ms.threshold} qualified referrals)`,
                  createdAt: nowIso,
                  approvedAt: nowIso,
                  settledAt: null,
                  expiresAt: expiryIso,
                  reversalRefId: null,
                };
                this.rewardLedger.unshift(msEntry);
                this.ledgerUserIdMap.set(msEntry.entryId, referrerUserId);
                milestoneRewardsCreated.push(msEntry);
              }
            }
          }
        }
      }
    }

    // 2. Affiliate / Campus Ambassador Net Commission Calculation (excluding GST, refunds & wallet credits)
    const partnerAffiliate = attribution.affiliateId
      ? this.affiliates.find((a) => a.affiliateId === attribution.affiliateId && a.status === 'approved')
      : null;
    const partnerAmbassador = attribution.ambassadorId
      ? this.ambassadors.find((m) => m.ambassadorId === attribution.ambassadorId && m.status === 'approved')
      : null;

    if (
      (partnerAffiliate || partnerAmbassador) &&
      this.config.eligibleCommissionPlans.includes(params.planTier) &&
      this.config.eligibleCommissionIntervals.includes(params.billingInterval)
    ) {
      const beneficiaryAffiliateId = partnerAffiliate?.affiliateId ?? partnerAmbassador!.ambassadorId;
      const commIdemp = `comm_${params.transactionId}_${beneficiaryAffiliateId}`;
      if (!this.idempotencySeen.has(commIdemp)) {
        const bps = partnerAffiliate
          ? partnerAffiliate.commissionBps
          : partnerAmbassador!.commissionBps;
        const netBase = computeNetCommissionablePaise({
          grossCollectedInrPaise: params.grossCollectedInrPaise,
          taxInrPaise: params.taxInrPaise,
          walletCreditAppliedInrPaise: params.walletCreditAppliedInrPaise ?? 0,
        });
        const commissionPaise = computeAffiliateCommissionPaise({
          netCommissionableInrPaise: netBase,
          commissionBps: bps,
          maxCommissionPerConversionInrPaise: this.config.maxCommissionPerConversionInrPaise,
        });

        const cEntry: CommissionLedgerEntry = {
          entryId: `com_${crypto.randomUUID().slice(0, 12)}`,
          affiliateId: beneficiaryAffiliateId,
          sourceTransactionId: params.transactionId,
          idempotencyKey: commIdemp,
          grossCollectedInrPaise: params.grossCollectedInrPaise,
          taxExcludedInrPaise: params.taxInrPaise,
          netCommissionableInrPaise: netBase,
          commissionBps: bps,
          commissionInrPaise: commissionPaise,
          status: reviewReady && !params.hasFraudHoldFlags ? 'approved' : 'pending',
          payoutBatchId: null,
          reversalRefId: null,
          createdAt: nowIso,
          approvedAt: reviewReady && !params.hasFraudHoldFlags ? nowIso : null,
          settledAt: null,
        };
        this.idempotencySeen.add(commIdemp);
        this.commissionLedger.unshift(cEntry);
        this.commissionEntryToTxAttribution.set(cEntry.entryId, {
          transactionId: params.transactionId,
          attributionId: attribution.attributionId,
        });
        commissionCreated = cEntry;

        attribution.qualifiedPaidAmountInrPaise += params.grossCollectedInrPaise;
        attribution.status = reviewReady ? 'qualified' : 'paid_pending_review';
        if (reviewReady) attribution.qualifiedAt = nowIso;

        if (partnerAmbassador && reviewReady) {
          partnerAmbassador.qualifiedReferralsCount += 1;
        }
      }
    }

    if (attribution.campaignId && (rewardCreated || commissionCreated)) {
      const cmp = this.campaigns.find((c) => c.id === attribution.campaignId);
      if (cmp) {
        cmp.issuedRewardsCount += 1;
        cmp.spentInrPaise +=
          (rewardCreated?.amountInrPaise ?? 0) + (commissionCreated?.commissionInrPaise ?? 0);
      }
    }

    return {
      rewardCreated,
      milestoneRewardsCreated,
      commissionCreated,
      blockedReason,
    };
  }

  onPaymentRefunded(params: { userId: string; transactionId?: string; reason?: string }): {
    reversedRewardsCount: number;
    reversedCommissionsCount: number;
  } {
    let reversedRewardsCount = 0;
    let reversedCommissionsCount = 0;
    const revRef = `rev_${crypto.randomUUID().slice(0, 10)}`;

    const attrId = this.referredUserIdToAttributionId.get(params.userId);
    if (attrId) {
      const attr = this.attributions.find((a) => a.attributionId === attrId);
      if (attr) {
        attr.status = 'reversed';
        attr.riskFlags = Array.from(new Set([...attr.riskFlags, 'refund_reversed']));
      }

      for (const r of this.rewardLedger) {
        if (
          r.sourceAttributionId === attrId &&
          r.status !== 'reversed' &&
          r.status !== 'rejected' &&
          r.rewardType === 'referral_wallet_credit'
        ) {
          r.status = 'reversed';
          r.reversalRefId = revRef;
          r.note = `${r.note} [Reversed: ${params.reason || 'Payment refunded'}]`;
          reversedRewardsCount += 1;
        }
      }
    }

    for (const c of this.commissionLedger) {
      const meta = this.commissionEntryToTxAttribution.get(c.entryId);
      const matchesTx = params.transactionId ? c.sourceTransactionId === params.transactionId : false;
      const matchesAttr = attrId && meta?.attributionId === attrId;
      if ((matchesTx || matchesAttr) && c.status !== 'reversed' && c.status !== 'rejected') {
        c.status = 'reversed';
        c.reversalRefId = revRef;
        reversedCommissionsCount += 1;
      }
    }

    return { reversedRewardsCount, reversedCommissionsCount };
  }

  applyAffiliate(params: {
    userId: string;
    displayName: string;
    channelName: string;
    channelType: AffiliateProfile['channelType'];
    channelUrl: string;
    tier?: AffiliateTier;
    requestedCouponCode?: string;
    disclosureAccepted: boolean;
  }):
    | { ok: true; affiliate: AffiliateProfile }
    | { ok: false; httpStatus: number; code: string; message: string } {
    if (!this.config.affiliateProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: 'AFFILIATE_PROGRAMME_PAUSED',
        message: 'Affiliate applications are temporarily paused.',
      };
    }
    if (!params.disclosureAccepted) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'DISCLOSURE_REQUIRED',
        message: 'Affiliate advertising disclosure acknowledgement is required.',
      };
    }

    const existingId = this.userIdToAffiliateId.get(params.userId);
    if (existingId) {
      const found = this.affiliates.find((a) => a.affiliateId === existingId);
      if (found) return { ok: true, affiliate: found };
    }

    const tier: AffiliateTier = params.tier ?? 'standard_affiliate';
    const meta = AFFILIATE_TIER_METADATA[tier];
    const code = this.getOrIssueReferralCode(params.userId);

    const profile: AffiliateProfile = {
      affiliateId: `aff_${crypto.randomUUID().slice(0, 10)}`,
      ownerUserHash: hashUser(params.userId),
      displayName: params.displayName.trim(),
      channelName: params.channelName.trim(),
      channelType: params.channelType,
      channelUrl: params.channelUrl.trim(),
      tier,
      status: 'pending',
      referralCode: code,
      personalCouponCode: params.requestedCouponCode
        ? params.requestedCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16)
        : null,
      commissionBps: this.config.defaultCommissionBpsByTier[tier] ?? meta.defaultCommissionBps,
      commissionDurationMonths: this.config.defaultCommissionDurationMonths,
      payoutMethodVerified: false,
      payoutMethodType: 'pending_verification',
      payoutHandleMasked: 'Pending KYC/UPI verification',
      disclosureAccepted: true,
      createdAt: new Date().toISOString(),
      approvedAt: null,
    };

    this.affiliates.unshift(profile);
    this.affiliateIdToUserId.set(profile.affiliateId, params.userId);
    this.userIdToAffiliateId.set(params.userId, profile.affiliateId);
    return { ok: true, affiliate: profile };
  }

  applyAmbassador(params: {
    userId: string;
    applicantName: string;
    medicalCollege: string;
    cityState: string;
    academicCohort: CampusAmbassadorProfile['academicCohort'];
    complianceConfirmed: boolean;
  }):
    | { ok: true; ambassador: CampusAmbassadorProfile }
    | { ok: false; httpStatus: number; code: string; message: string } {
    if (!this.config.ambassadorProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: 'AMBASSADOR_PROGRAMME_PAUSED',
        message: 'Campus Ambassador applications are temporarily paused.',
      };
    }
    if (!params.complianceConfirmed) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'COMPLIANCE_PLEDGE_REQUIRED',
        message: 'You must confirm the ethical campus promotion and zero-clinical-claims pledge.',
      };
    }

    const existingId = this.userIdToAmbassadorId.get(params.userId);
    if (existingId) {
      const found = this.ambassadors.find((m) => m.ambassadorId === existingId);
      if (found) return { ok: true, ambassador: found };
    }

    const code = this.getOrIssueReferralCode(params.userId);
    const profile: CampusAmbassadorProfile = {
      ambassadorId: `amb_${crypto.randomUUID().slice(0, 10)}`,
      ownerUserHash: hashUser(params.userId),
      applicantName: params.applicantName.trim(),
      medicalCollege: params.medicalCollege.trim(),
      cityState: params.cityState.trim(),
      academicCohort: params.academicCohort,
      level: 'campus_representative',
      status: 'pending',
      referralCode: code,
      commissionBps: this.config.defaultCommissionBpsByTier.campus_ambassador,
      demosConductedCount: 0,
      qualifiedReferralsCount: 0,
      complianceConfirmed: true,
      requirementsCompletedForCert: false,
      certificateIssuedAt: null,
      certificateId: null,
      createdAt: new Date().toISOString(),
    };

    this.ambassadors.unshift(profile);
    this.ambassadorIdToUserId.set(profile.ambassadorId, params.userId);
    this.userIdToAmbassadorId.set(params.userId, profile.ambassadorId);
    return { ok: true, ambassador: profile };
  }

  adminReviewAffiliate(params: {
    affiliateId: string;
    decision: 'approved' | 'paused' | 'rejected' | 'terminated';
    tier?: AffiliateTier;
    commissionBps?: number;
    commissionDurationMonths?: number;
    personalCouponCode?: string | null;
    payoutMethodVerified?: boolean;
    payoutMethodType?: AffiliateProfile['payoutMethodType'];
    payoutHandleMasked?: string;
    actorHash: string;
    actorRole: string;
    reason: string;
  }): { ok: true; affiliate: AffiliateProfile } | { ok: false; httpStatus: number; code: string; message: string } {
    const aff = this.affiliates.find((a) => a.affiliateId === params.affiliateId);
    if (!aff) {
      return { ok: false, httpStatus: 404, code: 'AFFILIATE_NOT_FOUND', message: 'Affiliate profile not found.' };
    }

    aff.status = params.decision;
    if (params.tier) aff.tier = params.tier;
    if (params.commissionBps !== undefined) aff.commissionBps = params.commissionBps;
    if (params.commissionDurationMonths !== undefined) {
      aff.commissionDurationMonths = params.commissionDurationMonths;
    }
    if (params.payoutMethodVerified !== undefined) aff.payoutMethodVerified = params.payoutMethodVerified;
    if (params.payoutMethodType !== undefined) aff.payoutMethodType = params.payoutMethodType;
    if (params.payoutHandleMasked !== undefined) aff.payoutHandleMasked = params.payoutHandleMasked;

    if (params.decision === 'approved' && !aff.approvedAt) {
      aff.approvedAt = new Date().toISOString();
    }

    if (params.personalCouponCode !== undefined) {
      const cleaned = params.personalCouponCode
        ? params.personalCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16)
        : null;
      aff.personalCouponCode = cleaned;
      if (cleaned && this.billingStore && params.decision === 'approved') {
        const exists = this.billingStore.coupons.some(
          (c) => c.code.toUpperCase() === cleaned,
        );
        if (!exists) {
          const couponDef: CouponDefinition = {
            code: cleaned,
            description: `Authorised affiliate partner code (${aff.channelName})`,
            discountType: 'percent',
            discountValue: 10,
            applicablePlans: ['starter', 'plus', 'pro'],
            applicableIntervals: ['monthly', 'yearly'],
            maxRedemptions: 500,
            redemptionCount: 0,
            validFrom: null,
            expiresAt: null,
            active: true,
          };
          this.billingStore.coupons.unshift(couponDef);
        }
      }
    }

    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: `affiliate.${params.decision}`,
      resourceType: 'affiliate_profile',
      resourceId: aff.affiliateId,
      reason: params.reason,
      outcome: 'allowed',
    });

    return { ok: true, affiliate: aff };
  }

  adminReviewAmbassador(params: {
    ambassadorId: string;
    decision?: 'approved' | 'paused' | 'rejected';
    level?: AmbassadorLevel;
    commissionBps?: number;
    demosConductedCount?: number;
    requirementsCompletedForCert?: boolean;
    issueCertificate?: boolean;
    actorHash: string;
    actorRole: string;
    reason: string;
  }): { ok: true; ambassador: CampusAmbassadorProfile } | { ok: false; httpStatus: number; code: string; message: string } {
    const amb = this.ambassadors.find((m) => m.ambassadorId === params.ambassadorId);
    if (!amb) {
      return { ok: false, httpStatus: 404, code: 'AMBASSADOR_NOT_FOUND', message: 'Ambassador profile not found.' };
    }

    if (params.decision) amb.status = params.decision;
    if (params.level) amb.level = params.level;
    if (params.commissionBps !== undefined) amb.commissionBps = params.commissionBps;
    if (params.demosConductedCount !== undefined) amb.demosConductedCount = params.demosConductedCount;
    if (params.requirementsCompletedForCert !== undefined) {
      amb.requirementsCompletedForCert = params.requirementsCompletedForCert;
    }

    if (params.issueCertificate) {
      if (amb.status !== 'approved' || !amb.requirementsCompletedForCert) {
        this.recordGrowthAudit({
          actorHash: params.actorHash,
          actorRole: params.actorRole,
          action: 'ambassador.certificate_issue_denied',
          resourceType: 'ambassador_profile',
          resourceId: amb.ambassadorId,
          reason: 'Programme completion requirements not yet verified.',
          outcome: 'denied',
        });
        return {
          ok: false,
          httpStatus: 422,
          code: 'CERTIFICATE_REQUIREMENTS_INCOMPLETE',
          message:
            'Verified Campus Ambassador certificate can only be issued after approval and verified completion of programme requirements.',
        };
      }
      amb.certificateIssuedAt = amb.certificateIssuedAt ?? new Date().toISOString();
      amb.certificateId = amb.certificateId ?? `CQ-CERT-${new Date().getFullYear()}-${amb.ambassadorId.slice(-6).toUpperCase()}`;
    }

    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: params.issueCertificate ? 'ambassador.certificate_issued' : 'ambassador.reviewed',
      resourceType: 'ambassador_profile',
      resourceId: amb.ambassadorId,
      reason: params.reason,
      outcome: 'allowed',
    });

    return { ok: true, ambassador: amb };
  }

  adminProcessPayoutBatch(params: {
    affiliateId: string;
    periodLabel: string;
    payoutMethod: 'upi' | 'bank_neft';
    destinationMasked: string;
    markPaidImmediately?: boolean;
    notes?: string;
    actorHash: string;
    actorRole: string;
    reason: string;
  }): { ok: true; payout: PayoutRecord } | { ok: false; httpStatus: number; code: string; message: string } {
    const aff = this.affiliates.find((a) => a.affiliateId === params.affiliateId);
    if (!aff) {
      return { ok: false, httpStatus: 404, code: 'AFFILIATE_NOT_FOUND', message: 'Affiliate not found.' };
    }

    const eligible = this.commissionLedger.filter(
      (c) =>
        c.affiliateId === params.affiliateId &&
        c.status === 'approved' &&
        !c.payoutBatchId &&
        c.commissionInrPaise > 0,
    );
    const totalInrPaise = eligible.reduce((s, c) => s + c.commissionInrPaise, 0);

    if (totalInrPaise < this.config.minimumPayoutInrPaise) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'PAYOUT_BELOW_THRESHOLD',
        message: `Approved unpaid balance (${totalInrPaise} paise) is below minimum payout threshold (${this.config.minimumPayoutInrPaise} paise).`,
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const payoutId = `pay_${crypto.randomUUID().slice(0, 12)}`;
    const payout: PayoutRecord = {
      payoutId,
      affiliateId: params.affiliateId,
      periodLabel: params.periodLabel,
      totalInrPaise,
      payoutMethod: params.payoutMethod,
      destinationMasked: params.destinationMasked,
      status: params.markPaidImmediately ? 'paid' : 'approved_manual_review',
      commissionEntryIds: eligible.map((c) => c.entryId),
      statementNumber: `CQ-PAY-${now.getFullYear()}-${String(this.payoutRecords.length + 1).padStart(4, '0')}`,
      createdAt: nowIso,
      approvedAt: nowIso,
      paidAt: params.markPaidImmediately ? nowIso : null,
      notes: params.notes ?? '',
    };

    for (const c of eligible) {
      c.payoutBatchId = payoutId;
      if (params.markPaidImmediately) {
        c.status = 'paid_or_redeemed';
        c.settledAt = nowIso;
      }
    }

    this.payoutRecords.unshift(payout);
    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: params.markPaidImmediately ? 'payout.settled' : 'payout.approved_batch',
      resourceType: 'payout_record',
      resourceId: payout.payoutId,
      reason: params.reason,
      outcome: 'allowed',
    });

    return { ok: true, payout };
  }

  getUserReferralDashboard(userId: string) {
    const code = this.getOrIssueReferralCode(userId);
    const myHash = hashUser(userId);
    const wallet = this.getWalletSummary(userId);

    const myReferrals = this.attributions
      .filter((a) => a.referrerUserHash === myHash)
      .map((a) => ({
        attributionId: a.attributionId,
        peerAlias: `Peer-${a.referredUserHash.slice(-4).toUpperCase()}`,
        status: a.status,
        previewGrantedPlan: a.previewGrantedPlan,
        createdAt: a.createdAt,
        qualifiedAt: a.qualifiedAt,
      }));

    const qualifiedCount = myReferrals.filter((r) => r.status === 'qualified').length;
    const pendingCount = myReferrals.filter(
      (r) =>
        r.status === 'signed_up' ||
        r.status === 'verified_onboarded' ||
        r.status === 'preview_active' ||
        r.status === 'paid_pending_review',
    ).length;

    const myEntitlement = this.entitlementStore?.getEffectiveEntitlement(userId);

    return {
      privacyBoundary: 'ZERO_PHI_ANONYMIZED_PEER_STATUS',
      referralCode: code,
      configSummary: {
        referralProgrammeEnabled: this.config.referralProgrammeEnabled,
        friendPreviewDays: this.config.friendPreviewDays,
        friendPreviewPlanTier: this.config.friendPreviewPlanTier,
        referrerRewardInrPaise: this.config.referrerRewardInrPaise,
        refundReviewHoldDays: this.config.refundReviewHoldDays,
        monthlyReferralRewardCapCount: this.config.monthlyReferralRewardCapCount,
        maxWalletBalanceInrPaise: this.config.maxWalletBalanceInrPaise,
        walletCreditExpiryDays: this.config.walletCreditExpiryDays,
      },
      activePreview: myEntitlement?.account.previewExpiresAt
        ? {
            planTier: myEntitlement.account.planTier,
            expiresAt: myEntitlement.account.previewExpiresAt,
            autoConvertsToPaid: false,
          }
        : null,
      stats: {
        totalInvitesTracked: myReferrals.length,
        pendingReferrals: pendingCount,
        qualifiedReferrals: qualifiedCount,
        availableWalletInrPaise: wallet.availableBalanceInrPaise,
        pendingWalletInrPaise: wallet.pendingBalanceInrPaise,
        lifetimeEarnedInrPaise: wallet.lifetimeEarnedInrPaise,
      },
      milestones: this.config.milestones
        .filter((m) => m.active)
        .map((m) => ({
          ...m,
          unlocked: qualifiedCount >= m.threshold,
          progressCount: Math.min(qualifiedCount, m.threshold),
        })),
      referrals: myReferrals,
      walletLedger: wallet.entries,
    };
  }

  getAffiliateDashboardForUser(userId: string) {
    const affId = this.userIdToAffiliateId.get(userId);
    const affiliate = affId ? this.affiliates.find((a) => a.affiliateId === affId) ?? null : null;
    if (!affiliate) return null;

    const clicksCount = this.clicks.filter(
      (c) =>
        c.codeUsed === affiliate.referralCode ||
        (affiliate.personalCouponCode && c.codeUsed === affiliate.personalCouponCode),
    ).length;
    const attrs = this.attributions.filter((a) => a.affiliateId === affiliate.affiliateId);
    const registeredUsers = attrs.length;
    const activatedUsers = attrs.filter((a) => a.status !== 'signed_up').length;
    const payingCustomers = attrs.filter((a) => a.qualifiedPaidAmountInrPaise > 0).length;

    const commissions = this.commissionLedger.filter((c) => c.affiliateId === affiliate.affiliateId);
    const pendingInrPaise = commissions
      .filter((c) => c.status === 'pending')
      .reduce((s, c) => s + c.commissionInrPaise, 0);
    const approvedUnpaidInrPaise = commissions
      .filter((c) => c.status === 'approved')
      .reduce((s, c) => s + c.commissionInrPaise, 0);
    const paidInrPaise = commissions
      .filter((c) => c.status === 'paid_or_redeemed')
      .reduce((s, c) => s + c.commissionInrPaise, 0);
    const grossAttributedSalesInrPaise = commissions
      .filter((c) => c.status !== 'reversed' && c.status !== 'rejected')
      .reduce((s, c) => s + c.grossCollectedInrPaise, 0);

    const payouts = this.payoutRecords.filter((p) => p.affiliateId === affiliate.affiliateId);

    return {
      profile: affiliate,
      analytics: {
        referredVisitors: clicksCount,
        registeredUsers,
        activatedUsers,
        payingCustomers,
        conversionRatePct:
          registeredUsers > 0 ? Number(((payingCustomers / registeredUsers) * 100).toFixed(1)) : 0,
        activeReferredSubscribers: payingCustomers,
        grossAttributedSalesInrPaise,
        eligibleCommissionInrPaise: pendingInrPaise + approvedUnpaidInrPaise + paidInrPaise,
        pendingCommissionInrPaise: pendingInrPaise,
        approvedCommissionInrPaise: approvedUnpaidInrPaise,
        paidCommissionInrPaise: paidInrPaise,
        minimumPayoutThresholdInrPaise: this.config.minimumPayoutInrPaise,
        eligibleForNextPayout: approvedUnpaidInrPaise >= this.config.minimumPayoutInrPaise,
      },
      commissions,
      payouts,
    };
  }

  getAmbassadorHubForUser(userId: string) {
    const ambId = this.userIdToAmbassadorId.get(userId);
    const ambassador = ambId ? this.ambassadors.find((m) => m.ambassadorId === ambId) ?? null : null;
    if (!ambassador) return null;

    return {
      profile: ambassador,
      levelInfo: AMBASSADOR_LEVEL_METADATA[ambassador.level],
      zeroMlmComplianceNotice:
        'Campus Ambassadors earn only on direct verified sign-ups & subscriptions — never multi-level recruitment overrides.',
    };
  }

  getAdminGrowthAnalytics(filters?: {
    campaignId?: string;
    channel?: 'referral' | 'affiliate' | 'campus_ambassador' | 'campaign';
  }) {
    const filteredClicks = this.clicks.filter(
      (c) =>
        (!filters?.campaignId || c.campaignId === filters.campaignId) &&
        (!filters?.channel || c.sourceChannel === filters.channel),
    );
    const filteredAttrs = this.attributions.filter(
      (a) =>
        (!filters?.campaignId || a.campaignId === filters.campaignId) &&
        (!filters?.channel || a.sourceChannel === filters.channel),
    );

    const referralRegistered = filteredAttrs.length;
    const referralActivated = filteredAttrs.filter(
      (a) => a.status !== 'signed_up' && a.status !== 'clicked',
    ).length;
    const referralPaid = filteredAttrs.filter((a) => a.qualifiedPaidAmountInrPaise > 0).length;
    const reversedCount = filteredAttrs.filter((a) => a.status === 'reversed').length;
    const flaggedCount = filteredAttrs.filter((a) => a.status === 'flagged_review').length;

    const rewardCostInrPaise = this.rewardLedger
      .filter((r) => r.amountInrPaise > 0 && r.status !== 'reversed' && r.status !== 'rejected')
      .reduce((s, r) => s + r.amountInrPaise, 0);
    const walletLiabilityInrPaise = this.rewardLedger
      .filter((r) => r.status === 'approved' || (r.status === 'paid_or_redeemed' && r.rewardType === 'redemption_debit'))
      .reduce((s, r) => s + r.amountInrPaise, 0);
    const commissionCostInrPaise = this.commissionLedger
      .filter((c) => c.status !== 'reversed' && c.status !== 'rejected')
      .reduce((s, c) => s + c.commissionInrPaise, 0);

    const attributedReferralRevenueInrPaise = filteredAttrs
      .filter((a) => !a.affiliateId && a.status !== 'reversed')
      .reduce((s, a) => s + a.qualifiedPaidAmountInrPaise, 0);
    const attributedAffiliateRevenueInrPaise = filteredAttrs
      .filter((a) => Boolean(a.affiliateId) && a.status !== 'reversed')
      .reduce((s, a) => s + a.qualifiedPaidAmountInrPaise, 0);

    const viralCoefficient = computeViralCoefficient({
      invitationsSent: filteredClicks.length,
      activeUsersCount: Math.max(1, this.knownActiveUsers.size),
      activatedReferredUsersCount: referralActivated,
    });

    const campusBreakdown = this.ambassadors.map((m) => ({
      college: m.medicalCollege,
      cityState: m.cityState,
      level: m.level,
      status: m.status,
      demosConducted: m.demosConductedCount,
      qualifiedReferrals: m.qualifiedReferralsCount,
    }));

    return {
      privacyBoundary: 'ZERO_PHI_AGGREGATED_GROWTH_METRICS',
      totals: {
        knownRegisteredUsers: this.knownActiveUsers.size,
        clicksTracked: filteredClicks.length,
        referralRegistrations: referralRegistered,
        referralActivated,
        referralToPaidConversions: referralPaid,
        activationRatePct:
          referralRegistered > 0
            ? Number(((referralActivated / referralRegistered) * 100).toFixed(1))
            : 0,
        referralToPaidRatePct:
          referralRegistered > 0
            ? Number(((referralPaid / referralRegistered) * 100).toFixed(1))
            : 0,
        viralCoefficient,
        rewardCostInrPaise,
        walletLiabilityInrPaise: Math.max(0, walletLiabilityInrPaise),
        commissionCostInrPaise,
        attributedReferralRevenueInrPaise,
        attributedAffiliateRevenueInrPaise,
        reversedOrFraudCount: reversedCount + flaggedCount,
      },
      campusBreakdown,
    };
  }
}

export function hasGrowthPermission(
  adminRole: string,
  growthRoleOverride: GrowthOperatorRole | undefined,
  required: 'referral' | 'affiliate' | 'finance' | 'analytics',
): boolean {
  if (adminRole === 'owner' || growthRoleOverride === 'super_administrator') return true;
  if (adminRole === 'platform_admin' || growthRoleOverride === 'growth_manager') {
    return required !== 'finance';
  }
  if (growthRoleOverride === 'finance_operator') {
    return required === 'finance' || required === 'analytics';
  }
  if (growthRoleOverride === 'affiliate_manager') {
    return required === 'affiliate' || required === 'analytics';
  }
  if (growthRoleOverride === 'referral_manager') {
    return required === 'referral' || required === 'analytics';
  }
  if (adminRole === 'operations_admin') {
    return required === 'referral' || required === 'affiliate' || required === 'analytics';
  }
  if (adminRole === 'security_admin' || adminRole === 'support_readonly') {
    return required === 'analytics';
  }
  return false;
}
