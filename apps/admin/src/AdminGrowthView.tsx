import React, { useMemo, useState } from 'react';
import {
  AFFILIATE_TIER_METADATA,
  AMBASSADOR_LEVEL_METADATA,
  GROWTH_ROLE_PERMISSIONS,
  formatInrFromPaise,
} from '@casequill/config';
import type {
  AffiliateProfile,
  AmbassadorLevel,
  AttributionConflictPolicy,
  GrowthCampaign,
  GrowthExperiment,
  PlanTier,
} from '@casequill/schemas';
import { SelectDropdown, ToggleSwitch } from '@casequill/ui';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Gift,
  GraduationCap,
  IndianRupee,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  adminAdjustWalletLocally,
  adminRecordPayoutBatchLocally,
  adminReviewAffiliateLocally,
  adminReviewAmbassadorLocally,
  computeHonestGrowthMetrics,
  useGrowthState,
  writeGrowthState,
} from '../../app/src/lib/growth-store.ts';
import type { AdminEnv, AdminRole } from './admin-store.ts';

export interface AdminGrowthViewProps {
  activeEnv: AdminEnv;
  previewRole: AdminRole;
  onGuardMutation: (
    allowedRoles: AdminRole[],
    action: string,
    target: string,
    targetEnv: AdminEnv | 'global',
  ) => boolean;
  onAudit: (entry: {
    action: string;
    target: string;
    environment: AdminEnv | 'global';
    reason: string;
    outcome: 'allowed' | 'denied';
  }) => void;
  onNotice: (notice: { kind: 'ok' | 'error'; message: string }) => void;
}

type GrowthSubTab =
  | 'referrals_rules'
  | 'affiliates_payouts'
  | 'campus_ambassadors'
  | 'campaigns_assets'
  | 'wallet_experiments'
  | 'analytics_rbac';

export const AdminGrowthView: React.FC<AdminGrowthViewProps> = ({
  activeEnv,
  onGuardMutation,
  onAudit,
  onNotice,
}) => {
  const growth = useGrowthState();
  const metrics = useMemo(() => computeHonestGrowthMetrics(growth), [growth]);
  const [subTab, setSubTab] = useState<GrowthSubTab>('referrals_rules');

  // Local editable drafts synced cleanly when user saves rules
  const [draftConfig, setDraftConfig] = useState(() => growth.config);

  // Affiliate quick edit / coupon draft map
  const [couponDrafts, setCouponDrafts] = useState<Record<string, string>>({});
  const [commissionInputInr, setCommissionInputInr] = useState(550);

  // Campaign creator state
  const [newCampaignName, setNewCampaignName] = useState('');
  const [newCampaignSlug, setNewCampaignSlug] = useState('');
  const [newCampaignBudgetInr, setNewCampaignBudgetInr] = useState(15000);

  // Wallet manual adjustment state
  const [walletAdjInr, setWalletAdjInr] = useState(49);
  const [walletAdjReason, setWalletAdjReason] = useState('');

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'growth.config_update',
        'growth_programme_config',
        activeEnv,
      )
    ) {
      return;
    }

    const updatedConfig = {
      ...draftConfig,
      updatedAt: new Date().toISOString(),
    };

    writeGrowthState(
      (prev) => ({
        ...prev,
        config: updatedConfig,
        auditLogs: [
          {
            id: `gaud_${Date.now().toString(36)}`,
            timestamp: new Date().toISOString(),
            actorHash: 'adm_local_ops',
            actorRole: 'growth_manager',
            action: 'growth.config_update',
            resourceType: 'growth_programme_config',
            resourceId: 'singleton',
            reason: 'Updated referral/affiliate rules dynamically in Admin Growth Centre',
            outcome: 'allowed',
          },
          ...prev.auditLogs,
        ],
      }),
      'admin_growth_config_saved',
    );

    onAudit({
      action: 'growth.config_update',
      target: 'growth_programme_config',
      environment: activeEnv,
      reason: 'Published updated referral reward, friend preview, and cap rules live',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: 'Saved and synced Growth & Referral rules across Public Site, App & Checkout.',
    });
  };

  const handleReviewAffiliate = (
    affiliate: AffiliateProfile,
    decision: AffiliateProfile['status'],
  ) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        `affiliate.${decision}`,
        affiliate.affiliateId,
        activeEnv,
      )
    ) {
      return;
    }
    const assignedCoupon = (couponDrafts[affiliate.affiliateId] ?? affiliate.personalCouponCode ?? '').trim();
    adminReviewAffiliateLocally({
      affiliateId: affiliate.affiliateId,
      decision,
      personalCouponCode: assignedCoupon || null,
      reason: `Admin marked affiliate ${decision}`,
    });
    onAudit({
      action: `affiliate.${decision}`,
      target: affiliate.affiliateId,
      environment: activeEnv,
      reason: `Affiliate ${affiliate.channelName} marked ${decision}`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Affiliate "${affiliate.channelName}" marked ${decision}${
        assignedCoupon && decision === 'approved' ? ` with coupon ${assignedCoupon.toUpperCase()}` : ''
      }.`,
    });
  };

  const handleRecordSampleApprovedCommission = (affiliate: AffiliateProfile) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'commission.manual_approve',
        affiliate.affiliateId,
        activeEnv,
      )
    ) {
      return;
    }
    const amountPaise = Math.max(100, Math.round(commissionInputInr * 100));
    const grossPaise = amountPaise * 5;
    const taxPaise = Math.floor((grossPaise * 18) / 118);
    const netPaise = grossPaise - taxPaise;
    const nowIso = new Date().toISOString();
    writeGrowthState(
      (prev) => ({
        ...prev,
        commissionLedger: [
          {
            entryId: `comm_${Date.now().toString(36)}`,
            affiliateId: affiliate.affiliateId,
            sourceTransactionId: `tx_man_${Date.now().toString(36)}`,
            idempotencyKey: `man_${Date.now().toString(36)}`,
            grossCollectedInrPaise: grossPaise,
            taxExcludedInrPaise: taxPaise,
            netCommissionableInrPaise: netPaise,
            commissionBps: affiliate.commissionBps,
            commissionInrPaise: amountPaise,
            status: 'approved',
            payoutBatchId: null,
            reversalRefId: null,
            createdAt: nowIso,
            approvedAt: nowIso,
            settledAt: null,
          },
          ...prev.commissionLedger,
        ],
      }),
      'admin_commission_recorded',
    );
    onNotice({
      kind: 'ok',
      message: `Added ${formatInrFromPaise(amountPaise)} approved commission ready for payout batching.`,
    });
  };

  const handleCreatePayoutBatch = (affiliate: AffiliateProfile) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'payout.batch_create',
        affiliate.affiliateId,
        activeEnv,
      )
    ) {
      return;
    }
    const res = adminRecordPayoutBatchLocally({
      affiliateId: affiliate.affiliateId,
      periodLabel: new Date().toISOString().slice(0, 7),
      payoutMethod: 'bank_neft',
      destinationMasked: affiliate.payoutHandleMasked || 'Verified NEFT XXXX',
      reason: 'Monthly finance review batch',
    });
    if (!res.ok) {
      onNotice({ kind: 'error', message: res.message });
      return;
    }
    onAudit({
      action: 'payout.batch_create',
      target: res.payout.payoutId,
      environment: activeEnv,
      reason: `Approved manual payout batch ${res.payout.statementNumber}`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Created payout batch ${res.payout.statementNumber} (${formatInrFromPaise(res.payout.totalInrPaise)})`,
    });
  };

  const handleAmbassadorAction = (params: {
    ambassadorId: string;
    decision?: 'approved' | 'rejected' | 'paused';
    level?: AmbassadorLevel;
    incrementDemo?: number;
    requirementsCompletedForCert?: boolean;
    issueCertificate?: boolean;
    reason: string;
  }) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        params.issueCertificate ? 'ambassador.certificate_issue' : 'ambassador.update',
        params.ambassadorId,
        activeEnv,
      )
    ) {
      return;
    }
    const current = growth.ambassadors.find((m) => m.ambassadorId === params.ambassadorId);
    const res = adminReviewAmbassadorLocally({
      ambassadorId: params.ambassadorId,
      decision: params.decision,
      level: params.level,
      demosConductedCount:
        params.incrementDemo && current
          ? current.demosConductedCount + params.incrementDemo
          : undefined,
      requirementsCompletedForCert: params.requirementsCompletedForCert,
      issueCertificate: params.issueCertificate,
      reason: params.reason,
    });
    if (!res.ok) {
      onNotice({ kind: 'error', message: res.message });
      return;
    }
    onAudit({
      action: params.issueCertificate ? 'ambassador.certificate_issue' : 'ambassador.update',
      target: params.ambassadorId,
      environment: activeEnv,
      reason: params.reason,
      outcome: 'allowed',
    });
    onNotice({ kind: 'ok', message: params.reason });
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignName.trim() || !newCampaignSlug.trim()) return;
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'campaign.create',
        newCampaignSlug,
        activeEnv,
      )
    ) {
      return;
    }
    const now = new Date();
    const campaign: GrowthCampaign = {
      id: `cmp_${Date.now().toString(36)}`,
      slug: newCampaignSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      name: newCampaignName.trim(),
      description: 'Admin-created medical college & ward growth campaign.',
      campaignType: 'campus_ambassador',
      audience: 'MBBS Students & CRRI Interns',
      targetInstitution: null,
      startAt: now.toISOString(),
      endAt: new Date(now.getTime() + 60 * 86_400_000).toISOString(),
      rewardType: 'plus_preview_days',
      rewardValue: growth.config.friendPreviewDays,
      budgetInrPaise: Math.max(1000, Math.round(newCampaignBudgetInr * 100)),
      spentInrPaise: 0,
      maxRewards: 500,
      issuedRewardsCount: 0,
      eligiblePlans: ['starter', 'plus', 'pro'],
      linkedCouponCode: null,
      status: 'active',
      createdAt: now.toISOString(),
    };
    writeGrowthState(
      (prev) => ({ ...prev, campaigns: [campaign, ...prev.campaigns] }),
      'admin_campaign_created',
    );
    setNewCampaignName('');
    setNewCampaignSlug('');
    onNotice({ kind: 'ok', message: `Campaign "${campaign.name}" activated.` });
  };

  const handleAdjustWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (walletAdjReason.trim().length < 6) {
      onNotice({ kind: 'error', message: 'Enter a clear adjustment reason (>= 6 characters).' });
      return;
    }
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'wallet.manual_adjustment',
        'usr_local',
        activeEnv,
      )
    ) {
      return;
    }
    const res = adminAdjustWalletLocally({
      amountInrPaise: Math.round(walletAdjInr * 100),
      note: walletAdjReason.trim(),
    });
    if (!res.ok) {
      onNotice({ kind: 'error', message: res.message });
      return;
    }
    setWalletAdjReason('');
    onNotice({
      kind: 'ok',
      message: `Applied wallet adjustment (${formatInrFromPaise(Math.round(walletAdjInr * 100))}) cleanly.`,
    });
  };

  const handleExperimentStatus = (
    exp: GrowthExperiment,
    nextStatus: GrowthExperiment['status'],
  ) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'experiment.status_change',
        exp.experimentId,
        activeEnv,
      )
    ) {
      return;
    }
    writeGrowthState(
      (prev) => ({
        ...prev,
        experiments: prev.experiments.map((item) =>
          item.experimentId === exp.experimentId ? { ...item, status: nextStatus } : item,
        ),
      }),
      'admin_experiment_updated',
    );
    onNotice({ kind: 'ok', message: `Experiment "${exp.name}" updated to ${nextStatus}.` });
  };

  return (
    <div data-testid="admin-growth-view" className="space-y-5">
      {/* Header + Subtabs */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              <span>Growth, Referrals, Affiliates &amp; Campus Ambassadors Control Centre</span>
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Single source of truth synced live with public landing pages, in-app wallet, and checkout. Zero PII / Zero clinical records exposed.
            </p>
          </div>
          <span className="text-[11px] font-mono-code px-2.5 py-1 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] font-bold">
            Live Cross-Surface Sync Active
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#DFE7E7] dark:border-[#263B46]">
          {[
            ['referrals_rules', 'Referrals & Rules'],
            ['affiliates_payouts', 'Affiliates & Payouts'],
            ['campus_ambassadors', 'Campus Ambassadors'],
            ['campaigns_assets', 'Campaigns & Assets'],
            ['wallet_experiments', 'Wallet & Experiments'],
            ['analytics_rbac', 'Analytics & Permissions'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id as GrowthSubTab)}
              data-testid={`admin-growth-subtab-${id}`}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                subTab === id
                  ? 'bg-[#0F6B66] text-white'
                  : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* SUBTAB 1: REFERRALS & RULES */}
      {subTab === 'referrals_rules' && (
        <form
          onSubmit={handleSaveRules}
          data-testid="admin-growth-rules-form"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-5"
        >
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Referral Programme</span>
              <ToggleSwitch
                label={draftConfig.referralProgrammeEnabled ? 'Active' : 'Paused'}
                description=""
                checked={draftConfig.referralProgrammeEnabled}
                onChange={(checked) =>
                  setDraftConfig((p) => ({ ...p, referralProgrammeEnabled: checked }))
                }
              />
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Affiliate Programme</span>
              <ToggleSwitch
                label={draftConfig.affiliateProgrammeEnabled ? 'Active' : 'Paused'}
                description=""
                checked={draftConfig.affiliateProgrammeEnabled}
                onChange={(checked) =>
                  setDraftConfig((p) => ({ ...p, affiliateProgrammeEnabled: checked }))
                }
              />
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Campus Ambassadors</span>
              <ToggleSwitch
                label={draftConfig.ambassadorProgrammeEnabled ? 'Active' : 'Paused'}
                description=""
                checked={draftConfig.ambassadorProgrammeEnabled}
                onChange={(checked) =>
                  setDraftConfig((p) => ({ ...p, ambassadorProgrammeEnabled: checked }))
                }
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-semibold">
            <label className="space-y-1">
              <span>Friend Preview Days</span>
              <input
                type="number"
                min={1}
                max={30}
                value={draftConfig.friendPreviewDays}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    friendPreviewDays: Math.max(1, Number(e.target.value) || 7),
                  }))
                }
                data-testid="admin-input-friend-preview-days"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <div className="space-y-1 min-w-0">
              <span className="block">Friend Preview Plan Tier</span>
              <SelectDropdown<PlanTier>
                value={draftConfig.friendPreviewPlanTier}
                onChange={(val) =>
                  setDraftConfig((p) => ({
                    ...p,
                    friendPreviewPlanTier: val,
                  }))
                }
                ariaLabel="Friend Preview Plan Tier"
                size="sm"
                minWidthClass="min-w-0"
                className="w-full"
                options={[
                  { value: 'starter', label: 'Starter' },
                  { value: 'plus', label: 'Plus (Recommended)' },
                  { value: 'pro', label: 'Pro' },
                ]}
              />
            </div>

            <label className="space-y-1">
              <span>Referrer Wallet Reward (INR ₹)</span>
              <input
                type="number"
                min={0}
                max={1000}
                value={Math.floor(draftConfig.referrerRewardInrPaise / 100)}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    referrerRewardInrPaise: Math.max(0, Number(e.target.value) || 0) * 100,
                  }))
                }
                data-testid="admin-input-referrer-reward-inr"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <label className="space-y-1">
              <span>Refund Hold Window (Days)</span>
              <input
                type="number"
                min={0}
                max={60}
                value={draftConfig.refundReviewHoldDays}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    refundReviewHoldDays: Math.max(0, Number(e.target.value) || 14),
                  }))
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <label className="space-y-1">
              <span>Monthly Qualified Cap</span>
              <input
                type="number"
                min={1}
                max={100}
                value={draftConfig.monthlyReferralRewardCapCount}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    monthlyReferralRewardCapCount: Math.max(1, Number(e.target.value) || 15),
                  }))
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <label className="space-y-1">
              <span>Max Wallet Cap (INR ₹)</span>
              <input
                type="number"
                min={100}
                max={50000}
                value={Math.floor(draftConfig.maxWalletBalanceInrPaise / 100)}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    maxWalletBalanceInrPaise: Math.max(100, Number(e.target.value) || 2000) * 100,
                  }))
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <label className="space-y-1">
              <span>Min Affiliate Payout (INR ₹)</span>
              <input
                type="number"
                min={100}
                max={20000}
                value={Math.floor(draftConfig.minimumPayoutInrPaise / 100)}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    minimumPayoutInrPaise: Math.max(100, Number(e.target.value) || 500) * 100,
                  }))
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>

            <div className="space-y-1 min-w-0">
              <span className="block">Coupon vs Referral Overlap Policy</span>
              <SelectDropdown<AttributionConflictPolicy>
                value={draftConfig.attributionConflictPolicy}
                onChange={(val) =>
                  setDraftConfig((p) => ({
                    ...p,
                    attributionConflictPolicy: val,
                  }))
                }
                ariaLabel="Coupon vs Referral Overlap Policy"
                size="sm"
                minWidthClass="min-w-0"
                className="w-full"
                options={[
                  {
                    value: 'referral_for_preview_affiliate_for_sale',
                    label: 'Referral Preview · Affiliate Coupon on Sale',
                    description: 'Prevents double payout when coupon is used',
                  },
                  {
                    value: 'first_touch_preserved',
                    label: 'First-Touch Preserved',
                    description: 'Original invite link retains attribution',
                  },
                  {
                    value: 'explicit_last_touch_pre_signup',
                    label: 'Explicit Last-Touch Pre-Signup',
                    description: 'Latest explicit link before signup wins',
                  },
                ]}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="admin-save-growth-rules-btn"
              className="min-h-[42px] px-5 rounded-xl bg-[#0F6B66] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Sync Growth Rules Live
            </button>
          </div>
        </form>
      )}

      {/* SUBTAB 2: AFFILIATES & PAYOUTS */}
      {subTab === 'affiliates_payouts' && (
        <div data-testid="admin-growth-affiliates-tab" className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline text-base font-bold">
                Affiliate Applications &amp; Coupon Assignment ({growth.affiliates.length})
              </h3>
              <label className="flex items-center gap-2 text-xs">
                <span>Manual Approved Commission Test Entry (₹):</span>
                <input
                  type="number"
                  min={10}
                  value={commissionInputInr}
                  onChange={(e) => setCommissionInputInr(Number(e.target.value) || 0)}
                  className="w-24 min-h-[32px] px-2 rounded border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
                />
              </label>
            </div>

            {growth.affiliates.length === 0 ? (
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                No affiliate applications yet. Applicants submitting via /affiliate appear here for approval and coupon binding.
              </p>
            ) : (
              <div className="space-y-3">
                {growth.affiliates.map((aff) => {
                  const unpaidApproved = growth.commissionLedger
                    .filter(
                      (c) =>
                        c.affiliateId === aff.affiliateId &&
                        c.status === 'approved' &&
                        !c.payoutBatchId,
                    )
                    .reduce((s, c) => s + c.commissionInrPaise, 0);
                  return (
                    <div
                      key={aff.affiliateId}
                      data-testid={`admin-affiliate-row-${aff.affiliateId}`}
                      className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-headline text-sm font-bold">
                            {aff.displayName} · {aff.channelName} ({aff.channelType})
                          </div>
                          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] font-mono-code">
                            {aff.affiliateId} · {(aff.commissionBps / 100).toFixed(0)}% · Unpaid Approved:{' '}
                            {formatInrFromPaise(unpaidApproved)}
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-[11px] font-bold uppercase">
                          {aff.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={couponDrafts[aff.affiliateId] ?? aff.personalCouponCode ?? ''}
                          onChange={(e) =>
                            setCouponDrafts((p) => ({
                              ...p,
                              [aff.affiliateId]: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="Assign personal coupon (e.g. WARD20)"
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-mono-code text-xs uppercase"
                        />
                        <button
                          type="button"
                          onClick={() => handleReviewAffiliate(aff, 'approved')}
                          data-testid={`admin-approve-affiliate-${aff.affiliateId}`}
                          className="min-h-[34px] px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold cursor-pointer"
                        >
                          Approve &amp; Bind Coupon
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewAffiliate(aff, 'paused')}
                          className="min-h-[34px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
                        >
                          Pause
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRecordSampleApprovedCommission(aff)}
                          className="min-h-[34px] px-3 rounded-lg border border-[#0F6B66]/40 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
                        >
                          Record Approved Commission
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreatePayoutBatch(aff)}
                          data-testid={`admin-payout-batch-${aff.affiliateId}`}
                          className="min-h-[34px] px-3 rounded-lg bg-[#084E4A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Batch Payout (&ge; {formatInrFromPaise(growth.config.minimumPayoutInrPaise)})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {growth.payouts.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2">
              <h3 className="font-headline text-sm font-bold">Monthly Payout Statements</h3>
              <div className="space-y-2 text-xs font-mono-code">
                {growth.payouts.map((pay) => (
                  <div
                    key={pay.payoutId}
                    className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] p-3 flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      {pay.statementNumber} · {pay.periodLabel} · {pay.destinationMasked}
                    </span>
                    <span className="font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                      {formatInrFromPaise(pay.totalInrPaise)} ({pay.status})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: CAMPUS AMBASSADORS */}
      {subTab === 'campus_ambassadors' && (
        <div
          data-testid="admin-growth-ambassadors-tab"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4"
        >
          <h3 className="font-headline text-base font-bold">
            Campus Ambassador Applications &amp; Certificate Gating ({growth.ambassadors.length})
          </h3>
          {growth.ambassadors.length === 0 ? (
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              No campus ambassador applications recorded yet. Applications submitted via /campus-ambassador appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {growth.ambassadors.map((amb) => (
                <div
                  key={amb.ambassadorId}
                  className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-headline text-sm font-bold">
                        {amb.applicantName} · {amb.medicalCollege} ({amb.cityState})
                      </div>
                      <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                        Level: {AMBASSADOR_LEVEL_METADATA[amb.level].label} · Verified Demos:{' '}
                        {amb.demosConductedCount} · Completion Verified:{' '}
                        {amb.requirementsCompletedForCert ? 'YES' : 'NO'}
                        {amb.certificateId ? ` · Cert: ${amb.certificateId}` : ''}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-[11px] font-bold uppercase">
                      {amb.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleAmbassadorAction({
                          ambassadorId: amb.ambassadorId,
                          decision: 'approved',
                          reason: `Approved campus ambassador ${amb.applicantName}`,
                        })
                      }
                      className="min-h-[34px] px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAmbassadorAction({
                          ambassadorId: amb.ambassadorId,
                          incrementDemo: 1,
                          reason: `Verified +1 campus workshop demo for ${amb.applicantName}`,
                        })
                      }
                      className="min-h-[34px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
                    >
                      +1 Verified Demo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAmbassadorAction({
                          ambassadorId: amb.ambassadorId,
                          requirementsCompletedForCert: !amb.requirementsCompletedForCert,
                          reason: `Toggled completion verification for ${amb.applicantName}`,
                        })
                      }
                      className="min-h-[34px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
                    >
                      Toggle Completion Verified
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAmbassadorAction({
                          ambassadorId: amb.ambassadorId,
                          issueCertificate: true,
                          reason: `Issued verified certificate for ${amb.applicantName}`,
                        })
                      }
                      data-testid={`admin-issue-cert-${amb.ambassadorId}`}
                      className="min-h-[34px] px-3 rounded-lg bg-[#084E4A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Issue Verified Certificate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: CAMPAIGNS & ASSETS */}
      {subTab === 'campaigns_assets' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCampaign}
            className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 grid sm:grid-cols-4 gap-3 items-end"
          >
            <label className="space-y-1 text-xs font-semibold">
              <span>Campaign Name</span>
              <input
                type="text"
                required
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                placeholder="e.g. Ward Orientation Drive"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>URL Campaign Slug</span>
              <input
                type="text"
                required
                value={newCampaignSlug}
                onChange={(e) => setNewCampaignSlug(e.target.value)}
                placeholder="ward-orientation-2026"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Budget Cap (INR ₹)</span>
              <input
                type="number"
                min={1000}
                value={newCampaignBudgetInr}
                onChange={(e) => setNewCampaignBudgetInr(Number(e.target.value) || 0)}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-lg bg-[#0F6B66] text-white text-xs font-bold cursor-pointer"
            >
              Launch Campaign
            </button>
          </form>

          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2.5">
            {growth.campaigns.map((cmp) => (
              <div
                key={cmp.id}
                className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold">
                    {cmp.name} <span className="font-mono-code text-[#0F6B66]">({cmp.slug})</span>
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    Type: {cmp.campaignType.replace(/_/g, ' ')} · Budget: {formatInrFromPaise(cmp.budgetInrPaise)} · Rewards:{' '}
                    {cmp.issuedRewardsCount}/{cmp.maxRewards}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#E6F3F1] text-[#084E4A] text-[11px] font-bold uppercase">
                  {cmp.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 5: WALLET & EXPERIMENTS */}
      {subTab === 'wallet_experiments' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <form
            onSubmit={handleAdjustWallet}
            data-testid="admin-wallet-adjust-form"
            className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3"
          >
            <h3 className="font-headline text-sm font-bold flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#0F6B66]" aria-hidden="true" />
              <span>Manual Wallet Credit / Reversal Adjustment</span>
            </h3>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Current Available Local Wallet: {formatInrFromPaise(metrics.wallet.availableBalanceInrPaise)}
            </p>
            <label className="block space-y-1 text-xs font-semibold">
              <span>Amount (INR ₹, negative for reversal)</span>
              <input
                type="number"
                value={walletAdjInr}
                onChange={(e) => setWalletAdjInr(Number(e.target.value) || 0)}
                data-testid="admin-wallet-adj-inr"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code"
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold">
              <span>Mandatory Audit Reason *</span>
              <input
                type="text"
                required
                value={walletAdjReason}
                onChange={(e) => setWalletAdjReason(e.target.value)}
                placeholder="e.g. Verified missing attribution credit"
                data-testid="admin-wallet-adj-reason"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
              />
            </label>
            <button
              type="submit"
              data-testid="admin-wallet-adj-submit"
              className="min-h-[38px] px-4 rounded-lg bg-[#0F6B66] text-white text-xs font-bold cursor-pointer"
            >
              Post Audited Ledger Entry
            </button>
          </form>

          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-sm font-bold">Growth A/B Experiments</h3>
            <div className="space-y-2.5">
              {growth.experiments.map((exp) => (
                <div
                  key={exp.experimentId}
                  className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{exp.name}</span>
                    <span className="font-mono-code uppercase text-[11px] text-[#0F6B66]">
                      {exp.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    {exp.hypothesis}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['draft', 'running', 'rolled_out', 'rolled_back'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleExperimentStatus(exp, st)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            exp.status === st
                              ? 'bg-[#0F6B66] text-white'
                              : 'border border-[#DFE7E7] dark:border-[#263B46]'
                          }`}
                        >
                          {st.replace(/_/g, ' ')}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 6: ANALYTICS & RBAC */}
      {subTab === 'analytics_rbac' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            {[
              ['Clicks Captured', String(growth.clicksCount)],
              ['Qualified Paid Referrals', String(metrics.qualifiedReferrals)],
              ['Attributed Revenue', formatInrFromPaise(metrics.attributedSalesPaise)],
              ['Viral Coefficient (K)', metrics.viralCoefficient.toFixed(2)],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4"
              >
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">{label}</div>
                <div className="font-mono-code text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-1">
                  {val}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-sm font-bold">
              Least-Privilege Growth RBAC Matrix (Zero Clinical Note Access)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {Object.entries(GROWTH_ROLE_PERMISSIONS).map(([role, perms]) => (
                <div
                  key={role}
                  className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1"
                >
                  <div className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {role}
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    {perms.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
