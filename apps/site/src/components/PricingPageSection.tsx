import React, { useMemo, useState } from 'react';
import {
  computeAnnualSavings,
  formatInr,
  formatStorageQuotaLabel,
  type PlanTierId,
} from '@casequill/config';
import type {
  BillingInterval,
  DynamicPlanConfig,
  PricingCatalogueBundle,
} from '@casequill/schemas';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Cloud,
  HardDrive,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { usePublishedPricingState } from '../../../app/src/lib/pricing-store.ts';

type MedicalStage = 'early_mbbs' | 'final_mbbs' | 'crri_pg';

const MEDICAL_STAGE_OPTIONS: Array<{
  id: MedicalStage;
  label: string;
  recommendedPlan: PlanTierId;
  hint: string;
}> = [
  {
    id: 'early_mbbs',
    label: '2nd–3rd Yr MBBS',
    recommendedPlan: 'starter',
    hint: 'Daily ward postings on phone + hostel laptop (₹49/mo · less than 2 chai/wk)',
  },
  {
    id: 'final_mbbs',
    label: 'Final Yr & Practicals',
    recommendedPlan: 'plus',
    hint: 'Long & short case viva packets, 5 devices & 90-day restore points',
  },
  {
    id: 'crri_pg',
    label: 'CRRI Intern / Resident',
    recommendedPlan: 'plus',
    hint: '1,000-case archive, bulk ZIP/A4 study sheets & CRRI200 yearly saving',
  },
];

function getDailyAnchorCopy(plan: DynamicPlanConfig, interval: BillingInterval): string {
  if (plan.id === 'free') return '₹0 forever · No card, ever';
  const totalInr =
    interval === 'yearly' ? plan.pricing.yearlyPriceInr : plan.pricing.monthlyPriceInr;
  const days = interval === 'yearly' ? 365 : 30;
  const perDay = totalInr / days;
  const perDayLabel = perDay < 2 ? `₹${perDay.toFixed(1)}/day` : `₹${Math.round(perDay)}/day`;
  if (plan.id === 'starter') {
    return `≈ ${perDayLabel} · Less than 2 canteen chai a week`;
  }
  if (plan.id === 'plus') {
    return `≈ ${perDayLabel} · Complete exam & residency shield`;
  }
  return `≈ ${perDayLabel}`;
}

export interface PricingPageSectionProps {
  bundleOverride?: PricingCatalogueBundle;
  compactPreview?: boolean;
  onSelectPlan: (planId: PlanTierId, interval: BillingInterval) => void;
  onTrySyntheticDemo?: () => void;
  onNavigatePricing?: () => void;
}

function getEffectivePlanPrice(plan: DynamicPlanConfig, interval: BillingInterval): {
  listInr: number;
  discountedInr: number;
  hasPromo: boolean;
  savingsPct: number;
  savingsInr: number;
  hasAnnualSavings: boolean;
} {
  const listInr = interval === 'yearly' ? plan.pricing.yearlyPriceInr : plan.pricing.monthlyPriceInr;
  const promoPct = plan.pricing.promoDiscountPct > 0 ? plan.pricing.promoDiscountPct : 0;
  const promoActive =
    promoPct > 0 &&
    (!plan.pricing.promoExpiresAt || Date.parse(plan.pricing.promoExpiresAt) >= Date.now());
  const discountedInr = promoActive
    ? Math.max(0, listInr - Math.round((listInr * promoPct) / 100))
    : listInr;
  const annual = computeAnnualSavings(plan.pricing.monthlyPriceInr, plan.pricing.yearlyPriceInr);
  return {
    listInr,
    discountedInr,
    hasPromo: promoActive && discountedInr < listInr,
    savingsPct: annual.savingsPct,
    savingsInr: annual.savingsInr,
    hasAnnualSavings: annual.hasPositiveSavings,
  };
}

function renderFeatureCellValue(
  plan: DynamicPlanConfig,
  featureKey: string,
  availability: 'available' | 'planned' | 'disabled',
) {
  if (availability === 'planned') {
    return (
      <span className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">
        Planned
      </span>
    );
  }
  if (availability === 'disabled') {
    return (
      <span className="inline-flex items-center justify-center text-[#94A3B8]">
        <Minus className="w-4 h-4" aria-label="Not active" />
      </span>
    );
  }
  const ent = plan.featureEntitlements[featureKey];
  if (featureKey === 'active_cases') {
    return (
      <span className="font-mono-code text-xs font-bold tabular-nums text-[#172B36] dark:text-[#E2ECEF]">
        {plan.maxActiveCases.toLocaleString('en-IN')}
      </span>
    );
  }
  if (featureKey === 'cloud_storage') {
    return (
      <span className="font-mono-code text-xs font-bold tabular-nums text-[#172B36] dark:text-[#E2ECEF]">
        {plan.cloudSyncEnabled ? formatStorageQuotaLabel(plan.cloudStorageQuotaBytes) : 'Local only'}
      </span>
    );
  }
  if (featureKey === 'multi_device_sync') {
    return (
      <span className="font-mono-code text-xs font-bold tabular-nums text-[#172B36] dark:text-[#E2ECEF]">
        {plan.maxActiveDevices} {plan.maxActiveDevices === 1 ? 'device' : 'devices'}
      </span>
    );
  }
  if (featureKey === 'restore_points') {
    return (
      <span className="font-mono-code text-xs font-bold tabular-nums text-[#172B36] dark:text-[#E2ECEF]">
        {plan.cloudBackupEnabled ? `${plan.backupRetentionDays} days` : '—'}
      </span>
    );
  }
  if (featureKey === 'version_history') {
    return (
      <span className="font-mono-code text-xs font-bold tabular-nums text-[#172B36] dark:text-[#E2ECEF]">
        {plan.cloudSyncEnabled ? plan.cloudSnapshotLimitPerCase : plan.localSnapshotLimitPerCase}/case
      </span>
    );
  }
  if (ent?.displayValue) {
    return (
      <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
        {ent.displayValue}
      </span>
    );
  }
  if (ent?.enabled) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#E6F3F1] dark:bg-[#084E4A] text-[#0F6B66] dark:text-[#72C8C0]">
        <Check className="w-3.5 h-3.5" aria-label="Included" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center text-[#94A3B8]">
      <Minus className="w-4 h-4" aria-label="Not included" />
    </span>
  );
}

export const HomePricingPreviewSection: React.FC<{
  onNavigatePricing: () => void;
  onSelectPlan: (planId: PlanTierId, interval: BillingInterval) => void;
}> = ({ onNavigatePricing, onSelectPlan }) => {
  const { catalogue } = usePublishedPricingState();
  const [interval, setInterval] = useState<BillingInterval>('monthly');

  const [activeStage, setActiveStage] = useState<MedicalStage>('final_mbbs');

  const visiblePlans = useMemo(
    () =>
      catalogue.plans
        .filter((p) => p.isEnabledInMvp && p.visibility === 'published')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [catalogue.plans],
  );

  const stageMeta =
    MEDICAL_STAGE_OPTIONS.find((s) => s.id === activeStage) ?? MEDICAL_STAGE_OPTIONS[1];

  return (
    <section
      aria-label="CaseQuill plans and transparent INR pricing"
      data-testid="home-pricing-section"
      className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            Built for MBBS &amp; Medical Postings · ₹0 / ₹49 / ₹149
          </div>
          <h2 className="font-headline text-2xl sm:text-[28px] font-bold text-[#172B36] dark:text-[#E2ECEF] leading-tight">
            Free offline ward notes — cloud backup for less than 2 chai a week
          </h2>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Pick only what fits your posting. Use code{' '}
            <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">WARD15</span>{' '}
            for 15% off Starter or Plus, or{' '}
            <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">CRRI200</span>{' '}
            for ₹200 off yearly Plus.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div
            role="group"
            aria-label="Billing interval"
            className="inline-flex rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-1"
          >
            {(['monthly', 'yearly'] as BillingInterval[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setInterval(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  interval === mode
                    ? 'bg-[#0F6B66] text-white shadow-xs'
                    : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                {mode === 'monthly' ? 'Monthly' : 'Yearly'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNavigatePricing}
            data-testid="home-compare-pricing-link"
            className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>Compare all features</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact Stage Picker Hook */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <div
          role="group"
          aria-label="Select your medical training stage"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] mr-1">
            I am a:
          </span>
          {MEDICAL_STAGE_OPTIONS.map((opt) => {
            const active = activeStage === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveStage(opt.id)}
                data-testid={`home-stage-${opt.id}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#364954] dark:text-[#CBD7DD] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-[#0F6B66] dark:text-[#72C8C0] font-medium">
          Best fit: {stageMeta.hint}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {visiblePlans.map((plan) => {
          const price = getEffectivePlanPrice(plan, interval);
          const isStagePick = stageMeta.recommendedPlan === plan.id;
          const isPlus = plan.recommended;
          return (
            <article
              key={plan.id}
              data-testid={`home-plan-card-${plan.id}`}
              className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-all ${
                isPlus
                  ? 'bg-[#F0FAF8] dark:bg-[#0B2E2D]/70 border-[#0EA5A0] shadow-[0_14px_32px_-16px_rgba(14,165,160,0.5)]'
                  : isStagePick
                    ? 'bg-[#F7FCFB] dark:bg-[#0E2627] border-[#0F6B66]/70 ring-1 ring-[#0F6B66]/20'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 min-h-[24px]">
                  <span className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    {plan.shortLabel}
                  </span>
                  {plan.badgeLabel && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                        isPlus
                          ? 'bg-[#0F6B66] text-white'
                          : plan.id === 'starter'
                            ? 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]'
                            : 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                      }`}
                    >
                      {plan.badgeLabel}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-headline text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {formatInr(price.discountedInr)}
                    </span>
                    <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      {plan.id === 'free'
                        ? 'forever'
                        : interval === 'yearly'
                          ? '/year'
                          : '/month'}
                    </span>
                    {interval === 'yearly' && price.hasAnnualSavings && (
                      <span className="ml-auto font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]">
                        Save {price.savingsPct}%
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] tabular-nums">
                    {getDailyAnchorCopy(plan, interval)}
                  </div>
                </div>

                <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-snug">
                  {plan.tagline}
                </p>

                <ul className="space-y-1.5 pt-1 text-xs text-[#172B36] dark:text-[#CBD7DD]">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.id, interval)}
                data-testid={`home-plan-cta-${plan.id}`}
                className={`cq-press min-h-[42px] w-full px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isPlus
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734]'
                    : plan.id === 'starter'
                      ? 'bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D]'
                      : 'bg-white dark:bg-[#112028] border border-[#0F6B66]/45 text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/40'
                }`}
              >
                <span>
                  {plan.id === 'starter'
                    ? interval === 'yearly'
                      ? `Start Starter · ${formatInr(price.discountedInr)}/yr`
                      : `Start Starter · ${formatInr(price.discountedInr)}/mo`
                    : plan.ctaLabel}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export const PricingPageSection: React.FC<PricingPageSectionProps> = ({
  bundleOverride,
  compactPreview = false,
  onSelectPlan,
  onTrySyntheticDemo,
}) => {
  const { catalogue: publishedCatalogue } = usePublishedPricingState();
  const catalogue = bundleOverride ?? publishedCatalogue;

  const [interval, setInterval] = useState<BillingInterval>('yearly');
  const [activeStage, setActiveStage] = useState<MedicalStage>('final_mbbs');
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    catalogue.displayCopy.faqs[0]?.id ?? null,
  );

  const activePlans = useMemo(
    () =>
      catalogue.plans
        .filter((p) => p.isEnabledInMvp && p.visibility !== 'archived')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [catalogue.plans],
  );

  const futureInstitutionPlan = useMemo(
    () => catalogue.plans.find((p) => p.id === 'institution_future'),
    [catalogue.plans],
  );

  const sortedFeatures = useMemo(
    () => [...catalogue.features].sort((a, b) => a.displayOrder - b.displayOrder),
    [catalogue.features],
  );

  const maxAnnualSavingsPct = useMemo(() => {
    let best = 0;
    for (const p of activePlans) {
      if (p.id === 'free') continue;
      const s = computeAnnualSavings(p.pricing.monthlyPriceInr, p.pricing.yearlyPriceInr);
      if (s.hasPositiveSavings && s.savingsPct > best) {
        best = s.savingsPct;
      }
    }
    return best;
  }, [activePlans]);

  return (
    <div data-testid="public-pricing-page" className="space-y-10">
      {/* Hero & Billing Cycle Toggle */}
      <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            CaseQuill Pricing &amp; Plans · Transparent INR · Gate 0 Zero-AI
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold leading-tight text-[#172B36] dark:text-[#E2ECEF]">
            {catalogue.displayCopy.heroHeadline}
          </h1>
          <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {catalogue.displayCopy.heroSubheadline}
          </p>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE]">
            {catalogue.displayCopy.valuePillars.map((pillar) => (
              <span key={pillar} className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#5EEAD4]" aria-hidden="true" />
                <span>{pillar}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Billing Cycle Selector + Honest Savings Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
          <div className="flex items-center gap-3 flex-wrap">
            <div
              role="group"
              aria-label="Select billing cycle"
              data-testid="pricing-interval-toggle"
              className="inline-flex rounded-xl bg-[#EEF3F4] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-1"
            >
              <button
                type="button"
                onClick={() => setInterval('monthly')}
                data-testid="pricing-toggle-monthly"
                className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer ${
                  interval === 'monthly'
                    ? 'bg-[#0F6B66] text-white shadow-xs'
                    : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setInterval('yearly')}
                data-testid="pricing-toggle-yearly"
                className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 inline-flex items-center gap-2 cursor-pointer ${
                  interval === 'yearly'
                    ? 'bg-[#0F6B66] text-white shadow-xs'
                    : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                <span>Yearly</span>
                {maxAnnualSavingsPct > 0 && (
                  <span
                    className={`font-mono-code text-[11px] font-bold px-1.5 py-0.5 rounded tabular-nums ${
                      interval === 'yearly'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                    }`}
                  >
                    Save up to {maxAnnualSavingsPct}%
                  </span>
                )}
              </button>
            </div>
          </div>

          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            {catalogue.displayCopy.taxNotice}
          </p>
        </div>
      </section>

      {/* Real Launch Coupon Strip */}
      <div className="rounded-2xl bg-[#E6F3F1]/70 dark:bg-[#0B2E2D]/60 border border-[#0F6B66]/25 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#084E4A] dark:text-[#D2F2EE] min-w-0">
          <Tag className="w-4 h-4 text-[#0F6B66] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
          <span className="leading-snug">
            <strong>Student Offer:</strong>{' '}
            <code className="font-mono-code font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0B171D] border border-[#0F6B66]/25">
              WARD15
            </code>{' '}
            15% off Starter &amp; Plus ·{' '}
            <code className="font-mono-code font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0B171D] border border-[#0F6B66]/25">
              CRRI200
            </code>{' '}
            ₹200 off yearly Plus
          </span>
        </div>
        <div role="group" aria-label="Choose your stage" className="flex flex-wrap items-center gap-1.5 shrink-0">
          {MEDICAL_STAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActiveStage(opt.id)}
              data-testid={`pricing-stage-${opt.id}`}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeStage === opt.id
                  ? 'bg-[#0F6B66] text-white'
                  : 'bg-white/80 dark:bg-[#0B171D]/70 text-[#172B36] dark:text-[#CBD7DD] border border-[#0F6B66]/20 hover:border-[#0F6B66]/50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Plan Cards */}
      <section aria-label="CaseQuill subscription plans">
        <div
          className={`grid gap-5 items-stretch ${
            compactPreview
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {activePlans.map((plan) => {
            const price = getEffectivePlanPrice(plan, interval);
            const isFree = plan.id === 'free';
            const isStagePick =
              (MEDICAL_STAGE_OPTIONS.find((s) => s.id === activeStage)?.recommendedPlan ?? 'plus') ===
              plan.id;
            const monthlyEquivalent =
              interval === 'yearly' && !isFree
                ? Math.round(price.discountedInr / 12)
                : price.discountedInr;

            return (
              <article
                key={plan.id}
                data-testid={`pricing-card-${plan.id}`}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-5 border transition-all ${
                  plan.recommended
                    ? 'bg-gradient-to-b from-[#EFFAF8] to-white dark:from-[#0C3535] dark:to-[#112028] border-[#0EA5A0] dark:border-[#2DD4BF] shadow-[0_18px_40px_-18px_rgba(14,165,160,0.45)]'
                    : isStagePick
                      ? 'bg-[#F7FCFB] dark:bg-[#0E2627] border-[#0F6B66]/70 ring-1 ring-[#0F6B66]/20'
                      : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46]'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 min-h-[28px]">
                      <h2 className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {plan.shortLabel}
                      </h2>
                      {plan.badgeLabel && (
                        <span
                          data-testid={`pricing-badge-${plan.id}`}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide shrink-0 ${
                            plan.recommended
                              ? 'bg-[#0F6B66] text-white'
                              : 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]'
                          }`}
                        >
                          {plan.badgeLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed md:min-h-[40px]">
                      {plan.audienceSubtitle}
                    </p>
                  </div>

                  {/* Price Block */}
                  <div className="space-y-1 py-2 border-y border-[#DFE7E7]/80 dark:border-[#263B46]/80">
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span
                        data-testid={`pricing-amount-${plan.id}`}
                        className="font-headline text-3xl sm:text-4xl font-bold text-[#172B36] dark:text-[#E2ECEF]"
                      >
                        {formatInr(price.discountedInr)}
                      </span>
                      {price.hasPromo && (
                        <span className="text-sm line-through text-[#526571] dark:text-[#A3B4BE]">
                          {formatInr(price.listInr)}
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE]">
                        {isFree
                          ? 'forever'
                          : interval === 'yearly'
                            ? '/year'
                            : '/month'}
                      </span>
                    </div>

                    <div className="text-xs text-[#526571] dark:text-[#A3B4BE] md:min-h-[38px] tabular-nums space-y-0.5">
                      <div className="font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                        {getDailyAnchorCopy(plan, interval)}
                      </div>
                      {isFree ? (
                        <span>Local device IndexedDB · Zero card required</span>
                      ) : interval === 'yearly' ? (
                        <span>
                          ≈ {formatInr(monthlyEquivalent)}/month
                          {price.hasAnnualSavings
                            ? ` · Save ${formatInr(price.savingsInr)} (${price.savingsPct}%)`
                            : ''}
                        </span>
                      ) : (
                        <span>
                          Or {formatInr(plan.pricing.yearlyPriceInr)}/year
                          {price.hasAnnualSavings ? ` (save ${price.savingsPct}%)` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Key Limits Strip */}
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
                      <dt className="text-[#526571] dark:text-[#A3B4BE] text-[11px]">Active Cases</dt>
                      <dd className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums mt-0.5">
                        Up to {plan.maxActiveCases.toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
                      <dt className="text-[#526571] dark:text-[#A3B4BE] text-[11px]">Cloud Storage</dt>
                      <dd className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums mt-0.5">
                        {plan.cloudSyncEnabled
                          ? formatStorageQuotaLabel(plan.cloudStorageQuotaBytes)
                          : 'Local only'}
                      </dd>
                    </div>
                  </dl>

                  {/* Highlights List */}
                  <ul className="space-y-2 text-xs sm:text-sm text-[#364954] dark:text-[#CBD7DD]">
                    {plan.highlights.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2 leading-snug">
                        <Check
                          className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Single Primary CTA per Plan */}
                <button
                  type="button"
                  onClick={() => onSelectPlan(plan.id, interval)}
                  data-testid={`pricing-cta-${plan.id}`}
                  className={`cq-press min-h-[46px] w-full px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    plan.recommended
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] hover:bg-[#084E4A]'
                      : isFree
                        ? 'bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#0F6B66]/45 text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/40'
                        : 'bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D] hover:opacity-95'
                  }`}
                >
                  <span>
                    {plan.id === 'starter'
                      ? interval === 'yearly'
                        ? `Start Starter · ${formatInr(price.discountedInr)}/yr`
                        : `Start Starter · ${formatInr(price.discountedInr)}/mo`
                      : plan.ctaLabel}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>

        {/* Future Institutional Plan Notice (Disabled in MVP) */}
        {futureInstitutionPlan && !compactPreview && (
          <div className="mt-4 rounded-2xl bg-[#F7F9F8] dark:bg-[#0E1C24] border border-dashed border-[#9FB3B8] dark:border-[#3A5260] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {futureInstitutionPlan.name} — Post-MVP Roadmap
              </div>
              <p className="text-[#526571] dark:text-[#A3B4BE]">
                {futureInstitutionPlan.tagline}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#E2E8F0] dark:bg-slate-800 text-[#334155] dark:text-slate-300 font-semibold uppercase tracking-wide text-[10px]">
              FUTURE · NOT FOR SALE IN MVP
            </span>
          </div>
        )}
      </section>

      {/* Feature Comparison Matrix Driven Directly from Published Catalogue */}
      {!compactPreview && (
        <section
          aria-label="Full plan feature comparison matrix"
          data-testid="pricing-comparison-matrix"
          className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Compare Every Plan Side by Side
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
              {catalogue.displayCopy.comparisonFootnote}
            </p>
          </div>

          <div className="overflow-x-auto cq-scroller-x rounded-2xl border border-[#DFE7E7] dark:border-[#263B46]">
            <table className="w-full min-w-[680px] text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F7F9F8] dark:bg-[#0B171D] border-b border-[#DFE7E7] dark:border-[#263B46]">
                  <th className="py-3.5 px-4 font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Capability / Limit
                  </th>
                  {activePlans.map((p) => (
                    <th
                      key={p.id}
                      className={`py-3.5 px-4 text-center font-headline font-bold ${
                        p.recommended
                          ? 'text-[#0F6B66] dark:text-[#5EEAD4] bg-[#E6F3F1]/50 dark:bg-[#084E4A]/35'
                          : 'text-[#172B36] dark:text-[#E2ECEF]'
                      }`}
                    >
                      {p.shortLabel}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                {sortedFeatures.map((feat) => (
                  <tr key={feat.id} className="hover:bg-[#F7F9F8]/60 dark:hover:bg-[#162730]/50">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                        {feat.name}
                      </div>
                      <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                        {feat.description}
                      </div>
                    </td>
                    {activePlans.map((plan) => (
                      <td
                        key={`${feat.id}-${plan.id}`}
                        className={`py-3.5 px-4 text-center ${
                          plan.recommended ? 'bg-[#E6F3F1]/25 dark:bg-[#084E4A]/15' : ''
                        }`}
                      >
                        {renderFeatureCellValue(plan, feat.key, feat.availability)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Local-Only Free vs Paid Cloud Storage & Cancellation Integrity */}
      {!compactPreview && (
        <section className="grid md:grid-cols-2 gap-5 items-stretch">
          <div className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#0F6B66] dark:text-[#72C8C0] font-headline font-bold text-base">
              <HardDrive className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2>Free Tier: 100% Local-First on Your Device</h2>
            </div>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Your drafts live inside your browser&apos;s IndexedDB storage on your phone or laptop.
              You can write inside hospital wards without signal, export SHA-256 verified JSON
              backups anytime, and practice without creating a paid account.
            </p>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#0F6B66] dark:text-[#72C8C0] font-headline font-bold text-base">
              <Cloud className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2>Paid Tiers: Explicit-Consent Cloud &amp; Non-Destructive Cancel</h2>
            </div>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Before syncing existing local drafts to encrypted cloud storage, CaseQuill always asks
              for your explicit consent. If you cancel or downgrade later, we never delete or lock
              your existing case notes — read and export access remain yours forever.
            </p>
          </div>
        </section>
      )}

      {/* Trust Disclosure Banner */}
      {!compactPreview && (
        <section className="rounded-2xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/30 p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#1E4768] dark:text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs sm:text-sm text-[#1E4768] dark:text-[#D6EBFA]">
            <div className="font-headline font-bold flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gate 0 Zero-AI &amp; Sandbox Checkout Honesty</span>
            </div>
            <p className="leading-relaxed opacity-95">{catalogue.displayCopy.trustNotice}</p>
          </div>
        </section>
      )}

      {/* Interactive Pricing FAQs */}
      {!compactPreview && catalogue.displayCopy.faqs.length > 0 && (
        <section aria-label="Pricing Frequently Asked Questions" className="space-y-3">
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Frequently Asked Questions About Plans &amp; Billing
          </h2>
          <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
            {catalogue.displayCopy.faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F7F9F8] dark:hover:bg-[#162730] cursor-pointer"
                  >
                    <span className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#526571] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Closing CTA */}
      {!compactPreview && (
        <section className="rounded-3xl bg-gradient-to-r from-[#0F6B66] to-[#084E4A] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-headline text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#72C8C0]" aria-hidden="true" />
              <span>{catalogue.displayCopy.closingCtaHeadline}</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#D2F2EE]">
              {catalogue.displayCopy.closingCtaSubtext}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectPlan('free', interval)}
              className="cq-press min-h-[44px] px-4 rounded-xl bg-white text-[#084E4A] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Start Free Workspace</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {onTrySyntheticDemo && (
              <button
                type="button"
                onClick={onTrySyntheticDemo}
                className="cq-press min-h-[44px] px-4 rounded-xl border border-white/35 text-white text-xs sm:text-sm font-semibold hover:bg-white/10 cursor-pointer"
              >
                Try Synthetic Case First
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
