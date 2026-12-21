import React, { useEffect, useMemo, useState } from 'react';
import {
  computeAnnualSavings,
  computeCheckoutBreakdown,
  formatInr,
  formatStorageQuotaLabel,
  validateAndApplyCoupon,
  type PlanTierId,
} from '@casequill/config';
import type { BillingInterval, InvoiceRecord } from '@casequill/schemas';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CreditCard,
  Info,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  cancelAccountSubscriptionLocally,
  checkoutSandboxSubscription,
  findCouponByCode,
  usePublishedPricingState,
} from '../lib/pricing-store.ts';
import { formatInrFromPaise } from '@casequill/config';
import { computeLocalWalletSummary, useGrowthState } from '../lib/growth-store.ts';

export interface UpgradeCheckoutModalProps {
  open: boolean;
  mode: 'checkout' | 'quota_limit' | 'manage_subscription';
  initialPlanTier?: PlanTierId;
  initialInterval?: BillingInterval;
  activeCaseCount: number;
  onClose: () => void;
  onCompleted?: (summary: {
    planTier: PlanTierId;
    interval: BillingInterval;
    invoiceNumber: string | null;
    mode: 'upgraded' | 'cancelled' | 'downgraded';
  }) => void;
}

export const UpgradeCheckoutModal: React.FC<UpgradeCheckoutModalProps> = ({
  open,
  mode: initialMode,
  initialPlanTier,
  initialInterval = 'monthly',
  activeCaseCount,
  onClose,
  onCompleted,
}) => {
  const { catalogue, subscription, currentPlanConfig, currentLimits } = usePublishedPricingState();
  const [viewMode, setViewMode] = useState<'checkout' | 'quota_limit' | 'manage_subscription'>(
    initialMode,
  );
  const [selectedTier, setSelectedTier] = useState<PlanTierId>(
    initialPlanTier &&
      initialPlanTier !== 'free' &&
      initialPlanTier !== 'institution_future' &&
      initialPlanTier !== 'pro'
      ? initialPlanTier
      : 'plus',
  );
  const [interval, setInterval] = useState<BillingInterval>(initialInterval);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
  const [couponFeedback, setCouponFeedback] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [cloudConsentChecked, setCloudConsentChecked] = useState(
    subscription.cloudConsentGranted,
  );
  const growthState = useGrowthState();
  const walletSummary = useMemo(() => computeLocalWalletSummary(growthState), [growthState]);
  const [applyWalletCredit, setApplyWalletCredit] = useState(true);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [receiptInvoice, setReceiptInvoice] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setViewMode(initialMode);
    if (
      initialPlanTier &&
      initialPlanTier !== 'free' &&
      initialPlanTier !== 'institution_future' &&
      initialPlanTier !== 'pro'
    ) {
      setSelectedTier(initialPlanTier);
    }
    setInterval(initialInterval);
    setCloudConsentChecked(subscription.cloudConsentGranted);
    setCheckoutError(null);
    setReceiptInvoice(null);
    // Intentionally only reset modal state when opened or props change — not when subscription updates after checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode, initialPlanTier, initialInterval]);

  const paidPlans = useMemo(
    () =>
      catalogue.plans
        .filter(
          (p) =>
            p.id !== 'free' &&
            p.isEnabledInMvp &&
            p.visibility !== 'archived',
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [catalogue.plans],
  );

  const selectedPlan =
    paidPlans.find((p) => p.id === selectedTier) ?? paidPlans[0] ?? catalogue.plans[1];

  const activeCoupon = useMemo(
    () => (appliedCouponCode ? findCouponByCode(appliedCouponCode) : null),
    [appliedCouponCode],
  );

  const paidInterval: 'monthly' | 'yearly' = interval === 'yearly' ? 'yearly' : 'monthly';

  const rawQuote = useMemo(() => {
    if (!selectedPlan) return null;
    return computeCheckoutBreakdown({
      plan: selectedPlan,
      interval: paidInterval,
      coupon: activeCoupon,
    });
  }, [selectedPlan, paidInterval, activeCoupon]);

  const appliedWalletInr = useMemo(() => {
    if (!rawQuote || !applyWalletCredit || walletSummary.availableBalanceInrPaise <= 0) return 0;
    return Math.min(
      Math.floor(walletSummary.availableBalanceInrPaise / 100),
      rawQuote.totalPayableInr,
    );
  }, [rawQuote, applyWalletCredit, walletSummary.availableBalanceInrPaise]);

  const quote = useMemo(() => {
    if (!rawQuote) return null;
    return {
      ...rawQuote,
      totalDiscountInr: rawQuote.totalDiscountInr + appliedWalletInr,
      totalPayableInr: Math.max(0, rawQuote.totalPayableInr - appliedWalletInr),
    };
  }, [rawQuote, appliedWalletInr]);

  if (!open) return null;

  const handleApplyCoupon = () => {
    setCheckoutError(null);
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setAppliedCouponCode('');
      setCouponFeedback(null);
      return;
    }
    const found = findCouponByCode(trimmed);
    if (!selectedPlan) return;
    const baseAmt =
      paidInterval === 'yearly'
        ? selectedPlan.pricing.yearlyPriceInr
        : selectedPlan.pricing.monthlyPriceInr;
    const check = validateAndApplyCoupon({
      baseAmountInr: baseAmt,
      coupon: found,
      planTier: selectedPlan.id,
      interval: paidInterval,
    });
    if (!check.valid) {
      setAppliedCouponCode('');
      setCouponFeedback({
        kind: 'error',
        message: check.reason ?? 'Coupon code is not valid for this plan.',
      });
      return;
    }
    setAppliedCouponCode(trimmed);
    setCouponFeedback({
      kind: 'ok',
      message: `Applied ${trimmed} — saves ${formatInr(check.discountInr)} on this order.`,
    });
  };

  const handleConfirmSandboxCheckout = () => {
    setCheckoutError(null);
    if (!selectedPlan) return;
    if (!cloudConsentChecked) {
      setCheckoutError(
        'Please confirm Cloud Upload Consent below so we know you approve storing synced drafts in encrypted cloud storage.',
      );
      return;
    }
    const res = checkoutSandboxSubscription({
      targetPlan: selectedPlan.id,
      interval,
      couponCode: appliedCouponCode || undefined,
      applyWalletCredit,
      cloudConsentGranted: cloudConsentChecked,
    });
    if (!res.ok) {
      setCheckoutError(res.message);
      return;
    }
    setReceiptInvoice(res.invoice);
    onCompleted?.({
      planTier: selectedPlan.id,
      interval,
      invoiceNumber: res.invoice?.invoiceNumber ?? null,
      mode: 'upgraded',
    });
  };

  const handleCleanCancel = (cancelMode: 'at_period_end' | 'immediate_downgrade') => {
    cancelAccountSubscriptionLocally(cancelMode);
    onCompleted?.({
      planTier: cancelMode === 'immediate_downgrade' ? 'free' : subscription.planTier,
      interval: subscription.billingInterval,
      invoiceNumber: null,
      mode: cancelMode === 'immediate_downgrade' ? 'downgraded' : 'cancelled',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      data-testid="upgrade-checkout-modal"
      className="fixed inset-0 z-50 bg-[#0B171D]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-3 bg-[#F7F9F8] dark:bg-[#0B171D]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A] text-[#0F6B66] dark:text-[#72C8C0] flex items-center justify-center shrink-0">
              {viewMode === 'quota_limit' ? (
                <Info className="w-4 h-4" aria-hidden="true" />
              ) : (
                <CreditCard className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="checkout-modal-title"
                className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] truncate"
              >
                {receiptInvoice
                  ? 'Sandbox Order Receipt Recorded'
                  : viewMode === 'quota_limit'
                    ? `Free Tier Case Limit Reached (${activeCaseCount}/${currentLimits.maxActiveCases})`
                    : viewMode === 'manage_subscription'
                      ? `Manage Your ${currentPlanConfig.shortLabel} Plan`
                      : 'Upgrade Plan · Transparent INR Checkout'}
              </h2>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                Existing drafts &amp; JSON exports always remain 100% yours
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan modal"
            data-testid="checkout-modal-close"
            className="w-9 h-9 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] inline-flex items-center justify-center text-[#526571] hover:text-[#172B36] dark:hover:text-[#E2ECEF] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto cq-scroller-glass">
          {/* RECEIPT VIEW */}
          {receiptInvoice ? (
            <div data-testid="checkout-receipt-card" className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl bg-[#E6F4EA] dark:bg-[#103324]/70 border border-[#166534]/30 p-4 flex items-start gap-3 text-[#166534] dark:text-[#BBF7D0]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-headline font-bold">
                    Activated {receiptInvoice.planName} (Sandbox Preview)
                  </div>
                  <p className="text-xs leading-relaxed">
                    Cloud storage allowance, multi-device quota, and active case limits updated immediately. No real bank or UPI debit occurred.
                  </p>
                </div>
              </div>

              <dl className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div>
                  <dt className="text-[#526571] dark:text-[#A3B4BE]">Receipt Number</dt>
                  <dd className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                    {receiptInvoice.invoiceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#526571] dark:text-[#A3B4BE]">Billing Cycle</dt>
                  <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5 uppercase">
                    {receiptInvoice.billingInterval}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#526571] dark:text-[#A3B4BE]">Subtotal / Discount</dt>
                  <dd className="font-mono-code text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                    {formatInr(receiptInvoice.subtotalInr)} / -{formatInr(receiptInvoice.discountInr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#526571] dark:text-[#A3B4BE]">GST / Total Paid</dt>
                  <dd className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-0.5">
                    {formatInr(receiptInvoice.taxInr)} tax · {formatInr(receiptInvoice.totalInr)}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  data-testid="checkout-receipt-done"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold cursor-pointer"
                >
                  Return to Workspace
                </button>
              </div>
            </div>
          ) : viewMode === 'quota_limit' ? (
            <div data-testid="quota-limit-prompt" className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04]/60 border border-[#C98A2B]/40 p-4 flex items-start gap-3 text-[#6B4208] dark:text-[#FFF4DF]">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-headline font-bold">
                    You currently have {activeCaseCount} active cases on Free ({currentLimits.maxActiveCases} max)
                  </p>
                  <p className="text-xs leading-relaxed">
                    Free accounts stay completely usable forever: all existing drafts remain editable,
                    archiveable, and exportable as SHA-256 JSON backups. To create more active cases
                    or sync across devices, archive an older case or upgrade cleanly starting at ₹49/mo.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  data-testid="quota-keep-free-btn"
                  className="min-h-[40px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
                >
                  Manage Existing Cases on Free
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('checkout')}
                  data-testid="quota-upgrade-btn"
                  className="min-h-[40px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare ₹49 &amp; ₹149 Plans</span>
                </button>
              </div>
            </div>
          ) : viewMode === 'manage_subscription' ? (
            <div data-testid="manage-subscription-panel" className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-headline font-bold text-base text-[#172B36] dark:text-[#E2ECEF]">
                    {currentPlanConfig.name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-bold uppercase text-[#084E4A] dark:text-[#D2F2EE]">
                    {subscription.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Allows up to <strong>{currentLimits.maxActiveCases.toLocaleString('en-IN')}</strong> active cases,{' '}
                  <strong>{formatStorageQuotaLabel(currentLimits.cloudStorageQuotaBytes)}</strong> cloud storage, and{' '}
                  <strong>{currentLimits.maxActiveDevices}</strong> devices.
                  {subscription.renewalDate &&
                    ` Next sandbox renewal: ${subscription.renewalDate.slice(0, 10)}.`}
                </p>
              </div>

              <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 p-3.5 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
                <strong>Non-Destructive Guarantee:</strong> Cancelling or downgrading stops future charges cleanly without deleting a single draft. Prior synced notes and JSON backups stay readable and exportable forever.
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setViewMode('checkout')}
                  className="min-h-[40px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold cursor-pointer"
                >
                  Change Plan / Billing Cycle
                </button>
                {subscription.planTier !== 'free' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCleanCancel('at_period_end')}
                      data-testid="cancel-at-period-end-btn"
                      className="min-h-[38px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
                    >
                      Cancel Renewal Cleanly
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCleanCancel('immediate_downgrade')}
                      data-testid="downgrade-free-now-btn"
                      className="min-h-[38px] px-3 rounded-xl border border-[#B64A42]/40 text-xs font-semibold text-[#8C261F] dark:text-[#FECACA] cursor-pointer"
                    >
                      Downgrade to Free Now
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* CHECKOUT MODE */
            <div className="space-y-4">
              {/* Billing Interval Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  1. Select Tier &amp; Billing Cycle
                </div>
                <div className="inline-flex rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-1">
                  {(['monthly', 'yearly'] as const).map((intOpt) => (
                    <button
                      key={intOpt}
                      type="button"
                      onClick={() => setInterval(intOpt)}
                      data-testid={`checkout-interval-${intOpt}`}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        interval === intOpt
                          ? 'bg-[#0F6B66] text-white'
                          : 'text-[#526571] dark:text-[#A3B4BE]'
                      }`}
                    >
                      {intOpt === 'monthly' ? 'Monthly' : 'Yearly (Save More)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tier Radio Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paidPlans.map((plan) => {
                  const selected = plan.id === selectedPlan?.id;
                  const price =
                    interval === 'yearly'
                      ? plan.pricing.yearlyPriceInr
                      : plan.pricing.monthlyPriceInr;
                  const savings = computeAnnualSavings(
                    plan.pricing.monthlyPriceInr,
                    plan.pricing.yearlyPriceInr,
                  );
                  const perDay = price / (interval === 'yearly' ? 365 : 30);
                  const perDayLabel =
                    perDay < 2 ? `₹${perDay.toFixed(1)}/day` : `₹${Math.round(perDay)}/day`;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        setSelectedTier(plan.id);
                        setCheckoutError(null);
                      }}
                      data-testid={`checkout-select-${plan.id}`}
                      className={`text-left rounded-xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        selected
                          ? 'bg-[#E6F3F1]/75 dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#72C8C0] ring-1 ring-[#0F6B66]/25'
                          : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                            {plan.shortLabel}
                          </span>
                          {plan.recommended ? (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0F6B66] text-white">
                              Most Popular
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]">
                              &lt; 2 Chai/Wk
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="font-mono-code text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                            {formatInr(price)}
                            <span className="text-[11px] font-normal text-[#526571] dark:text-[#A3B4BE]">
                              /{interval === 'yearly' ? 'yr' : 'mo'}
                            </span>
                          </span>
                          <span className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                            ≈ {perDayLabel}
                          </span>
                        </div>
                        {interval === 'yearly' && savings.hasPositiveSavings && (
                          <div className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] tabular-nums">
                            Saves {formatInr(savings.savingsInr)} ({savings.savingsPct}%)
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                        {formatStorageQuotaLabel(plan.cloudStorageQuotaBytes)} · {plan.maxActiveDevices} devices · {plan.maxActiveCases.toLocaleString('en-IN')} cases
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Coupon Input */}
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                  <label htmlFor="checkout-coupon-input" className="text-xs font-semibold">
                    Promo / Cohort Coupon (try WARD15 or CRRI200)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="checkout-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code..."
                    data-testid="checkout-coupon-input"
                    className="flex-1 min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-mono-code uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    data-testid="checkout-apply-coupon-btn"
                    className="min-h-[38px] px-3.5 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponFeedback && (
                  <p
                    role="status"
                    data-testid="checkout-coupon-feedback"
                    className={`text-xs font-semibold ${
                      couponFeedback.kind === 'ok'
                        ? 'text-[#0F6B66] dark:text-[#72C8C0]'
                        : 'text-[#8C261F] dark:text-[#FECACA]'
                    }`}
                  >
                    {couponFeedback.message}
                  </p>
                )}
              </div>

              {/* Wallet Credit Redemption Toggle */}
              {walletSummary.availableBalanceInrPaise > 0 && (
                <label
                  data-testid="checkout-wallet-credit-toggle"
                  className="rounded-xl bg-[#E6F3F1]/75 dark:bg-[#084E4A]/45 border border-[#0F6B66]/35 p-3.5 flex items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <span className="space-y-0.5">
                    <span className="block font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                      Apply CaseQuill Wallet Credit ({formatInrFromPaise(walletSummary.availableBalanceInrPaise)} available)
                    </span>
                    <span className="block text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                      Non-withdrawable credit applied cleanly after promo coupon discount.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={applyWalletCredit}
                    onChange={(e) => setApplyWalletCredit(e.target.checked)}
                    className="w-4 h-4 accent-[#0F6B66]"
                  />
                </label>
              )}

              {/* Quote Breakdown */}
              {quote && (
                <div
                  data-testid="checkout-quote-summary"
                  className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2 text-xs tabular-nums"
                >
                  <div className="flex items-center justify-between text-[#526571] dark:text-[#A3B4BE]">
                    <span>List Price ({quote.planName} · {quote.interval})</span>
                    <span className="font-mono-code">{formatInr(quote.listPriceInr)}</span>
                  </div>
                  {quote.totalDiscountInr > 0 && (
                    <div className="flex items-center justify-between text-[#0F6B66] dark:text-[#72C8C0] font-semibold">
                      <span>Discount {quote.couponAppliedCode ? `(${quote.couponAppliedCode})` : ''}</span>
                      <span className="font-mono-code">-{formatInr(quote.totalDiscountInr)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[#526571] dark:text-[#A3B4BE]">
                    <span>
                      Tax ({quote.taxDisplayMode === 'tax_exempt' ? 'Exempt 0%' : `${quote.gstRatePct}% GST (${quote.taxDisplayMode.replace('_', ' ')})`})
                    </span>
                    <span className="font-mono-code">{formatInr(quote.taxAmountInr)}</span>
                  </div>
                  <div className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    <span>Total INR Due (Sandbox)</span>
                    <span className="font-mono-code text-base text-[#0F6B66] dark:text-[#72C8C0]">
                      {formatInr(quote.totalPayableInr)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    Standard renewal price after first term: {formatInr(quote.renewalAmountInr)}/{quote.interval}. Cancel anytime without losing drafts.
                  </p>
                </div>
              )}

              {/* Free -> Paid Cloud Upload Consent */}
              <label
                data-testid="checkout-cloud-consent-label"
                className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 p-3.5 flex items-start gap-2.5 text-xs text-[#1E4768] dark:text-[#D6EBFA] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={cloudConsentChecked}
                  onChange={(e) => {
                    setCloudConsentChecked(e.target.checked);
                    if (e.target.checked) setCheckoutError(null);
                  }}
                  data-testid="checkout-cloud-consent-checkbox"
                  className="mt-0.5 w-4 h-4 accent-[#0F6B66]"
                />
                <span className="leading-relaxed">
                  <strong>Explicit Cloud Upload Consent:</strong> I consent to syncing my de-identified study drafts to encrypted CaseQuill cloud storage under my account. Local IndexedDB copies remain on this device.
                </span>
              </label>

              {/* Honest Sandbox Gateway Notice */}
              <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04]/55 border border-[#C98A2B]/40 p-3 flex items-start gap-2 text-[11px] text-[#6B4208] dark:text-[#FFF4DF]">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Razorpay Sandbox / Pending Credentials:</strong> Live UPI, RuPay &amp; Card collection activates once production merchant credentials are provisioned. Confirming now records a verifiable sandbox invoice receipt cleanly.
                </span>
              </div>

              {checkoutError && (
                <p
                  role="alert"
                  data-testid="checkout-error-msg"
                  className="text-xs font-semibold text-[#8C261F] dark:text-[#FECACA]"
                >
                  {checkoutError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSandboxCheckout}
                  data-testid="checkout-confirm-sandbox-btn"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Confirm Sandbox Upgrade ({quote ? formatInr(quote.totalPayableInr) : '₹0'})
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
