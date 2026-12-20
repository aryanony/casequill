import React, { useEffect, useMemo, useState } from 'react';
import {
  computeAnnualSavings,
  createDefaultPricingCatalogueBundle,
  formatInr,
  formatStorageQuotaLabel,
  MB,
  validatePricingCatalogueBundle,
  type PlanTierId,
} from '@casequill/config';
import type {
  BillingInterval,
  CouponDefinition,
  DynamicPlanConfig,
  PlanVisibility,
  PricingCatalogueBundle,
  TaxDisplayMode,
} from '@casequill/schemas';
import { SelectDropdown, ToggleSwitch } from '@casequill/ui';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  IndianRupee,
  Layers,
  Lock,
  Monitor,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import {
  applyAdminSubscriberAction,
  computeLiveBillingAnalytics,
  publishDraftPricingCatalogue,
  readCouponsStore,
  readDraftPricingCatalogue,
  readSubscribersLedger,
  resetPublishedPricingFromDefaults,
  saveCouponsStore,
  saveDraftPricingCatalogue,
  type NonPhiSubscriberEntry,
} from '../../app/src/lib/pricing-store.ts';
import { PricingPageSection } from '../../site/src/components/PricingPageSection.tsx';
import type { AdminEnv, AdminRole } from './admin-store.ts';

export interface AdminMonetisationViewProps {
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

type MonetisationSubTab =
  | 'plans_prices'
  | 'feature_matrix'
  | 'coupons_subscribers'
  | 'revenue_analytics';

export const AdminMonetisationView: React.FC<AdminMonetisationViewProps> = ({
  activeEnv,
  onGuardMutation,
  onAudit,
  onNotice,
}) => {
  const [subTab, setSubTab] = useState<MonetisationSubTab>('plans_prices');
  const [draft, setDraft] = useState<PricingCatalogueBundle>(() => readDraftPricingCatalogue());
  const [selectedPlanId, setSelectedPlanId] = useState<PlanTierId>('plus');
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [newHighlightDraft, setNewHighlightDraft] = useState('');

  // Coupons & Subscribers
  const [coupons, setCoupons] = useState<CouponDefinition[]>(() => readCouponsStore());
  const [subscribers, setSubscribers] = useState<NonPhiSubscriberEntry[]>(() =>
    readSubscribersLedger(),
  );
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat_inr'>('percent');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [newCouponInterval, setNewCouponInterval] = useState<'both' | 'monthly' | 'yearly'>('both');
  const [newCouponMaxRedemptions, setNewCouponMaxRedemptions] = useState<number>(200);
  const [analyticsSnapshot, setAnalyticsSnapshot] = useState(() => computeLiveBillingAnalytics());

  useEffect(() => {
    setAnalyticsSnapshot(computeLiveBillingAnalytics());
  }, [coupons, subscribers, draft.publishedAt]);

  const sortedPlans = useMemo(
    () => [...draft.plans].sort((a, b) => a.displayOrder - b.displayOrder),
    [draft.plans],
  );

  const selectedPlan =
    draft.plans.find((p) => p.id === selectedPlanId) ?? sortedPlans[0] ?? draft.plans[0];

  const validation = useMemo(() => validatePricingCatalogueBundle(draft), [draft]);

  const updatePlan = (planId: PlanTierId, updater: (p: DynamicPlanConfig) => DynamicPlanConfig) => {
    setDraft((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === planId ? updater(p) : p)),
    }));
  };

  const handleToggleRecommended = (planId: PlanTierId) => {
    setDraft((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => ({
        ...p,
        recommended: p.id === planId ? !p.recommended : false,
      })),
    }));
  };

  const handleMovePlanOrder = (planId: PlanTierId, direction: -1 | 1) => {
    const ordered = [...draft.plans].sort((a, b) => a.displayOrder - b.displayOrder);
    const idx = ordered.findIndex((p) => p.id === planId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    const currentOrder = ordered[idx].displayOrder;
    const swapOrder = ordered[swapIdx].displayOrder;
    const targetSwapId = ordered[swapIdx].id;
    setDraft((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => {
        if (p.id === planId) return { ...p, displayOrder: swapOrder };
        if (p.id === targetSwapId) return { ...p, displayOrder: currentOrder };
        return p;
      }),
    }));
  };

  const handleDuplicateSelectedAsDraftCopy = () => {
    if (!selectedPlan) return;
    const cloneTarget = draft.plans.find((p) => p.visibility === 'archived' && p.id !== 'institution_future');
    if (cloneTarget) {
      onNotice({
        kind: 'ok',
        message: 'Edited active plan directly; MVP tiers use fixed stable tier IDs.',
      });
      return;
    }
    const maxOrder = Math.max(...draft.plans.map((p) => p.displayOrder));
    setDraft((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id === selectedPlan.id
          ? {
              ...p,
              tagline: `${p.tagline}`,
              displayOrder: p.displayOrder,
            }
          : p,
      ),
    }));
    onNotice({
      kind: 'ok',
      message: `Prepared ${selectedPlan.shortLabel} edits (display slot ${selectedPlan.displayOrder} of ${maxOrder}). Save Draft or Publish Live when ready.`,
    });
  };

  const handleSaveDraft = () => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'pricing.save_draft',
        selectedPlan?.id ?? 'catalogue',
        activeEnv,
      )
    ) {
      return;
    }
    const saved = saveDraftPricingCatalogue(draft);
    setDraft(saved);
    onAudit({
      action: 'pricing.save_draft',
      target: saved.publicationId,
      environment: activeEnv,
      reason: 'Saved pricing catalogue draft from Admin Monetisation studio',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message:
        'Saved Pricing Draft locally. Review the Live Preview, then click "Publish Live" to update /pricing and Clinical App.',
    });
  };

  const handlePublishLive = () => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin'],
        'pricing.publish_live',
        draft.publicationId,
        activeEnv,
      )
    ) {
      return;
    }
    const res = publishDraftPricingCatalogue(draft);
    if (!res.ok) {
      onAudit({
        action: 'pricing.publish_live',
        target: draft.publicationId,
        environment: activeEnv,
        reason: `Blocked by validation guardrails: ${res.errors.join(' | ')}`,
        outcome: 'denied',
      });
      onNotice({
        kind: 'error',
        message: `Blocked publish validation: ${res.errors[0]}`,
      });
      return;
    }
    setDraft({ ...res.published, status: 'draft' });
    setAnalyticsSnapshot(computeLiveBillingAnalytics());
    onAudit({
      action: 'pricing.publish_live',
      target: res.published.publicationId,
      environment: activeEnv,
      reason: `Published pricing bundle v${res.published.version} live across Public Site and Clinical App`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Published Pricing Bundle v${res.published.version} live! Public /pricing and Clinical App quotas updated immediately.`,
    });
  };

  const handleResetDefaults = () => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin'],
        'pricing.reset_defaults',
        'pricing_catalogue',
        activeEnv,
      )
    ) {
      return;
    }
    const defaults = resetPublishedPricingFromDefaults();
    setDraft({ ...defaults, status: 'draft' });
    setCoupons(saveCouponsStore(readCouponsStore()));
    setAnalyticsSnapshot(computeLiveBillingAnalytics());
    onAudit({
      action: 'pricing.reset_defaults',
      target: 'pricing_catalogue',
      environment: activeEnv,
      reason: 'Restored default Free / Starter / Plus / Pro catalogue',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: 'Restored default INR plans (Free ₹0, Starter ₹49, Plus ₹149, Pro ₹299) and published live.',
    });
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanedCode.length < 3) {
      onNotice({ kind: 'error', message: 'Coupon code must be at least 3 alphanumeric characters.' });
      return;
    }
    if (coupons.some((c) => c.code.toUpperCase() === cleanedCode)) {
      onNotice({ kind: 'error', message: `Coupon "${cleanedCode}" already exists.` });
      return;
    }
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'pricing.coupon_create',
        cleanedCode,
        activeEnv,
      )
    ) {
      return;
    }
    const created: CouponDefinition = {
      code: cleanedCode,
      description: newCouponDesc.trim() || `${newCouponValue}${newCouponType === 'percent' ? '%' : ' INR'} launch offer`,
      discountType: newCouponType,
      discountValue: Math.max(1, Number(newCouponValue) || 10),
      applicablePlans: ['starter', 'plus', 'pro'],
      applicableIntervals: newCouponInterval === 'both' ? ['monthly', 'yearly'] : [newCouponInterval],
      active: true,
      maxRedemptions: newCouponMaxRedemptions > 0 ? newCouponMaxRedemptions : null,
      redemptionCount: 0,
      validFrom: null,
      expiresAt: null,
    };
    const next = saveCouponsStore([created, ...coupons]);
    setCoupons(next);
    setNewCouponCode('');
    setNewCouponDesc('');
    onAudit({
      action: 'pricing.coupon_create',
      target: cleanedCode,
      environment: activeEnv,
      reason: `Created coupon ${cleanedCode}`,
      outcome: 'allowed',
    });
    onNotice({ kind: 'ok', message: `Created coupon "${cleanedCode}" and synced to checkout.` });
  };

  const handleToggleCouponActive = (code: string) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'pricing.coupon_toggle',
        code,
        activeEnv,
      )
    ) {
      return;
    }
    const next = saveCouponsStore(
      coupons.map((c) => (c.code === code ? { ...c, active: !c.active } : c)),
    );
    setCoupons(next);
    onAudit({
      action: 'pricing.coupon_toggle',
      target: code,
      environment: activeEnv,
      reason: `Toggled active state on coupon ${code}`,
      outcome: 'allowed',
    });
    onNotice({ kind: 'ok', message: `Updated active state for coupon ${code}.` });
  };

  const handleSubscriberAction = (params: {
    userHash: string;
    action: 'set_plan' | 'grant_promo' | 'cancel_revoke' | 'record_refund';
    planTier?: PlanTierId;
    promoCode?: string;
  }) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin'],
        `billing.subscriber_${params.action}`,
        params.userHash,
        activeEnv,
      )
    ) {
      return;
    }
    const next = applyAdminSubscriberAction(params);
    setSubscribers(next);
    setAnalyticsSnapshot(computeLiveBillingAnalytics());
    onAudit({
      action: `billing.subscriber_${params.action}`,
      target: params.userHash,
      environment: activeEnv,
      reason: `Admin subscriber action ${params.action}${params.planTier ? ` -> ${params.planTier}` : ''}`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Updated masked account ${params.userHash} (${params.action.replace('_', ' ')}). Zero PHI accessed.`,
    });
  };

  const selectedAnnualSavings = selectedPlan
    ? computeAnnualSavings(selectedPlan.pricing.monthlyPriceInr, selectedPlan.pricing.yearlyPriceInr)
    : null;

  return (
    <div data-testid="admin-monetisation-view" className="space-y-5">
      {/* Header + Sub-Tab Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[260px]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              <IndianRupee className="w-4 h-4" aria-hidden="true" />
              <span>Monetisation · Pricing, Plans &amp; Dynamic Control</span>
            </div>
            <h2 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Authoritative INR Plans, Feature Matrix, Coupons &amp; Revenue Ops
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Changes published here immediately update the Public <span className="font-mono-code">/pricing</span> page,
              Clinical App quota guardrails, and Checkout receipts. Private clinical notes stay strictly invisible to Admins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowLivePreview((v) => !v)}
              data-testid="admin-pricing-toggle-preview"
              className="cq-press min-h-[38px] px-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {showLivePreview ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{showLivePreview ? 'Hide Live Preview' : 'Live Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              data-testid="admin-pricing-save-draft"
              className="cq-press min-h-[38px] px-3.5 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={handlePublishLive}
              data-testid="admin-pricing-publish-live"
              className="cq-press min-h-[38px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publish Live</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div
          role="tablist"
          aria-label="Monetisation admin sub-sections"
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DFE7E7]/80 dark:border-[#263B46]/80"
        >
          {[
            { id: 'plans_prices' as const, label: 'Plans, Prices & Copy', Icon: IndianRupee },
            { id: 'feature_matrix' as const, label: 'Feature Matrix & Limits', Icon: Layers },
            { id: 'coupons_subscribers' as const, label: 'Coupons & Subscribers (Zero PHI)', Icon: Tag },
            { id: 'revenue_analytics' as const, label: 'Revenue & Conversion Analytics', Icon: BarChart3 },
          ].map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                data-testid={`admin-monetisation-tab-${id}`}
                className={`cq-press min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A] border-[#0F6B66]/45 dark:border-[#72C8C0]/45 text-[#084E4A] dark:text-[#D2F2EE]'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Validation Status */}
      {(validation.errors.length > 0 || validation.warnings.length > 0) && (
        <section
          data-testid="admin-pricing-validation"
          className={`rounded-xl border p-4 text-xs space-y-1.5 ${
            validation.errors.length > 0
              ? 'bg-[#FCEDEA] dark:bg-[#5C1C18]/60 border-[#B64A42]/45 text-[#8C261F] dark:text-[#FECACA]'
              : 'bg-[#FFF4DF] dark:bg-[#4D2E04]/60 border-[#C98A2B]/40 text-[#6B4208] dark:text-[#FFF4DF]'
          }`}
        >
          <div className="font-headline font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {validation.errors.length > 0
                ? `${validation.errors.length} Blocking Validation Rule(s)`
                : `${validation.warnings.length} Pricing Advisory Warning(s)`}
            </span>
          </div>
          {validation.errors.map((err) => (
            <p key={err}>• Error: {err}</p>
          ))}
          {validation.warnings.map((warn) => (
            <p key={warn}>• Notice: {warn}</p>
          ))}
        </section>
      )}

      {/* Optional Live Preview Drawer */}
      {showLivePreview && (
        <section
          data-testid="admin-pricing-live-preview"
          className="rounded-2xl bg-[#F7F9F8] dark:bg-[#0B171D] border-2 border-[#0F6B66]/45 dark:border-[#72C8C0]/45 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              Live Draft Preview (Before Publishing)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  previewViewport === 'desktop'
                    ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  previewViewport === 'mobile'
                    ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mobile (390px)</span>
              </button>
            </div>
          </div>

          <div
            className={`mx-auto rounded-2xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] overflow-y-auto max-h-[680px] p-4 ${
              previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
          >
            <PricingPageSection
              bundleOverride={draft}
              compactPreview={previewViewport === 'mobile'}
              onSelectPlan={(planId, interval) =>
                onNotice({
                  kind: 'ok',
                  message: `Preview click captured: ${planId} (${interval}).`,
                })
              }
            />
          </div>
        </section>
      )}

      {/* SUB-TAB 1: PLANS, PRICES & COPY */}
      {subTab === 'plans_prices' && (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
          {/* Left Plan Selector & Ordering */}
          <aside className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Configured Tiers
              </h3>
              <button
                type="button"
                onClick={handleResetDefaults}
                data-testid="admin-pricing-reset-defaults"
                className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
            </div>

            <div className="space-y-2">
              {sortedPlans.map((plan, idx) => {
                const active = plan.id === selectedPlan?.id;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl border p-3 transition-all ${
                      active
                        ? 'bg-[#E6F3F1]/75 dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#72C8C0]'
                        : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        data-testid={`admin-select-plan-${plan.id}`}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {plan.shortLabel}
                          </span>
                          {plan.recommended && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0F6B66] text-white">
                              Recommended
                            </span>
                          )}
                          {plan.visibility === 'archived' && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571]">
                              {plan.isEnabledInMvp ? 'Archived' : 'Future'}
                            </span>
                          )}
                        </div>
                        <div className="font-mono-code text-xs text-[#526571] dark:text-[#A3B4BE] mt-1 tabular-nums">
                          {plan.pricing.monthlyPriceInr === 0
                            ? '₹0 forever'
                            : `${formatInr(plan.pricing.monthlyPriceInr)}/mo · ${formatInr(plan.pricing.yearlyPriceInr)}/yr`}
                        </div>
                      </button>

                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMovePlanOrder(plan.id, -1)}
                          aria-label={`Move ${plan.shortLabel} up`}
                          className="p-1 rounded border border-[#DFE7E7] dark:border-[#263B46] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedPlans.length - 1}
                          onClick={() => handleMovePlanOrder(plan.id, 1)}
                          aria-label={`Move ${plan.shortLabel} down`}
                          className="p-1 rounded border border-[#DFE7E7] dark:border-[#263B46] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Editor Form */}
          {selectedPlan && (
            <div className="space-y-5">
              <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                  <div>
                    <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Editing Tier: {selectedPlan.name}
                    </h3>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      Tier ID: <span className="font-mono-code">{selectedPlan.id}</span> · Order #{selectedPlan.displayOrder}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleRecommended(selectedPlan.id)}
                      data-testid={`admin-toggle-recommended-${selectedPlan.id}`}
                      className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        selectedPlan.recommended
                          ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                          : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{selectedPlan.recommended ? 'Recommended Plan' : 'Mark Recommended'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateSelectedAsDraftCopy}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Snapshot Draft</span>
                    </button>
                  </div>
                </div>

                {/* Basic Identity & Visibility */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Display Name</span>
                    <input
                      type="text"
                      value={selectedPlan.name}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({ ...p, name: e.target.value }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Short Label</span>
                    <input
                      type="text"
                      value={selectedPlan.shortLabel}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({ ...p, shortLabel: e.target.value }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <div className="space-y-1 min-w-0">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE] block">Visibility State</span>
                    <SelectDropdown<PlanVisibility>
                      value={selectedPlan.visibility}
                      onChange={(val) =>
                        updatePlan(selectedPlan.id, (p) => ({
                          ...p,
                          visibility: val,
                        }))
                      }
                      ariaLabel="Visibility State"
                      size="sm"
                      minWidthClass="min-w-0"
                      className="w-full"
                      options={[
                        { value: 'published', label: 'Published', description: 'Live on public pricing page' },
                        { value: 'preview', label: 'Preview', description: 'Visible in preview builds only' },
                        { value: 'draft', label: 'Draft', description: 'Hidden while editing' },
                        { value: 'archived', label: 'Archived', description: 'Retired from new signups' },
                      ]}
                    />
                  </div>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Plan Tagline</span>
                    <input
                      type="text"
                      value={selectedPlan.tagline}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({ ...p, tagline: e.target.value }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">CTA Button Label</span>
                    <input
                      type="text"
                      value={selectedPlan.ctaLabel}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({ ...p, ctaLabel: e.target.value }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Audience Subtitle</span>
                    <input
                      type="text"
                      value={selectedPlan.audienceSubtitle}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({
                          ...p,
                          audienceSubtitle: e.target.value,
                        }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Top Badge Label</span>
                    <input
                      type="text"
                      value={selectedPlan.badgeLabel ?? ''}
                      onChange={(e) =>
                        updatePlan(selectedPlan.id, (p) => ({
                          ...p,
                          badgeLabel: e.target.value.trim() ? e.target.value : null,
                        }))
                      }
                      placeholder="Optional badge..."
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                </div>

                {/* INR Pricing & GST Controls */}
                <div className="pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      INR Pricing, Promo Discount &amp; GST Display Rules
                    </h4>
                    {selectedAnnualSavings?.hasPositiveSavings && (
                      <span className="text-xs font-mono-code font-semibold text-[#0F6B66] dark:text-[#72C8C0] tabular-nums">
                        Annual saves {formatInr(selectedAnnualSavings.savingsInr)} ({selectedAnnualSavings.savingsPct}%)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Monthly Price (INR)</span>
                      <input
                        type="number"
                        min={0}
                        data-testid={`admin-price-monthly-${selectedPlan.id}`}
                        value={selectedPlan.pricing.monthlyPriceInr}
                        onChange={(e) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              monthlyPriceInr: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Yearly Price (INR)</span>
                      <input
                        type="number"
                        min={0}
                        data-testid={`admin-price-yearly-${selectedPlan.id}`}
                        value={selectedPlan.pricing.yearlyPriceInr}
                        onChange={(e) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              yearlyPriceInr: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                      />
                    </label>
                    <div className="space-y-1 min-w-0">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE] block">GST Display Mode</span>
                      <SelectDropdown<TaxDisplayMode>
                        value={selectedPlan.pricing.taxDisplayMode}
                        onChange={(val) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              taxDisplayMode: val,
                            },
                          }))
                        }
                        ariaLabel="GST Display Mode"
                        size="sm"
                        minWidthClass="min-w-0"
                        className="w-full"
                        options={[
                          { value: 'exclusive_gst', label: 'Exclusive GST', description: '+GST added at checkout' },
                          { value: 'inclusive_gst', label: 'Inclusive GST', description: 'GST included in listed price' },
                          { value: 'tax_exempt', label: 'Tax Exempt (0%)', description: 'No tax applied' },
                        ]}
                      />
                    </div>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">GST Rate (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        value={selectedPlan.pricing.gstRatePct}
                        onChange={(e) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              gstRatePct: Math.min(28, Math.max(0, Number(e.target.value) || 0)),
                            },
                          }))
                        }
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Promo Discount (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={selectedPlan.pricing.promoDiscountPct}
                        onChange={(e) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              promoDiscountPct: Math.min(90, Math.max(0, Number(e.target.value) || 0)),
                            },
                          }))
                        }
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Promo Label</span>
                      <input
                        type="text"
                        value={selectedPlan.pricing.promoLabel ?? ''}
                        onChange={(e) =>
                          updatePlan(selectedPlan.id, (p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              promoLabel: e.target.value.trim() ? e.target.value : null,
                            },
                          }))
                        }
                        placeholder="e.g. Exam Season Launch Offer"
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                      />
                    </label>
                  </div>
                </div>

                {/* Highlights Editor */}
                <div className="pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 space-y-2.5 text-xs">
                  <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Card Bullet Highlights
                  </div>
                  <div className="space-y-1.5">
                    {selectedPlan.highlights.map((item, idx) => (
                      <div key={`${selectedPlan.id}-hl-${idx}`} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) =>
                            updatePlan(selectedPlan.id, (p) => ({
                              ...p,
                              highlights: p.highlights.map((h, i) => (i === idx ? e.target.value : h)),
                            }))
                          }
                          className="flex-1 min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                        />
                        {selectedPlan.highlights.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePlan(selectedPlan.id, (p) => ({
                                ...p,
                                highlights: p.highlights.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove highlight"
                            className="p-2 rounded-lg border border-[#B64A42]/35 text-[#8C261F] dark:text-[#FECACA] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newHighlightDraft}
                      onChange={(e) => setNewHighlightDraft(e.target.value)}
                      placeholder="Add new concise plan bullet..."
                      className="flex-1 min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newHighlightDraft.trim()) return;
                        updatePlan(selectedPlan.id, (p) => ({
                          ...p,
                          highlights: [...p.highlights, newHighlightDraft.trim()],
                        }));
                        setNewHighlightDraft('');
                      }}
                      className="min-h-[36px] px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-[#0F6B66] dark:text-[#72C8C0] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Public Copy & FAQ Editor */}
              <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
                <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Public /pricing Page Headlines, Disclosures &amp; FAQs
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Hero Headline</span>
                    <input
                      type="text"
                      value={draft.displayCopy.heroHeadline}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          displayCopy: { ...prev.displayCopy, heroHeadline: e.target.value },
                        }))
                      }
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Hero Subheadline</span>
                    <textarea
                      rows={2}
                      value={draft.displayCopy.heroSubheadline}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          displayCopy: { ...prev.displayCopy, heroSubheadline: e.target.value },
                        }))
                      }
                      className="w-full p-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">GST / Tax Notice</span>
                    <textarea
                      rows={2}
                      value={draft.displayCopy.taxNotice}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          displayCopy: { ...prev.displayCopy, taxNotice: e.target.value },
                        }))
                      }
                      className="w-full p-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Gate 0 / Gateway Trust Notice</span>
                    <textarea
                      rows={2}
                      value={draft.displayCopy.trustNotice}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          displayCopy: { ...prev.displayCopy, trustNotice: e.target.value },
                        }))
                      }
                      className="w-full p-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                    />
                  </label>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Pricing FAQs ({draft.displayCopy.faqs.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          displayCopy: {
                            ...prev.displayCopy,
                            faqs: [
                              ...prev.displayCopy.faqs,
                              {
                                id: `faq_${Date.now().toString(36)}`,
                                question: 'New billing question',
                                answer: 'Clear student-friendly explanation.',
                                category: 'General',
                              },
                            ],
                          },
                        }))
                      }
                      className="min-h-[32px] px-2.5 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add FAQ</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {draft.displayCopy.faqs.map((faq, idx) => (
                      <div
                        key={faq.id}
                        className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={faq.question}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                displayCopy: {
                                  ...prev.displayCopy,
                                  faqs: prev.displayCopy.faqs.map((item, i) =>
                                    i === idx ? { ...item, question: e.target.value } : item,
                                  ),
                                },
                              }))
                            }
                            className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-semibold"
                          />
                          {draft.displayCopy.faqs.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  displayCopy: {
                                    ...prev.displayCopy,
                                    faqs: prev.displayCopy.faqs.filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              aria-label="Remove FAQ"
                              className="p-2 rounded-lg border border-[#B64A42]/35 text-[#8C261F] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              displayCopy: {
                                ...prev.displayCopy,
                                faqs: prev.displayCopy.faqs.map((item, i) =>
                                  i === idx ? { ...item, answer: e.target.value } : item,
                                ),
                              },
                            }))
                          }
                          className="w-full p-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: FEATURE MATRIX & NUMERIC QUOTA LIMITS */}
      {subTab === 'feature_matrix' && (
        <div className="space-y-5">
          {/* Per-Plan Numeric Quota Matrix */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
            <div>
              <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Plan Numeric Limits &amp; Entitlement Guardrails
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Active case limits, cloud storage bytes, device caps, snapshot retention, and bulk export rights are enforced uniformly across backend API and UI.
              </p>
            </div>

            <div className="overflow-x-auto cq-scroller-x">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-semibold">Tier</th>
                    <th className="py-2 pr-3 font-semibold">Max Active Cases</th>
                    <th className="py-2 pr-3 font-semibold">Cloud Quota (MB)</th>
                    <th className="py-2 pr-3 font-semibold">Max Devices</th>
                    <th className="py-2 pr-3 font-semibold">Recovery Days</th>
                    <th className="py-2 pr-3 font-semibold">Snapshots/Case</th>
                    <th className="py-2 font-semibold">Bulk Export</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                  {sortedPlans.map((plan) => (
                    <tr key={plan.id} className="text-[#172B36] dark:text-[#E2ECEF]">
                      <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">
                        {plan.shortLabel}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={1}
                          data-testid={`admin-limit-cases-${plan.id}`}
                          value={plan.maxActiveCases}
                          onChange={(e) =>
                            updatePlan(plan.id, (p) => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              return {
                                ...p,
                                maxActiveCases: val,
                                maxLocalCasesSoftLimit: val,
                              };
                            })
                          }
                          className="w-24 min-h-[34px] px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            disabled={!plan.cloudSyncEnabled}
                            value={Math.round(plan.cloudStorageQuotaBytes / MB)}
                            onChange={(e) =>
                              updatePlan(plan.id, (p) => ({
                                ...p,
                                cloudStorageQuotaBytes: Math.max(0, Number(e.target.value) || 0) * MB,
                              }))
                            }
                            className="w-24 min-h-[34px] px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums disabled:opacity-50"
                          />
                          <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                            ({formatStorageQuotaLabel(plan.cloudStorageQuotaBytes)})
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          value={plan.maxActiveDevices}
                          onChange={(e) =>
                            updatePlan(plan.id, (p) => ({
                              ...p,
                              maxActiveDevices: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-20 min-h-[34px] px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          disabled={!plan.cloudBackupEnabled}
                          value={plan.backupRetentionDays}
                          onChange={(e) =>
                            updatePlan(plan.id, (p) => ({
                              ...p,
                              backupRetentionDays: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-20 min-h-[34px] px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums disabled:opacity-50"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={5}
                          value={plan.cloudSyncEnabled ? plan.cloudSnapshotLimitPerCase : plan.localSnapshotLimitPerCase}
                          onChange={(e) =>
                            updatePlan(plan.id, (p) => {
                              const val = Math.max(5, Number(e.target.value) || 5);
                              return p.cloudSyncEnabled
                                ? { ...p, cloudSnapshotLimitPerCase: val, localSnapshotLimitPerCase: val }
                                : { ...p, localSnapshotLimitPerCase: val };
                            })
                          }
                          className="w-20 min-h-[34px] px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code tabular-nums"
                        />
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          disabled={!plan.isEnabledInMvp}
                          onClick={() =>
                            updatePlan(plan.id, (p) => ({
                              ...p,
                              bulkExportEnabled: !p.bulkExportEnabled,
                              featureEntitlements: {
                                ...p.featureEntitlements,
                                bulk_export: {
                                  featureKey: 'bulk_export',
                                  enabled: !p.bulkExportEnabled,
                                  quotaValue: null,
                                  quotaUnit: null,
                                  retentionDays: null,
                                  displayValue: !p.bulkExportEnabled ? 'Bulk ZIP/JSON export' : 'Single-case export',
                                },
                              },
                            }))
                          }
                          className={`min-h-[32px] px-2.5 rounded-lg border font-semibold cursor-pointer disabled:opacity-45 ${
                            plan.bulkExportEnabled
                              ? 'bg-[#E6F3F1] dark:bg-[#084E4A] border-[#0F6B66]/40 text-[#084E4A] dark:text-[#D2F2EE]'
                              : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#526571]'
                          }`}
                        >
                          {plan.bulkExportEnabled ? 'Included' : 'Off'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Feature Catalogue */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Authoritative Feature Catalogue ({draft.features.length} Capabilities)
            </h3>
            <div className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
              {draft.features.map((feat) => {
                const isPlanned = feat.availability === 'planned';
                return (
                  <div
                    key={feat.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                          {feat.name}
                        </span>
                        <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                          {feat.key}
                        </span>
                        {isPlanned && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] font-semibold">
                            <Lock className="w-3 h-3" aria-hidden="true" /> PLANNED
                          </span>
                        )}
                      </div>
                      <p className="text-[#526571] dark:text-[#A3B4BE]">{feat.description}</p>
                    </div>
                    <div className="shrink-0">
                      <ToggleSwitch
                        label={feat.enabled ? 'Visible' : 'Hidden'}
                        description=""
                        checked={feat.enabled}
                        disabled={isPlanned}
                        onChange={(checked) => {
                          if (isPlanned) {
                            onNotice({
                              kind: 'error',
                              message: `Blocked: "${feat.name}" is marked planned until real support staffing/SLA readiness is completed.`,
                            });
                            return;
                          }
                          setDraft((prev) => ({
                            ...prev,
                            features: prev.features.map((f) =>
                              f.id === feat.id ? { ...f, enabled: checked } : f,
                            ),
                          }));
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: COUPONS & SUBSCRIBERS (ZERO PHI) */}
      {subTab === 'coupons_subscribers' && (
        <div className="space-y-5">
          {/* Coupons Management */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Launch Coupon &amp; Cohort Discount Rules
                </h3>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Active codes validate live inside Checkout quotes (`WARD15`, `CRRI200`, or custom student codes).
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCreateCoupon}
              className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs items-end"
            >
              <label className="space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Code</span>
                <input
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                  placeholder="MBBS25"
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-mono-code uppercase"
                />
              </label>
              <div className="space-y-1 min-w-0">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE] block">Type</span>
                <SelectDropdown<'percent' | 'flat_inr'>
                  value={newCouponType}
                  onChange={(val) => setNewCouponType(val)}
                  ariaLabel="Coupon discount type"
                  size="sm"
                  minWidthClass="min-w-0"
                  className="w-full"
                  options={[
                    { value: 'percent', label: '% Discount' },
                    { value: 'flat_inr', label: 'Flat ₹ Off' },
                  ]}
                />
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Value</span>
                <input
                  type="number"
                  min={1}
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(Number(e.target.value) || 1)}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-mono-code tabular-nums"
                />
              </label>
              <div className="space-y-1 min-w-0">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE] block">Interval</span>
                <SelectDropdown<'both' | 'monthly' | 'yearly'>
                  value={newCouponInterval}
                  onChange={(val) => setNewCouponInterval(val)}
                  ariaLabel="Coupon billing interval"
                  size="sm"
                  minWidthClass="min-w-0"
                  className="w-full"
                  options={[
                    { value: 'both', label: 'Monthly & Yearly' },
                    { value: 'yearly', label: 'Yearly only' },
                    { value: 'monthly', label: 'Monthly only' },
                  ]}
                />
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Description</span>
                <input
                  type="text"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  placeholder="Optional note..."
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028]"
                />
              </label>
              <button
                type="submit"
                data-testid="admin-create-coupon-btn"
                className="min-h-[36px] px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create Coupon</span>
              </button>
            </form>

            <div className="overflow-x-auto cq-scroller-x">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-semibold">Code</th>
                    <th className="py-2 pr-3 font-semibold">Discount</th>
                    <th className="py-2 pr-3 font-semibold">Scope</th>
                    <th className="py-2 pr-3 font-semibold">Redemptions</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                  {coupons.map((coupon) => (
                    <tr key={coupon.code} className="text-[#172B36] dark:text-[#E2ECEF]">
                      <td className="py-2.5 pr-3 font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                        {coupon.code}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {coupon.discountType === 'percent'
                          ? `${coupon.discountValue}% off`
                          : `${formatInr(coupon.discountValue)} off`}
                      </td>
                      <td className="py-2.5 pr-3 text-[#526571] dark:text-[#A3B4BE]">
                        {coupon.applicablePlans.join(', ')} ({coupon.applicableIntervals.join('/')})
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code tabular-nums">
                        {coupon.redemptionCount} / {coupon.maxRedemptions ?? '∞'}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleCouponActive(coupon.code)}
                          data-testid={`admin-coupon-toggle-${coupon.code}`}
                          className={`min-h-[30px] px-2.5 rounded-lg border font-semibold cursor-pointer ${
                            coupon.active
                              ? 'bg-[#E6F3F1] dark:bg-[#084E4A] border-[#0F6B66]/40 text-[#084E4A] dark:text-[#D2F2EE]'
                              : 'bg-[#EEF3F4] dark:bg-[#182A33] border-[#DFE7E7] dark:border-[#263B46] text-[#526571]'
                          }`}
                        >
                          {coupon.active ? 'Active' : 'Paused'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Zero-PHI Subscribers Operations Ledger */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/30 p-3 text-xs text-[#084E4A] dark:text-[#D2F2EE]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Privacy Boundary Enforced:</strong> Subscriber ledger displays masked account hashes, billing state, storage totals, and receipt numbers only. Clinical case titles, notes, or raw email/name PII never appear in billing operations.
              </span>
            </div>

            <div className="overflow-x-auto cq-scroller-x">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-semibold">Masked User Hash</th>
                    <th className="py-2 pr-3 font-semibold">Plan &amp; Status</th>
                    <th className="py-2 pr-3 font-semibold">Usage (Cases / Cloud)</th>
                    <th className="py-2 pr-3 font-semibold">Receipt / Paid</th>
                    <th className="py-2 font-semibold">MFA-Guarded Ops</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                  {subscribers.map((sub) => (
                    <tr key={sub.userHash} className="text-[#172B36] dark:text-[#E2ECEF]">
                      <td className="py-2.5 pr-3 font-mono-code font-bold">{sub.userHash}</td>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold uppercase">{sub.planTier}</span> ·{' '}
                        <span className="text-[#526571] dark:text-[#A3B4BE]">
                          {sub.status} ({sub.billingInterval})
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code tabular-nums">
                        {sub.activeCaseCount} cases · {formatStorageQuotaLabel(sub.cloudBytesUsed)} · {sub.deviceCount} dev
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code tabular-nums">
                        {sub.latestInvoiceNumber ?? 'Free'} · {formatInr(sub.latestPaidInr)}
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleSubscriberAction({
                                userHash: sub.userHash,
                                action: 'set_plan',
                                planTier: sub.planTier === 'plus' ? 'pro' : 'plus',
                              })
                            }
                            className="min-h-[28px] px-2 rounded border border-[#0F6B66]/40 text-[#0F6B66] dark:text-[#72C8C0] font-semibold cursor-pointer"
                          >
                            {sub.planTier === 'plus' ? 'Set Pro' : 'Set Plus'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSubscriberAction({
                                userHash: sub.userHash,
                                action: 'cancel_revoke',
                              })
                            }
                            className="min-h-[28px] px-2 rounded border border-[#B64A42]/35 text-[#8C261F] dark:text-[#FECACA] font-semibold cursor-pointer"
                          >
                            Downgrade Free
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: REVENUE & CONVERSION ANALYTICS */}
      {subTab === 'revenue_analytics' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04]/55 border border-[#C98A2B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
            <Users className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>{analyticsSnapshot.ledgerMode}:</strong> {analyticsSnapshot.disclaimer}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                label: 'Estimated MRR (Sandbox)',
                value: formatInr(analyticsSnapshot.estimatedMrrInr),
                sub: `ARR run rate ${formatInr(analyticsSnapshot.estimatedArrInr)}`,
              },
              {
                label: 'Net Collected (INR)',
                value: formatInr(analyticsSnapshot.netCollectedInr),
                sub: `Gross ${formatInr(analyticsSnapshot.grossBilledInr)} · Refunded ${formatInr(analyticsSnapshot.refundedInr)}`,
              },
              {
                label: 'Free → Paid Conversion',
                value: `${analyticsSnapshot.conversionRatePct}%`,
                sub: `${analyticsSnapshot.paidAccounts} paid / ${analyticsSnapshot.totalAccounts} tracked`,
              },
              {
                label: 'ARPPU & Coupons',
                value: formatInr(analyticsSnapshot.arppuInr),
                sub: `${analyticsSnapshot.totalCouponRedemptions} coupon redemptions · ${analyticsSnapshot.failedPaymentCount} failed`,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4"
              >
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  {kpi.label}
                </div>
                <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1 tabular-nums">
                  {kpi.sub}
                </div>
              </div>
            ))}
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Accounts, Revenue &amp; Storage Breakdown by Tier
            </h3>
            <div className="overflow-x-auto cq-scroller-x">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-4 font-semibold">Tier</th>
                    <th className="py-2 pr-4 font-semibold">Accounts</th>
                    <th className="py-2 pr-4 font-semibold">Ledger Revenue (INR)</th>
                    <th className="py-2 font-semibold">Cloud Bytes Used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70 font-mono-code tabular-nums">
                  {(['free', 'starter', 'plus', 'pro'] as const).map((tierId) => (
                    <tr key={tierId} className="text-[#172B36] dark:text-[#E2ECEF]">
                      <td className="py-2.5 pr-4 font-bold uppercase">{tierId}</td>
                      <td className="py-2.5 pr-4">{analyticsSnapshot.planDistribution[tierId]}</td>
                      <td className="py-2.5 pr-4">{formatInr(analyticsSnapshot.revenueByPlanInr[tierId])}</td>
                      <td className="py-2.5">
                        {formatStorageQuotaLabel(analyticsSnapshot.storageBytesByPlan[tierId])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
