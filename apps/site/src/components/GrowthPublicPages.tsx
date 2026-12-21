import React, { useMemo, useState } from 'react';
import {
  AFFILIATE_PROMO_ASSETS,
  AFFILIATE_TIER_METADATA,
  AMBASSADOR_LEVEL_METADATA,
  formatInrFromPaise,
} from '@casequill/config';
import type { AffiliateProfile, AffiliateTier, CampusAmbassadorProfile } from '@casequill/schemas';
import { SelectDropdown } from '@casequill/ui';
import {
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  Gift,
  GraduationCap,
  IndianRupee,
  Lock,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  claimFriendReferralLocally,
  computeLocalWalletSummary,
  estimatePartnerCommissionForCalculator,
  readPendingReferralCapture,
  submitAffiliateApplicationLocally,
  submitAmbassadorApplicationLocally,
  useGrowthState,
} from '../../../app/src/lib/growth-store.ts';
import { GrowthShareKit } from '../../../app/src/components/GrowthShareKit.tsx';

export interface GrowthPublicPageNavProps {
  onNavigateSite: (
    path: '/referral-programme' | '/affiliate' | '/campus-ambassador' | '/growth-terms' | '/pricing' | '/clinical-safety',
  ) => void;
  onLaunchReferralsHub: () => void;
}

export const ReferralProgrammePublicPage: React.FC<GrowthPublicPageNavProps> = ({
  onNavigateSite,
  onLaunchReferralsHub,
}) => {
  const growth = useGrowthState();
  const pendingCapture = useMemo(() => readPendingReferralCapture(), []);
  const [inviteCodeInput, setInviteCodeInput] = useState(pendingCapture?.code ?? '');
  const [claimMessage, setClaimMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );

  const rewardInr = formatInrFromPaise(growth.config.referrerRewardInrPaise);
  const friendDays = growth.config.friendPreviewDays;
  const holdDays = growth.config.refundReviewHoldDays;
  const monthlyCap = growth.config.monthlyReferralRewardCapCount;

  const handleClaimPreview = (e: React.FormEvent) => {
    e.preventDefault();
    const res = claimFriendReferralLocally({
      codeInput: inviteCodeInput,
      campaignSlug: pendingCapture?.campaignSlug ?? null,
    });
    if (!res.ok) {
      setClaimMessage({ kind: 'error', text: res.message });
      return;
    }
    setClaimMessage({
      kind: 'ok',
      text: `${friendDays}-day Plus preview activated using ${res.codeUsed} (expires ${res.expiresAt.slice(0, 10)}). Zero payment card required.`,
    });
  };

  return (
    <div data-testid="public-referral-programme-page" className="space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 lg:p-10 grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <Gift className="w-4 h-4" aria-hidden="true" />
            <span>Student Referral Programme · Optional &amp; Zero-Pressure</span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold leading-tight text-[#172B36] dark:text-[#E2ECEF]">
            Share CaseQuill with Batchmates. Unlock {friendDays}-Day Plus Previews &amp; {rewardInr} Credits.
          </h1>
          <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Every friend you invite receives a <strong>{friendDays}-day Plus preview</strong> with no payment card required and zero automatic conversion. After they verify email, draft a case, complete a paid upgrade, and pass the {holdDays}-day refund review window, you earn <strong>{rewardInr} CaseQuill wallet credit</strong>.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={onLaunchReferralsHub}
              data-testid="referral-public-open-hub-btn"
              className="cq-press min-h-[44px] px-5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open My Referral Hub &amp; QR Code</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSite('/affiliate')}
              className="cq-press min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
            >
              Creator / Affiliate Programme
            </button>
          </div>

          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            100% optional: Free accounts keep full offline bedside capture and JSON backup exports without ever referring anyone.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-[#DFE7E7] dark:border-[#263B46] bg-[#0B171D]">
            <picture>
              <source
                srcSet="/src/assets/images/growth_student_referral_1797609059193.webp"
                type="image/webp"
              />
              <img
                src="/src/assets/images/growth_student_referral_1797609059193.jpg"
                alt="Indian medical students discussing structured clinical case documentation together in a bright hospital corridor"
                width={1024}
                height={571}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover"
              />
            </picture>
          </div>
        </div>
      </section>

      {/* Claim Invite Code / Friend Preview Box */}
      <section className="rounded-2xl bg-[#E6F3F1]/70 dark:bg-[#084E4A]/45 border border-[#0F6B66]/30 p-5 sm:p-6 grid lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-1.5">
          <h2 className="font-headline text-lg font-bold text-[#084E4A] dark:text-[#D2F2EE]">
            Have a Batchmate&apos;s Referral Code? Activate Your {friendDays}-Day Plus Preview
          </h2>
          <p className="text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
            Try synced multi-device backups cleanly before deciding on any paid plan. When the {friendDays}-day preview ends, your workspace drops gently back to Free with every case draft intact.
          </p>
        </div>
        <form onSubmit={handleClaimPreview} className="lg:col-span-5 space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
              placeholder="Enter invite code (e.g. CQ-9M2P4K)"
              aria-label="Enter batchmate referral code"
              data-testid="public-referral-claim-input"
              className="flex-1 min-w-0 w-full min-h-[42px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-mono-code text-xs sm:text-sm uppercase"
            />
            <button
              type="submit"
              data-testid="public-referral-claim-submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold shrink-0 w-full sm:w-auto cursor-pointer"
            >
              Claim Preview
            </button>
          </div>
          {claimMessage && (
            <p
              role="status"
              data-testid="public-referral-claim-feedback"
              className={`text-xs font-semibold ${
                claimMessage.kind === 'ok'
                  ? 'text-[#084E4A] dark:text-[#72C8C0]'
                  : 'text-[#8C261F] dark:text-[#FECACA]'
              }`}
            >
              {claimMessage.text}
            </p>
          )}
        </form>
      </section>

      {/* Two-Sided Qualification Funnel */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Transparent Qualification Steps &amp; Reward Rules
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSite('/growth-terms')}
            className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline cursor-pointer"
          >
            Read Growth Terms (Draft)
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            [
              '1. Opaque Link Click',
              'Friend opens your CQ-XXXXXX code link or scans your QR card. Zero names, emails, or clinical data appear in the URL.',
            ],
            [
              '2. Email Verified + Draft',
              `Friend creates an account, claims their ${friendDays}-day Plus preview (no card required), and creates their first practice case.`,
            ],
            [
              '3. First Paid Upgrade',
              'If your friend genuinely chooses a paid Starter, Plus, or Pro subscription, the reward enters Pending Hold.',
            ],
            [
              `4. ${holdDays}-Day Review Release`,
              `After ${holdDays} days with zero refunds, chargebacks, or self-referral flags, ${rewardInr} posts to your CaseQuill subscription wallet.`,
            ],
          ].map(([title, desc]) => (
            <article
              key={title}
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2"
            >
              <h3 className="font-headline text-sm font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                {title}
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Milestones & Fair Limits */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Qualified Referral Milestones &amp; Safeguards
          </h2>
          <span className="text-xs font-mono-code text-[#526571] dark:text-[#A3B4BE]">
            Monthly Cap: {monthlyCap} qualified · Max Wallet: {formatInrFromPaise(growth.config.maxWalletBalanceInrPaise)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {growth.config.milestones.map((m) => (
            <div
              key={m.threshold}
              className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-1"
            >
              <div className="font-mono-code text-lg font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                {m.threshold}
              </div>
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">{m.title}</div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                {m.bonusWalletInrPaise > 0
                  ? `+${formatInrFromPaise(m.bonusWalletInrPaise)} credit`
                  : `+${m.bonusPreviewDays}d preview`}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 p-4 flex items-start gap-3 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Wallet Rules &amp; Self-Referral Protection:</strong> CaseQuill wallet credits reduce subscription invoices and cannot be withdrawn as cash. Same-person alternate accounts, circular referral loops, or spam invitations are automatically rejected and reversed on payment refund.
          </p>
        </div>
      </section>
    </div>
  );
};

export const AffiliateProgrammePublicPage: React.FC<GrowthPublicPageNavProps> = ({
  onNavigateSite,
}) => {
  const growth = useGrowthState();
  const [calcSignups, setCalcSignups] = useState(25);
  const [calcPlanPriceInr, setCalcPlanPriceInr] = useState(149);
  const [calcTier, setCalcTier] = useState<AffiliateTier>('standard_affiliate');
  const [gstInclusive, setGstInclusive] = useState(true);

  const [displayName, setDisplayName] = useState('');
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<AffiliateProfile['channelType']>('youtube');
  const [channelUrl, setChannelUrl] = useState('');
  const [requestedCoupon, setRequestedCoupon] = useState('');
  const [disclosureAccepted, setDisclosureAccepted] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );

  const myAffiliate = useMemo(
    () => growth.affiliates.find((a) => a.affiliateId === growth.myAffiliateId) ?? null,
    [growth.affiliates, growth.myAffiliateId],
  );

  const myCommissions = useMemo(
    () =>
      myAffiliate
        ? growth.commissionLedger.filter((c) => c.affiliateId === myAffiliate.affiliateId)
        : [],
    [growth.commissionLedger, myAffiliate],
  );

  const commissionBps =
    growth.config.defaultCommissionBpsByTier[calcTier] ??
    AFFILIATE_TIER_METADATA[calcTier].defaultCommissionBps;

  const estimate = useMemo(
    () =>
      estimatePartnerCommissionForCalculator({
        monthlySignups: calcSignups,
        planPriceInrPaise: calcPlanPriceInr * 100,
        taxRatePct: gstInclusive ? 18 : 0,
        commissionBps,
      }),
    [calcSignups, calcPlanPriceInr, gstInclusive, commissionBps],
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitAffiliateApplicationLocally({
      displayName,
      channelName,
      channelType,
      channelUrl,
      tier: calcTier,
      requestedCouponCode: requestedCoupon,
      disclosureAccepted,
    });
    if (!res.ok) {
      setSubmitFeedback({ kind: 'error', text: res.message });
      return;
    }
    setSubmitFeedback({
      kind: 'ok',
      text: `Affiliate application (${res.profile.affiliateId}) recorded with status PENDING REVIEW. Admins can approve your profile and personal coupon inside Admin -> Growth & Marketing.`,
    });
  };

  return (
    <div data-testid="public-affiliate-page" className="space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 lg:p-10 grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            <span>Affiliate Partner Programme · Medical Educators &amp; Creators</span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold leading-tight text-[#172B36] dark:text-[#E2ECEF]">
            Partner With India&apos;s Zero-AI Clinical Documentation Workspace.
          </h1>
          <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Built for MBBS educators, YouTube medical channels, Telegram study groups, coaching faculty, and campus mentors. Earn transparent recurring commissions on net collected subscription fees (excluding GST, refunds, and wallet credits).
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#affiliate-apply"
              className="cq-press min-h-[44px] px-5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Apply as Affiliate Partner</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onNavigateSite('/campus-ambassador')}
              className="cq-press min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
            >
              Campus Ambassador Programme
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-[#DFE7E7] dark:border-[#263B46] bg-[#0B171D]">
            <picture>
              <source
                srcSet="/src/assets/images/growth_affiliate_partner_1797609058133.webp"
                type="image/webp"
              />
              <img
                src="/src/assets/images/growth_affiliate_partner_1797609058133.jpg"
                alt="Medical educator presenting structured clinical case sheet preparation in a study studio"
                width={1024}
                height={571}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover"
              />
            </picture>
          </div>
        </div>
      </section>

      {/* Commission Tiers & Honest Payout Rules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Authorised Affiliate Tiers &amp; Commission Rules
          </h2>
          <span className="text-xs font-mono-code text-[#526571] dark:text-[#A3B4BE]">
            Min Payout Threshold: {formatInrFromPaise(growth.config.minimumPayoutInrPaise)} · Hold: {growth.config.refundReviewHoldDays} days
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['campus_ambassador', 'standard_affiliate', 'approved_creator_partner', 'institutional_partner'] as AffiliateTier[]).map(
            (tierId) => {
              const meta = AFFILIATE_TIER_METADATA[tierId];
              const liveBps = growth.config.defaultCommissionBpsByTier[tierId] ?? meta.defaultCommissionBps;
              return (
                <article
                  key={tierId}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                      {meta.label}
                    </div>
                    <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {(liveBps / 100).toFixed(0)}%{' '}
                      <span className="text-xs font-normal text-[#526571] dark:text-[#A3B4BE]">
                        / {growth.config.defaultCommissionDurationMonths} mo
                      </span>
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                      {meta.notes}
                    </p>
                  </div>
                  <div className="text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE] pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
                    Manual approval + personal tracking coupon
                  </div>
                </article>
              );
            },
          )}
        </div>
      </section>

      {/* Interactive Illustrative Commission Calculator */}
      <section
        data-testid="affiliate-commission-calculator"
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Calculator className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Illustrative Commission Estimator
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Mathematical illustration only — not guaranteed income. Actual commissions depend on verified paid conversions after refunds and GST exclusion.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-[#FFF4DF] dark:bg-[#5C3804]/50 text-[#6B4208] dark:text-[#FFF4DF] text-[11px] font-bold">
            Illustrative Estimate Only
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="space-y-1.5 text-xs font-semibold min-w-0">
            <span className="block">Monthly Paid Subscribers: {calcSignups}</span>
            <input
              type="range"
              min={1}
              max={200}
              value={calcSignups}
              onChange={(e) => setCalcSignups(Number(e.target.value))}
              data-testid="calc-signups-slider"
              className="w-full accent-[#0F6B66]"
            />
          </label>

          <div className="space-y-1.5 text-xs font-semibold min-w-0">
            <span className="block">Plan Tier Price (INR/mo)</span>
            <SelectDropdown
              value={String(calcPlanPriceInr)}
              onChange={(val) => setCalcPlanPriceInr(Number(val))}
              ariaLabel="Plan Tier Price"
              size="sm"
              minWidthClass="min-w-0"
              className="w-full"
              testId="calc-plan-select"
              options={[
                { value: '49', label: 'Starter Monthly (₹49)' },
                { value: '149', label: 'Plus Monthly (₹149)' },
                { value: '499', label: 'Starter Annual (₹499)' },
                { value: '1499', label: 'Plus Annual (₹1,499)' },
              ]}
            />
          </div>

          <div className="space-y-1.5 text-xs font-semibold min-w-0">
            <span className="block">Partner Tier</span>
            <SelectDropdown<AffiliateTier>
              value={calcTier}
              onChange={(val) => setCalcTier(val)}
              ariaLabel="Partner Tier"
              size="sm"
              minWidthClass="min-w-0"
              className="w-full"
              testId="calc-tier-select"
              options={[
                { value: 'campus_ambassador', label: 'Campus Ambassador (15%)' },
                { value: 'standard_affiliate', label: 'Standard Affiliate (20%)' },
                { value: 'approved_creator_partner', label: 'Creator Partner (25%)' },
                { value: 'institutional_partner', label: 'Institutional Partner (25%)' },
              ]}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={gstInclusive}
              onChange={(e) => setGstInclusive(e.target.checked)}
              className="w-4 h-4 accent-[#0F6B66]"
            />
            <span>Exclude 18% GST before commission</span>
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] tabular-nums">
          <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-4">
            <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Gross Collected</div>
            <div className="font-mono-code text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {formatInrFromPaise(estimate.grossPaise)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-4">
            <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Net Commissionable (Ex-GST)</div>
            <div className="font-mono-code text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {formatInrFromPaise(estimate.netCommissionablePaise)}
            </div>
          </div>
          <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/55 p-4 border border-[#0F6B66]/25">
            <div className="text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE]">
              Illustrative Monthly Commission ({(commissionBps / 100).toFixed(0)}%)
            </div>
            <div
              data-testid="calc-commission-output"
              className="font-mono-code text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0]"
            >
              {formatInrFromPaise(estimate.estimatedCommissionPaise)}
            </div>
          </div>
        </div>
      </section>

      {/* Affiliate Promo Templates & Disclosure Rules */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-4">
        <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
          Approved Educational Scripts &amp; Mandatory Disclosure Guide
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {AFFILIATE_PROMO_ASSETS.map((asset) => (
            <div
              key={asset.id}
              className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-sm font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {asset.title}
                </span>
                <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                  {asset.category.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-[#364954] dark:text-[#CBD7DD] leading-relaxed">
                {asset.copyText}
              </p>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/35 p-4 text-xs text-[#7A2822] dark:text-[#FCEDEA] leading-relaxed">
          <strong>Strict Ethical &amp; ASCI Compliance Rule:</strong> Affiliates must clearly disclose partner links (#ad / #affiliate), never advertise CaseQuill as an AI diagnostic generator or clinical decision engine, and never pay for branded search trademark ads.
        </div>
      </section>

      {/* Affiliate Application OR Live Partner Dashboard */}
      <section
        id="affiliate-apply"
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-5"
      >
        {myAffiliate ? (
          <div data-testid="affiliate-partner-dashboard" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Partner Status &amp; Earnings Dashboard — {myAffiliate.channelName}
                </h2>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Tier: {AFFILIATE_TIER_METADATA[myAffiliate.tier].label} · Rate: {(myAffiliate.commissionBps / 100).toFixed(0)}% · Code: <span className="font-mono-code font-bold">{myAffiliate.referralCode}</span>
                  {myAffiliate.personalCouponCode && ` · Coupon: ${myAffiliate.personalCouponCode}`}
                </p>
              </div>
              <span
                data-testid="affiliate-application-status"
                className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${
                  myAffiliate.status === 'approved'
                    ? 'bg-[#E6F3F1] text-[#084E4A]'
                    : myAffiliate.status === 'pending'
                      ? 'bg-[#FFF4DF] text-[#6B4208]'
                      : 'bg-[#FCEDEA] text-[#7A2822]'
                }`}
              >
                {myAffiliate.status}
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46]">
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Pending Hold Commissions</div>
                <div className="font-mono-code text-lg font-bold">
                  {formatInrFromPaise(
                    myCommissions
                      .filter((c) => c.status === 'pending')
                      .reduce((s, c) => s + c.commissionInrPaise, 0),
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46]">
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Approved Ready for Batch</div>
                <div className="font-mono-code text-lg font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {formatInrFromPaise(
                    myCommissions
                      .filter((c) => c.status === 'approved')
                      .reduce((s, c) => s + c.commissionInrPaise, 0),
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 border border-[#DFE7E7] dark:border-[#263B46]">
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Paid Out</div>
                <div className="font-mono-code text-lg font-bold">
                  {formatInrFromPaise(
                    myCommissions
                      .filter((c) => c.status === 'paid_or_redeemed')
                      .reduce((s, c) => s + c.commissionInrPaise, 0),
                  )}
                </div>
              </div>
            </div>

            {myAffiliate.status === 'approved' && (
              <GrowthShareKit
                referralCode={myAffiliate.referralCode}
                landingPath="/affiliate"
                campaignSlug={myAffiliate.personalCouponCode?.toLowerCase() ?? 'partner'}
                compact
              />
            )}
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <div>
              <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Apply to Become an Authorised CaseQuill Affiliate
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Every affiliate application is reviewed manually by Growth Operations before activating commissions or personal coupon codes.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="space-y-1 text-xs font-semibold">
                <span>Your Name / Educator Name *</span>
                <input
                  required
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Dr. Aarav / MedEd Channel"
                  data-testid="affiliate-name-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span>Channel / Community Name *</span>
                <input
                  required
                  type="text"
                  value={channelName}
                  onChange={(e) => setChannelName(e.target.value)}
                  placeholder="e.g. Clinical Ward Notes YouTube"
                  data-testid="affiliate-channel-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <div className="space-y-1 text-xs font-semibold min-w-0">
                <span className="block">Primary Channel Type</span>
                <SelectDropdown<AffiliateProfile['channelType']>
                  value={channelType}
                  onChange={(val) => setChannelType(val)}
                  ariaLabel="Primary Channel Type"
                  size="sm"
                  minWidthClass="min-w-0"
                  className="w-full"
                  options={[
                    { value: 'youtube', label: 'YouTube / Video Channel' },
                    { value: 'instagram', label: 'Instagram / Shorts Educator' },
                    { value: 'telegram_discord', label: 'Telegram / Discord Study Channel' },
                    { value: 'medical_blog', label: 'Medical Blog / Resource' },
                    { value: 'newsletter', label: 'Academic Newsletter' },
                    { value: 'education_partner', label: 'Coaching / Education Partner' },
                    { value: 'student_org', label: 'College Medical Society' },
                  ]}
                />
              </div>

              <label className="space-y-1 text-xs font-semibold">
                <span>Channel URL *</span>
                <input
                  required
                  type="url"
                  value={channelUrl}
                  onChange={(e) => setChannelUrl(e.target.value)}
                  placeholder="https://youtube.com/@yourchannel"
                  data-testid="affiliate-url-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span>Preferred Personal Coupon Code (optional)</span>
                <input
                  type="text"
                  value={requestedCoupon}
                  onChange={(e) => setRequestedCoupon(e.target.value.toUpperCase())}
                  placeholder="e.g. WARDMED10"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code uppercase"
                />
              </label>

              <div className="space-y-1 text-xs font-semibold min-w-0">
                <span className="block">Requested Tier</span>
                <SelectDropdown<AffiliateTier>
                  value={calcTier}
                  onChange={(val) => setCalcTier(val)}
                  ariaLabel="Requested Tier"
                  size="sm"
                  minWidthClass="min-w-0"
                  className="w-full"
                  options={[
                    { value: 'standard_affiliate', label: 'Standard Affiliate (20%)' },
                    { value: 'approved_creator_partner', label: 'Approved Creator Partner (25%)' },
                    { value: 'institutional_partner', label: 'Institutional Partner (25%)' },
                    { value: 'campus_ambassador', label: 'Campus Ambassador (15%)' },
                  ]}
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#364954] dark:text-[#CBD7DD] cursor-pointer">
              <input
                type="checkbox"
                checked={disclosureAccepted}
                onChange={(e) => setDisclosureAccepted(e.target.checked)}
                data-testid="affiliate-disclosure-checkbox"
                className="mt-0.5 w-4 h-4 accent-[#0F6B66]"
              />
              <span>
                I agree to include clear partner disclosure on promotional links, make zero clinical/diagnostic claims, and accept manual payout review rules in{' '}
                <button
                  type="button"
                  onClick={() => onNavigateSite('/growth-terms')}
                  className="text-[#0F6B66] dark:text-[#72C8C0] underline font-semibold"
                >
                  Growth Terms (Draft)
                </button>
                .
              </span>
            </label>

            <button
              type="submit"
              data-testid="affiliate-submit-btn"
              className="min-h-[44px] px-5 rounded-xl bg-[#0F6B66] text-white text-sm font-semibold cursor-pointer"
            >
              Submit Affiliate Application
            </button>
          </form>
        )}

        {submitFeedback && (
          <p
            role="status"
            data-testid="affiliate-submit-feedback"
            className={`text-xs font-semibold ${
              submitFeedback.kind === 'ok'
                ? 'text-[#0F6B66] dark:text-[#72C8C0]'
                : 'text-[#8C261F] dark:text-[#FECACA]'
            }`}
          >
            {submitFeedback.text}
          </p>
        )}
      </section>
    </div>
  );
};

export const CampusAmbassadorPublicPage: React.FC<GrowthPublicPageNavProps> = ({
  onNavigateSite,
}) => {
  const growth = useGrowthState();
  const [applicantName, setApplicantName] = useState('');
  const [medicalCollege, setMedicalCollege] = useState('');
  const [cityState, setCityState] = useState('');
  const [academicCohort, setAcademicCohort] =
    useState<CampusAmbassadorProfile['academicCohort']>('mbbs_year_3_final');
  const [pledgeChecked, setPledgeChecked] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const myAmbassador = useMemo(
    () => growth.ambassadors.find((m) => m.ambassadorId === growth.myAmbassadorId) ?? null,
    [growth.ambassadors, growth.myAmbassadorId],
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitAmbassadorApplicationLocally({
      applicantName,
      medicalCollege,
      cityState,
      academicCohort,
      complianceConfirmed: pledgeChecked,
    });
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.message });
      return;
    }
    setFeedback({
      kind: 'ok',
      text: `Ambassador application (${res.profile.ambassadorId}) submitted with status PENDING. Verified certificates unlock only after approval and verified demo completion.`,
    });
  };

  return (
    <div data-testid="public-campus-ambassador-page" className="space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 lg:p-10 grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <GraduationCap className="w-4 h-4" aria-hidden="true" />
            <span>Medical College Campus Ambassador Programme</span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold leading-tight text-[#172B36] dark:text-[#E2ECEF]">
            Lead Practical Clinical Case-Taking Workshops at Your Medical College.
          </h1>
          <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Represent CaseQuill responsibly in MBBS posting orientations, academic clubs, and ward handover demos. Single-level merit recognition only — zero MLM trees, zero recruitment overrides, zero unpaid spam targets.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#ambassador-apply"
              className="cq-press min-h-[44px] px-5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Apply as Campus Ambassador</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onNavigateSite('/clinical-safety')}
              className="cq-press min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
            >
              Zero-AI &amp; Clinical Safety Charter
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-[#DFE7E7] dark:border-[#263B46] bg-[#0B171D]">
            <picture>
              <source
                srcSet="/src/assets/images/growth_campus_ambassador_1797609056764.webp"
                type="image/webp"
              />
              <img
                src="/src/assets/images/growth_campus_ambassador_1797609056764.jpg"
                alt="Medical college campus ambassador demonstrating CaseQuill on a tablet during a student seminar"
                width={1024}
                height={571}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover"
              />
            </picture>
          </div>
        </div>
      </section>

      {/* Ambassador Progression Levels */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['campus_representative', 'campus_ambassador', 'senior_campus_ambassador', 'regional_ambassador'] as const).map(
          (lvl) => {
            const meta = AMBASSADOR_LEVEL_METADATA[lvl];
            return (
              <article
                key={lvl}
                className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Award className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  <span className="font-mono-code text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE]">
                    Verified Track
                  </span>
                </div>
                <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {meta.label}
                </h3>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                  {meta.benefitsSummary}
                </p>
              </article>
            );
          },
        )}
      </section>

      {/* Ethics Charter */}
      <section className="rounded-2xl bg-[#FFF4DF]/75 dark:bg-[#5C3804]/40 border border-[#C98A2B]/40 p-5 space-y-2 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
        <div className="font-headline text-sm font-bold">
          Strict Single-Level Ethical Ambassador Rules (Zero MLM)
        </div>
        <p className="leading-relaxed">
          Ambassadors earn recognition strictly from their own educational workshops and direct attributed sign-ups. Sub-ambassador downlines, multi-tier overrides, unsolicited batch WhatsApp spamming, or printing patient identifiers on posters are strictly prohibited.
        </p>
      </section>

      {/* Application or Live Ambassador Kit */}
      <section
        id="ambassador-apply"
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-5"
      >
        {myAmbassador ? (
          <div data-testid="ambassador-hub-panel" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {myAmbassador.applicantName} — {myAmbassador.medicalCollege}
                </h2>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Level: {AMBASSADOR_LEVEL_METADATA[myAmbassador.level].label} · Demos Recorded: {myAmbassador.demosConductedCount} · Code: <span className="font-mono-code font-bold">{myAmbassador.referralCode}</span>
                </p>
              </div>
              <span
                data-testid="ambassador-application-status"
                className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${
                  myAmbassador.status === 'approved'
                    ? 'bg-[#E6F3F1] text-[#084E4A]'
                    : myAmbassador.status === 'pending'
                      ? 'bg-[#FFF4DF] text-[#6B4208]'
                      : 'bg-[#FCEDEA] text-[#7A2822]'
                }`}
              >
                {myAmbassador.status}
              </span>
            </div>

            {myAmbassador.certificateId && myAmbassador.certificateIssuedAt ? (
              <div
                data-testid="ambassador-certificate-card"
                className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/55 border border-[#0F6B66]/35 p-4 flex items-start gap-3"
              >
                <ShieldCheck className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs space-y-1">
                  <div className="font-headline font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                    Verified Campus Ambassador Certificate Issued
                  </div>
                  <p className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    Certificate ID: {myAmbassador.certificateId} · Issued {myAmbassador.certificateIssuedAt.slice(0, 10)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 text-xs text-[#526571] dark:text-[#A3B4BE]">
                Certificate status: Pending admin approval and verified campus demo completion.
              </div>
            )}

            {myAmbassador.status === 'approved' && (
              <GrowthShareKit
                referralCode={myAmbassador.referralCode}
                landingPath="/campus-ambassador"
                campaignSlug="campus-ambassador"
                compact
              />
            )}
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <div>
              <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Apply to Represent CaseQuill at Your Medical College
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Open to genuine MBBS students, CRRI interns, and PG residents across India.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="space-y-1 text-xs font-semibold">
                <span>Full Name *</span>
                <input
                  required
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Your name"
                  data-testid="ambassador-name-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span>Medical College Name *</span>
                <input
                  required
                  type="text"
                  value={medicalCollege}
                  onChange={(e) => setMedicalCollege(e.target.value)}
                  placeholder="e.g. Grant Government Medical College"
                  data-testid="ambassador-college-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span>City &amp; State *</span>
                <input
                  required
                  type="text"
                  value={cityState}
                  onChange={(e) => setCityState(e.target.value)}
                  placeholder="e.g. Mumbai, Maharashtra"
                  data-testid="ambassador-city-input"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
                />
              </label>

              <div className="space-y-1 text-xs font-semibold min-w-0">
                <span className="block">Current Academic Cohort</span>
                <SelectDropdown<CampusAmbassadorProfile['academicCohort']>
                  value={academicCohort}
                  onChange={(val) => setAcademicCohort(val)}
                  ariaLabel="Current Academic Cohort"
                  size="sm"
                  minWidthClass="min-w-0"
                  className="w-full"
                  options={[
                    { value: 'mbbs_year_1_2', label: '1st / 2nd MBBS' },
                    { value: 'mbbs_year_3_final', label: '3rd / Final MBBS' },
                    { value: 'intern_crri', label: 'CRRI / House Surgeon Intern' },
                    { value: 'pg_student', label: 'PG Resident / Tutor' },
                    { value: 'club_lead', label: 'Medical Society / Club Lead' },
                  ]}
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#364954] dark:text-[#CBD7DD] cursor-pointer">
              <input
                type="checkbox"
                checked={pledgeChecked}
                onChange={(e) => setPledgeChecked(e.target.checked)}
                data-testid="ambassador-pledge-checkbox"
                className="mt-0.5 w-4 h-4 accent-[#0F6B66]"
              />
              <span>
                I commit to zero patient-identifiable data sharing, zero diagnostic/medical-advice claims, single-level merit conduct (zero MLM), and only requesting a verified certificate after genuine completion.
              </span>
            </label>

            <button
              type="submit"
              data-testid="ambassador-submit-btn"
              className="min-h-[44px] px-5 rounded-xl bg-[#0F6B66] text-white text-sm font-semibold cursor-pointer"
            >
              Submit Campus Ambassador Application
            </button>
          </form>
        )}

        {feedback && (
          <p
            role="status"
            data-testid="ambassador-submit-feedback"
            className={`text-xs font-semibold ${
              feedback.kind === 'ok'
                ? 'text-[#0F6B66] dark:text-[#72C8C0]'
                : 'text-[#8C261F] dark:text-[#FECACA]'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </section>
    </div>
  );
};

export const GrowthTermsPublicPage: React.FC<GrowthPublicPageNavProps> = ({
  onNavigateSite,
}) => {
  const growth = useGrowthState();
  return (
    <div data-testid="public-growth-terms-page" className="space-y-6">
      <div className="rounded-2xl bg-[#FFF4DF] dark:bg-[#5C3804]/50 border border-[#C98A2B]/40 p-4 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
        <strong>Draft Legal Document (v1.0):</strong> Pending qualified Indian legal counsel review before commercial launch.
      </div>
      <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-[#364954] dark:text-[#CBD7DD] leading-relaxed">
        <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
          Referral, Affiliate &amp; Campus Ambassador Programme Terms (Draft v1.0)
        </h1>
        <section className="space-y-1.5">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            1. Attribution &amp; Conflict Policy
          </h2>
          <p>
            Referrals attribute for {growth.config.referralAttributionWindowDays} days from opaque code capture. Under policy <code className="font-mono-code">{growth.config.attributionConflictPolicy}</code>, when an affiliate coupon code is explicitly entered at checkout alongside an existing referral link, commission ownership resolves deterministically without double payout.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            2. Friend Preview Trial &amp; Non-Conversion Guarantee
          </h2>
          <p>
            Eligible first-time invited batchmates receive a {growth.config.friendPreviewDays}-day Plus preview without supplying a payment card. Previews never auto-charge or auto-convert; accounts return gracefully to Free with all local drafts intact.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            3. Wallet Credits, Review Holds &amp; Refund Reversals
          </h2>
          <p>
            Referrer rewards ({formatInrFromPaise(growth.config.referrerRewardInrPaise)} per qualified paid friend) are non-withdrawable CaseQuill subscription wallet credits capped at {growth.config.monthlyReferralRewardCapCount} per month and {formatInrFromPaise(growth.config.maxWalletBalanceInrPaise)} maximum wallet balance. Rewards clear after a {growth.config.refundReviewHoldDays}-day refund hold and reverse automatically upon refund or chargeback.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            4. Affiliate Commission &amp; Manual Payout Review
          </h2>
          <p>
            Affiliate commissions apply solely to net collected INR subscription payments after excluding GST, refunds, payment reversals, and wallet credit redemptions. Payout batches require manual finance approval once verified approved commissions reach at least {formatInrFromPaise(growth.config.minimumPayoutInrPaise)}.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            5. Zero-AI, Clinical Safety &amp; Anti-Fraud Rules
          </h2>
          <p>
            No partner may misrepresent CaseQuill as an AI diagnostic generator or clinical decision engine, include patient names/phone numbers/UHIDs inside promotional screenshots or referral messages, or operate multi-level recruitment downlines.
          </p>
        </section>
        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigateSite('/referral-programme')}
            className="min-h-[38px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs font-semibold cursor-pointer"
          >
            Back to Referral Programme
          </button>
          <button
            type="button"
            onClick={() => onNavigateSite('/pricing')}
            className="min-h-[38px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
          >
            View Plans &amp; Pricing
          </button>
        </div>
      </div>
    </div>
  );
};
