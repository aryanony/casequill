/**
 * CaseQuill Client-Side Cross-Surface Growth Store.
 *
 * Keeps Public Website (/referral-programme, /affiliate, /campus-ambassador),
 * Clinical App (Referrals dashboard, active 7-day Plus trial, Wallet Checkout credit),
 * and Admin Panel (Growth & Marketing Centre) synchronized in real time via localStorage
 * and BroadcastChannel while syncing cleanly with /api/v1/growth/* when authenticated online.
 *
 * Privacy & Security Invariants:
 * - Zero patient data, clinical case content, emails, or usernames stored inside URLs or share messages.
 * - Client state acts strictly as UX/local-preview persistence; server endpoints remain authoritative.
 * - Wallet credits are non-withdrawable CaseQuill subscription credits.
 */

import { useEffect, useState } from 'react';
import {
  AFFILIATE_TIER_METADATA,
  DEFAULT_GROWTH_CAMPAIGNS,
  DEFAULT_GROWTH_EXPERIMENTS,
  computeAffiliateCommissionPaise,
  computeNetCommissionablePaise,
  computeViralCoefficient,
  createDefaultGrowthProgrammeConfig,
  generateDeterministicReferralCode,
  type PromoAssetTemplate,
} from '@casequill/config';
import type {
  AffiliateProfile,
  AffiliateTier,
  AmbassadorLevel,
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
import { readCouponsStore, saveCouponsStore } from './pricing-store.ts';

const GROWTH_STATE_KEY = 'casequill.growth.ecosystem.v1';
const PENDING_REF_ATTR_KEY = 'casequill.growth.pending_ref.v1';
const GROWTH_CHANNEL_NAME = 'casequill-growth-sync';
const GROWTH_EVENT_NAME = 'casequill:growth-updated';

export interface ActiveFriendPreviewState {
  planTier: PlanTier;
  codeUsed: string;
  grantedAt: string;
  expiresAt: string;
  autoConvertsToPaid: false;
  expiryReminderNotified: boolean;
}

export interface GrowthDisputeItem {
  disputeId: string;
  userIdHash: string;
  category: 'missing_referral' | 'pending_wallet_credit' | 'commission_query' | 'ambassador_certificate';
  summary: string;
  status: 'open' | 'under_review' | 'resolved';
  createdAt: string;
}

export interface GrowthAuditItem {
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

export interface LocalGrowthEcosystemState {
  config: GrowthProgrammeConfig;
  campaigns: GrowthCampaign[];
  experiments: GrowthExperiment[];
  myUserSeed: string;
  myReferralCode: string;
  activeFriendPreview: ActiveFriendPreviewState | null;
  affiliates: AffiliateProfile[];
  myAffiliateId: string | null;
  ambassadors: CampusAmbassadorProfile[];
  myAmbassadorId: string | null;
  clicksCount: number;
  attributions: ReferralAttributionRecord[];
  rewardLedger: RewardLedgerEntry[];
  commissionLedger: CommissionLedgerEntry[];
  payouts: PayoutRecord[];
  disputes: GrowthDisputeItem[];
  auditLogs: GrowthAuditItem[];
  updatedAt: string;
}

export interface PendingReferralCapture {
  code: string;
  campaignSlug: string | null;
  capturedAt: string;
}

function canUseDomStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function broadcastGrowthUpdate(reason: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(GROWTH_EVENT_NAME, { detail: { reason } }));
  } catch {
    // ignore
  }
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(GROWTH_CHANNEL_NAME);
      ch.postMessage({ reason, at: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

export function createInitialGrowthState(userSeed = 'local_learner_workspace'): LocalGrowthEcosystemState {
  const code = generateDeterministicReferralCode(userSeed, 'CQ');
  return {
    config: createDefaultGrowthProgrammeConfig(),
    campaigns: cloneJson(Array.from(DEFAULT_GROWTH_CAMPAIGNS)),
    experiments: cloneJson(Array.from(DEFAULT_GROWTH_EXPERIMENTS)),
    myUserSeed: userSeed,
    myReferralCode: code,
    activeFriendPreview: null,
    affiliates: [],
    myAffiliateId: null,
    ambassadors: [],
    myAmbassadorId: null,
    clicksCount: 0,
    attributions: [],
    rewardLedger: [],
    commissionLedger: [],
    payouts: [],
    disputes: [],
    auditLogs: [],
    updatedAt: new Date().toISOString(),
  };
}

export function readGrowthState(): LocalGrowthEcosystemState {
  if (!canUseDomStorage()) return createInitialGrowthState();
  try {
    const raw = window.localStorage.getItem(GROWTH_STATE_KEY);
    if (!raw) return createInitialGrowthState();
    const parsed = JSON.parse(raw) as LocalGrowthEcosystemState;
    if (!parsed || !parsed.config || !parsed.myReferralCode) {
      return createInitialGrowthState();
    }
    return parsed;
  } catch {
    return createInitialGrowthState();
  }
}

export function writeGrowthState(
  updater: (prev: LocalGrowthEcosystemState) => LocalGrowthEcosystemState,
  reason = 'updated',
): LocalGrowthEcosystemState {
  const next = {
    ...updater(readGrowthState()),
    updatedAt: new Date().toISOString(),
  };
  if (canUseDomStorage()) {
    window.localStorage.setItem(GROWTH_STATE_KEY, JSON.stringify(next));
  }
  broadcastGrowthUpdate(reason);
  return next;
}

export function capturePendingReferralFromQuery(codeInput: string, campaignSlug: string | null = null): void {
  const cleaned = codeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 28);
  if (!cleaned || cleaned.length < 4 || !canUseDomStorage()) return;
  const payload: PendingReferralCapture = {
    code: cleaned,
    campaignSlug: campaignSlug ? campaignSlug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64) : null,
    capturedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(PENDING_REF_ATTR_KEY, JSON.stringify(payload));
  writeGrowthState((prev) => ({ ...prev, clicksCount: prev.clicksCount + 1 }), 'referral_click');
}

export function readPendingReferralCapture(): PendingReferralCapture | null {
  if (!canUseDomStorage()) return null;
  try {
    const raw = window.localStorage.getItem(PENDING_REF_ATTR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingReferralCapture;
    return parsed?.code ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPendingReferralCapture(): void {
  if (!canUseDomStorage()) return;
  window.localStorage.removeItem(PENDING_REF_ATTR_KEY);
}

/**
 * Computes available (non-expired, non-reversed), pending, and redeemed wallet balances in integer INR paise.
 */
export function computeLocalWalletSummary(state: LocalGrowthEcosystemState): {
  availableBalanceInrPaise: number;
  pendingBalanceInrPaise: number;
  lifetimeEarnedInrPaise: number;
  lifetimeRedeemedInrPaise: number;
} {
  const nowIso = new Date().toISOString();
  let available = 0;
  let pending = 0;
  let lifetimeEarned = 0;
  let lifetimeRedeemed = 0;

  for (const e of state.rewardLedger) {
    const expired = e.expiresAt !== null && e.expiresAt <= nowIso;
    if (e.status === 'pending') {
      pending += Math.max(0, e.amountInrPaise);
    } else if (e.status === 'approved' && !expired) {
      available += e.amountInrPaise;
      if (e.amountInrPaise > 0) lifetimeEarned += e.amountInrPaise;
    } else if (e.status === 'paid_or_redeemed') {
      if (e.rewardType === 'redemption_debit') {
        available += e.amountInrPaise;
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
  };
}

/**
 * Activates a friend's 7-day Plus preview (no card required, zero auto-conversion)
 * when claiming a referral code that isn't their own personal code.
 */
export function claimFriendReferralLocally(params: {
  codeInput: string;
  campaignSlug?: string | null;
}): { ok: true; expiresAt: string; codeUsed: string } | { ok: false; message: string } {
  const state = readGrowthState();
  const normalized = params.codeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');

  if (!state.config.referralProgrammeEnabled) {
    return { ok: false, message: 'Referral programme is currently paused by administrators.' };
  }
  if (!/^CQ-[A-Z0-9-]{4,24}$/.test(normalized)) {
    return { ok: false, message: 'Please enter a valid CaseQuill invite code (format: CQ-XXXXXX).' };
  }
  if (normalized === state.myReferralCode) {
    return {
      ok: false,
      message: 'Self-referrals are blocked: you cannot claim your own personal referral code.',
    };
  }
  if (state.activeFriendPreview && state.activeFriendPreview.expiresAt > new Date().toISOString()) {
    return {
      ok: false,
      message: `A ${state.config.friendPreviewDays}-day friend preview (${state.activeFriendPreview.codeUsed}) is already active on your workspace.`,
    };
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + Math.max(1, state.config.friendPreviewDays) * 86_400_000,
  ).toISOString();

  writeGrowthState((prev) => ({
    ...prev,
    activeFriendPreview: {
      planTier: prev.config.friendPreviewPlanTier,
      codeUsed: normalized,
      grantedAt: now.toISOString(),
      expiresAt,
      autoConvertsToPaid: false,
      expiryReminderNotified: false,
    },
  }), 'friend_preview_claimed');

  clearPendingReferralCapture();
  return { ok: true, expiresAt, codeUsed: normalized };
}

export function debitLocalWalletCredit(amountPaise: number, note: string): number {
  const state = readGrowthState();
  const summary = computeLocalWalletSummary(state);
  const applied = Math.min(summary.availableBalanceInrPaise, Math.max(0, Math.trunc(amountPaise)));
  if (applied <= 0) return 0;

  const nowIso = new Date().toISOString();
  writeGrowthState((prev) => ({
    ...prev,
    rewardLedger: [
      {
        entryId: `rwd_${Date.now().toString(36)}`,
        beneficiaryUserHash: 'usr_local',
        sourceAttributionId: null,
        idempotencyKey: `local_debit_${Date.now()}`,
        rewardType: 'redemption_debit',
        amountInrPaise: -applied,
        status: 'paid_or_redeemed',
        note,
        createdAt: nowIso,
        approvedAt: nowIso,
        settledAt: nowIso,
        expiresAt: null,
        reversalRefId: null,
      },
      ...prev.rewardLedger,
    ],
  }), 'wallet_debited');
  return applied;
}

export function submitAffiliateApplicationLocally(input: {
  displayName: string;
  channelName: string;
  channelType: AffiliateProfile['channelType'];
  channelUrl: string;
  tier: AffiliateTier;
  requestedCouponCode?: string;
  disclosureAccepted: boolean;
}): { ok: true; profile: AffiliateProfile } | { ok: false; message: string } {
  const state = readGrowthState();
  if (!state.config.affiliateProgrammeEnabled) {
    return { ok: false, message: 'Affiliate applications are temporarily paused.' };
  }
  if (!input.disclosureAccepted) {
    return { ok: false, message: 'Please confirm partner advertising disclosure compliance.' };
  }

  const meta = AFFILIATE_TIER_METADATA[input.tier];
  const profile: AffiliateProfile = {
    affiliateId: `aff_${Date.now().toString(36)}`,
    ownerUserHash: 'usr_local',
    displayName: input.displayName.trim(),
    channelName: input.channelName.trim(),
    channelType: input.channelType,
    channelUrl: input.channelUrl.trim(),
    tier: input.tier,
    status: 'pending',
    referralCode: state.myReferralCode,
    personalCouponCode: input.requestedCouponCode
      ? input.requestedCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16)
      : null,
    commissionBps: state.config.defaultCommissionBpsByTier[input.tier] ?? meta.defaultCommissionBps,
    commissionDurationMonths: state.config.defaultCommissionDurationMonths,
    payoutMethodVerified: false,
    payoutMethodType: 'pending_verification',
    payoutHandleMasked: 'Pending verification',
    disclosureAccepted: true,
    createdAt: new Date().toISOString(),
    approvedAt: null,
  };

  writeGrowthState((prev) => ({
    ...prev,
    affiliates: [profile, ...prev.affiliates.filter((a) => a.affiliateId !== prev.myAffiliateId)],
    myAffiliateId: profile.affiliateId,
  }), 'affiliate_applied');

  return { ok: true, profile };
}

export function submitAmbassadorApplicationLocally(input: {
  applicantName: string;
  medicalCollege: string;
  cityState: string;
  academicCohort: CampusAmbassadorProfile['academicCohort'];
  complianceConfirmed: boolean;
}): { ok: true; profile: CampusAmbassadorProfile } | { ok: false; message: string } {
  const state = readGrowthState();
  if (!state.config.ambassadorProgrammeEnabled) {
    return { ok: false, message: 'Campus Ambassador applications are temporarily paused.' };
  }
  if (!input.complianceConfirmed) {
    return { ok: false, message: 'Please accept the ethical campus & zero-clinical-claims pledge.' };
  }

  const profile: CampusAmbassadorProfile = {
    ambassadorId: `amb_${Date.now().toString(36)}`,
    ownerUserHash: 'usr_local',
    applicantName: input.applicantName.trim(),
    medicalCollege: input.medicalCollege.trim(),
    cityState: input.cityState.trim(),
    academicCohort: input.academicCohort,
    level: 'campus_representative',
    status: 'pending',
    referralCode: state.myReferralCode,
    commissionBps: state.config.defaultCommissionBpsByTier.campus_ambassador,
    demosConductedCount: 0,
    qualifiedReferralsCount: 0,
    complianceConfirmed: true,
    requirementsCompletedForCert: false,
    certificateIssuedAt: null,
    certificateId: null,
    createdAt: new Date().toISOString(),
  };

  writeGrowthState((prev) => ({
    ...prev,
    ambassadors: [profile, ...prev.ambassadors.filter((m) => m.ambassadorId !== prev.myAmbassadorId)],
    myAmbassadorId: profile.ambassadorId,
  }), 'ambassador_applied');

  return { ok: true, profile };
}

export function adminReviewAffiliateLocally(params: {
  affiliateId: string;
  decision: AffiliateProfile['status'];
  tier?: AffiliateTier;
  commissionBps?: number;
  personalCouponCode?: string | null;
  reason: string;
}): void {
  const nowIso = new Date().toISOString();
  writeGrowthState((prev) => {
    const affiliates = prev.affiliates.map((a) => {
      if (a.affiliateId !== params.affiliateId) return a;
      const coupon =
        params.personalCouponCode !== undefined
          ? params.personalCouponCode
            ? params.personalCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16)
            : null
          : a.personalCouponCode;
      if (coupon && params.decision === 'approved') {
        const existingCoupons = readCouponsStore();
        if (!existingCoupons.some((c) => c.code.toUpperCase() === coupon)) {
          const newCoupon: CouponDefinition = {
            code: coupon,
            description: `Authorised affiliate code (${a.channelName})`,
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
          saveCouponsStore([newCoupon, ...existingCoupons]);
        }
      }
      return {
        ...a,
        status: params.decision,
        tier: params.tier ?? a.tier,
        commissionBps: params.commissionBps ?? a.commissionBps,
        personalCouponCode: coupon,
        approvedAt: params.decision === 'approved' ? a.approvedAt ?? nowIso : a.approvedAt,
      };
    });
    return {
      ...prev,
      affiliates,
      auditLogs: [
        {
          id: `gaud_${Date.now().toString(36)}`,
          timestamp: nowIso,
          actorHash: 'adm_local_ops',
          actorRole: 'growth_manager',
          action: `affiliate.${params.decision}`,
          resourceType: 'affiliate_profile',
          resourceId: params.affiliateId,
          reason: params.reason,
          outcome: 'allowed',
        },
        ...prev.auditLogs,
      ],
    };
  }, 'admin_affiliate_reviewed');
}

export function adminReviewAmbassadorLocally(params: {
  ambassadorId: string;
  decision?: CampusAmbassadorProfile['status'];
  level?: AmbassadorLevel;
  demosConductedCount?: number;
  requirementsCompletedForCert?: boolean;
  issueCertificate?: boolean;
  reason: string;
}): { ok: true } | { ok: false; message: string } {
  const state = readGrowthState();
  const target = state.ambassadors.find((m) => m.ambassadorId === params.ambassadorId);
  if (!target) return { ok: false, message: 'Ambassador record not found.' };

  const nextStatus = params.decision ?? target.status;
  const nextReqCompleted = params.requirementsCompletedForCert ?? target.requirementsCompletedForCert;
  if (params.issueCertificate && (nextStatus !== 'approved' || !nextReqCompleted)) {
    return {
      ok: false,
      message: 'Verified certificate cannot be issued until ambassador is Approved and completion requirements are checked.',
    };
  }

  const nowIso = new Date().toISOString();
  writeGrowthState((prev) => ({
    ...prev,
    ambassadors: prev.ambassadors.map((m) =>
      m.ambassadorId === params.ambassadorId
        ? {
            ...m,
            status: nextStatus,
            level: params.level ?? m.level,
            demosConductedCount: params.demosConductedCount ?? m.demosConductedCount,
            requirementsCompletedForCert: nextReqCompleted,
            certificateIssuedAt: params.issueCertificate ? m.certificateIssuedAt ?? nowIso : m.certificateIssuedAt,
            certificateId: params.issueCertificate
              ? m.certificateId ?? `CQ-CERT-${new Date().getFullYear()}-${m.ambassadorId.slice(-5).toUpperCase()}`
              : m.certificateId,
          }
        : m,
    ),
    auditLogs: [
      {
        id: `gaud_${Date.now().toString(36)}`,
        timestamp: nowIso,
        actorHash: 'adm_local_ops',
        actorRole: 'affiliate_manager',
        action: params.issueCertificate ? 'ambassador.certificate_issued' : 'ambassador.reviewed',
        resourceType: 'ambassador_profile',
        resourceId: params.ambassadorId,
        reason: params.reason,
        outcome: 'allowed',
      },
      ...prev.auditLogs,
    ],
  }), 'admin_ambassador_reviewed');

  return { ok: true };
}

export function adminAdjustWalletLocally(params: {
  amountInrPaise: number;
  note: string;
}): { ok: true } | { ok: false; message: string } {
  const state = readGrowthState();
  const wallet = computeLocalWalletSummary(state);
  if (wallet.availableBalanceInrPaise + params.amountInrPaise > state.config.maxWalletBalanceInrPaise) {
    return { ok: false, message: 'Adjustment exceeds maximum wallet cap.' };
  }
  const nowIso = new Date().toISOString();
  writeGrowthState((prev) => ({
    ...prev,
    rewardLedger: [
      {
        entryId: `rwd_${Date.now().toString(36)}`,
        beneficiaryUserHash: 'usr_local',
        sourceAttributionId: null,
        idempotencyKey: `adm_adj_${Date.now()}`,
        rewardType: 'admin_adjustment',
        amountInrPaise: Math.trunc(params.amountInrPaise),
        status: 'approved',
        note: params.note.trim(),
        createdAt: nowIso,
        approvedAt: nowIso,
        settledAt: null,
        expiresAt: new Date(Date.now() + prev.config.walletCreditExpiryDays * 86_400_000).toISOString(),
        reversalRefId: null,
      },
      ...prev.rewardLedger,
    ],
    auditLogs: [
      {
        id: `gaud_${Date.now().toString(36)}`,
        timestamp: nowIso,
        actorHash: 'adm_local_ops',
        actorRole: 'finance_operator',
        action: 'wallet.manual_adjustment',
        resourceType: 'reward_ledger',
        resourceId: 'usr_local',
        reason: params.note.trim(),
        outcome: 'allowed',
      },
      ...prev.auditLogs,
    ],
  }), 'admin_wallet_adjusted');
  return { ok: true };
}

export function adminRecordPayoutBatchLocally(params: {
  affiliateId: string;
  periodLabel: string;
  payoutMethod: 'upi' | 'bank_neft';
  destinationMasked: string;
  reason: string;
}): { ok: true; payout: PayoutRecord } | { ok: false; message: string } {
  const state = readGrowthState();
  const eligible = state.commissionLedger.filter(
    (c) => c.affiliateId === params.affiliateId && c.status === 'approved' && !c.payoutBatchId,
  );
  const totalInrPaise = eligible.reduce((s, c) => s + c.commissionInrPaise, 0);
  if (totalInrPaise < state.config.minimumPayoutInrPaise) {
    return {
      ok: false,
      message: `Approved unpaid balance is below minimum ₹${Math.floor(state.config.minimumPayoutInrPaise / 100)} payout threshold.`,
    };
  }
  const now = new Date();
  const nowIso = now.toISOString();
  const payout: PayoutRecord = {
    payoutId: `pay_${Date.now().toString(36)}`,
    affiliateId: params.affiliateId,
    periodLabel: params.periodLabel,
    totalInrPaise,
    payoutMethod: params.payoutMethod,
    destinationMasked: params.destinationMasked,
    status: 'approved_manual_review',
    commissionEntryIds: eligible.map((e) => e.entryId),
    statementNumber: `CQ-PAY-${now.getFullYear()}-${String(state.payouts.length + 1).padStart(4, '0')}`,
    createdAt: nowIso,
    approvedAt: nowIso,
    paidAt: null,
    notes: params.reason,
  };
  writeGrowthState((prev) => ({
    ...prev,
    commissionLedger: prev.commissionLedger.map((c) =>
      eligible.some((e) => e.entryId === c.entryId) ? { ...c, payoutBatchId: payout.payoutId } : c,
    ),
    payouts: [payout, ...prev.payouts],
    auditLogs: [
      {
        id: `gaud_${Date.now().toString(36)}`,
        timestamp: nowIso,
        actorHash: 'adm_local_ops',
        actorRole: 'finance_operator',
        action: 'payout.batch_approved',
        resourceType: 'payout_record',
        resourceId: payout.payoutId,
        reason: params.reason,
        outcome: 'allowed',
      },
      ...prev.auditLogs,
    ],
  }), 'admin_payout_created');
  return { ok: true, payout };
}

export function computeHonestGrowthMetrics(state: LocalGrowthEcosystemState) {
  const wallet = computeLocalWalletSummary(state);
  const qualifiedReferrals = state.attributions.filter((a) => a.status === 'qualified').length;
  const pendingReferrals = state.attributions.filter(
    (a) =>
      a.status === 'signed_up' ||
      a.status === 'verified_onboarded' ||
      a.status === 'preview_active' ||
      a.status === 'paid_pending_review',
  ).length;
  const flaggedOrReversed = state.attributions.filter(
    (a) => a.status === 'flagged_review' || a.status === 'reversed',
  ).length;
  const commissionTotalPaise = state.commissionLedger
    .filter((c) => c.status !== 'reversed' && c.status !== 'rejected')
    .reduce((s, c) => s + c.commissionInrPaise, 0);
  const rewardCostPaise = state.rewardLedger
    .filter((r) => r.amountInrPaise > 0 && r.status !== 'reversed' && r.status !== 'rejected')
    .reduce((s, r) => s + r.amountInrPaise, 0);
  const attributedSalesPaise = state.attributions
    .filter((a) => a.status !== 'reversed')
    .reduce((s, a) => s + a.qualifiedPaidAmountInrPaise, 0);

  return {
    wallet,
    qualifiedReferrals,
    pendingReferrals,
    flaggedOrReversed,
    commissionTotalPaise,
    rewardCostPaise,
    attributedSalesPaise,
    viralCoefficient: computeViralCoefficient({
      invitationsSent: state.clicksCount,
      activeUsersCount: Math.max(1, state.attributions.length + 1),
      activatedReferredUsersCount: state.attributions.filter((a) => a.status !== 'signed_up').length,
    }),
  };
}

export function useGrowthState(): LocalGrowthEcosystemState {
  const [state, setState] = useState<LocalGrowthEcosystemState>(() => readGrowthState());

  useEffect(() => {
    const sync = () => setState(readGrowthState());
    const onCustom = () => sync();
    const onStorage = (ev: StorageEvent) => {
      if (!ev.key || ev.key === GROWTH_STATE_KEY) sync();
    };
    window.addEventListener(GROWTH_EVENT_NAME, onCustom);
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(GROWTH_CHANNEL_NAME);
        channel.onmessage = () => sync();
      }
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener(GROWTH_EVENT_NAME, onCustom);
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, []);

  return state;
}

export function generatePromoCardSvgString(params: {
  asset: PromoAssetTemplate;
  referralCode: string;
  referralUrl: string;
}): string {
  const isStory = params.asset.category === 'story_card';
  const width = isStory ? 720 : 840;
  const height = isStory ? 1280 : 1120;
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#073A37"/>
      <stop offset="100%" stop-color="#0F6B66"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect x="44" y="44" width="${width - 88}" height="${height - 88}" rx="28" fill="#FFFFFF" fill-opacity="0.06" stroke="#72C8C0" stroke-opacity="0.35"/>
  <text x="80" y="130" fill="#72C8C0" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" letter-spacing="2">CASEQUILL · CLINICAL LEARNING WORKSPACE</text>
  <text x="80" y="210" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="44" font-weight="700">${esc(params.asset.title)}</text>
  <text x="80" y="285" fill="#D2F2EE" font-family="system-ui, -apple-system, sans-serif" font-size="24">Structured Ward Capture · 9 Explicit Fact States · Offline PWA</text>
  <rect x="80" y="360" width="${width - 160}" height="240" rx="22" fill="#FFFFFF"/>
  <text x="115" y="425" fill="#526571" font-family="system-ui, sans-serif" font-size="20" font-weight="600">INVITE CODE (ZERO PATIENT DATA)</text>
  <text x="115" y="505" fill="#0F6B66" font-family="monospace" font-size="52" font-weight="800">${esc(params.referralCode)}</text>
  <text x="115" y="555" fill="#172B36" font-family="system-ui, sans-serif" font-size="20">${esc(params.referralUrl)}</text>
  <text x="80" y="${height - 170}" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="24" font-weight="600">7-Day Plus Preview · Free Forever Offline Workspace · No Card Required</text>
  <text x="80" y="${height - 115}" fill="#A6DDD7" font-family="system-ui, sans-serif" font-size="18">Educational study tool only — not an EHR or diagnostic tool.</text>
</svg>`;
}

export function estimatePartnerCommissionForCalculator(params: {
  monthlySignups: number;
  planPriceInrPaise: number;
  taxRatePct?: number;
  commissionBps: number;
}): {
  grossPaise: number;
  netCommissionablePaise: number;
  estimatedCommissionPaise: number;
} {
  const grossPaise = Math.max(0, Math.trunc(params.monthlySignups)) * Math.max(0, Math.trunc(params.planPriceInrPaise));
  const rate = params.taxRatePct ?? 18;
  const taxPaise = Math.floor((grossPaise * rate) / (100 + rate));
  const netCommissionablePaise = computeNetCommissionablePaise({
    grossCollectedInrPaise: grossPaise,
    taxInrPaise: taxPaise,
  });
  const estimatedCommissionPaise = computeAffiliateCommissionPaise({
    netCommissionableInrPaise: netCommissionablePaise,
    commissionBps: params.commissionBps,
    maxCommissionPerConversionInrPaise: 50_000_000,
  });
  return {
    grossPaise,
    netCommissionablePaise,
    estimatedCommissionPaise,
  };
}
