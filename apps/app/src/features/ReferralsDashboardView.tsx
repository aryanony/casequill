import React, { useMemo, useState } from 'react';
import { formatInrFromPaise } from '@casequill/config';
import { SelectDropdown } from '@casequill/ui';
import {
  Award,
  CheckCircle2,
  Clock,
  Gift,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { GrowthShareKit } from '../components/GrowthShareKit.tsx';
import {
  claimFriendReferralLocally,
  computeHonestGrowthMetrics,
  readPendingReferralCapture,
  useGrowthState,
  writeGrowthState,
  type GrowthDisputeItem,
} from '../lib/growth-store.ts';

export interface ReferralsDashboardViewProps {
  onOpenPublicGrowthRoute: (path: '/referral-programme' | '/affiliate' | '/campus-ambassador' | '/growth-terms') => void;
  onOpenUpgradeCheckout: () => void;
  onNotify: (message: string, category?: 'success' | 'account' | 'information' | 'security') => void;
}

export const ReferralsDashboardView: React.FC<ReferralsDashboardViewProps> = ({
  onOpenPublicGrowthRoute,
  onOpenUpgradeCheckout,
  onNotify,
}) => {
  const growth = useGrowthState();
  const pendingCapture = useMemo(() => readPendingReferralCapture(), []);
  const metrics = useMemo(() => computeHonestGrowthMetrics(growth), [growth]);

  const [friendCodeInput, setFriendCodeInput] = useState(pendingCapture?.code ?? '');
  const [claimStatus, setClaimStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [disputeCategory, setDisputeCategory] =
    useState<GrowthDisputeItem['category']>('missing_referral');
  const [disputeSummary, setDisputeSummary] = useState('');
  const [disputeSaved, setDisputeSaved] = useState(false);

  const nowIso = new Date().toISOString();
  const activePreview =
    growth.activeFriendPreview && growth.activeFriendPreview.expiresAt > nowIso
      ? growth.activeFriendPreview
      : null;

  const rewardInr = formatInrFromPaise(growth.config.referrerRewardInrPaise);
  const qualifiedCount = metrics.qualifiedReferrals;
  const monthCap = growth.config.monthlyReferralRewardCapCount;

  const handleClaimInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const res = claimFriendReferralLocally({
      codeInput: friendCodeInput,
      campaignSlug: pendingCapture?.campaignSlug ?? null,
    });
    if (!res.ok) {
      setClaimStatus({ kind: 'error', text: res.message });
      return;
    }
    setClaimStatus({
      kind: 'ok',
      text: `Activated ${growth.config.friendPreviewDays}-day Plus preview using ${res.codeUsed}. No card stored, zero auto-charge.`,
    });
    onNotify(
      `${growth.config.friendPreviewDays}-day Plus preview activated cleanly (zero auto-conversion).`,
      'account',
    );
  };

  const handleSubmitDispute = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = disputeSummary.trim();
    if (trimmed.length < 10) return;
    const item: GrowthDisputeItem = {
      disputeId: `dsp_${Date.now().toString(36)}`,
      userIdHash: 'usr_local',
      category: disputeCategory,
      summary: trimmed,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    writeGrowthState(
      (prev) => ({
        ...prev,
        disputes: [item, ...prev.disputes],
      }),
      'dispute_submitted',
    );
    setDisputeSummary('');
    setDisputeSaved(true);
    onNotify('Growth support inquiry recorded cleanly without patient data.', 'information');
  };

  return (
    <div
      data-testid="inapp-referrals-dashboard"
      className="max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 overflow-x-clip"
    >
      {/* Header */}
      <header className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 min-w-0">
        <div className="space-y-2 max-w-2xl min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Student Referral &amp; Wallet Hub</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Your Network. Your Rewards.
          </h1>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Give batchmates a <strong>{growth.config.friendPreviewDays}-day Plus preview</strong> (no card required, zero auto-conversion) and receive <strong>{rewardInr} CaseQuill wallet credit</strong> after their verified first paid subscription clears the {growth.config.refundReviewHoldDays}-day refund hold.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto lg:shrink-0 min-w-0">
          <button
            type="button"
            onClick={onOpenUpgradeCheckout}
            data-testid="referrals-apply-wallet-upgrade-btn"
            className="cq-press min-h-[42px] px-4 py-2 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center justify-center gap-1.5 text-center leading-tight w-full sm:w-auto cursor-pointer"
          >
            <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Upgrade / Redeem Wallet ({formatInrFromPaise(metrics.wallet.availableBalanceInrPaise)})</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPublicGrowthRoute('/growth-terms')}
            className="cq-press min-h-[42px] px-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center w-full sm:w-auto cursor-pointer"
          >
            Programme Terms
          </button>
        </div>
      </header>

      {/* Active Friend Preview OR Manual Invite Claim */}
      {activePreview ? (
        <section
          data-testid="active-friend-preview-banner"
          className="rounded-2xl bg-[#E6F3F1] dark:bg-[#084E4A]/55 border border-[#0F6B66]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-headline text-base font-bold text-[#084E4A] dark:text-[#D2F2EE]">
              <Sparkles className="w-4 h-4 text-[#0F6B66] dark:text-[#5EEAD4]" aria-hidden="true" />
              <span>
                {growth.config.friendPreviewDays}-Day {activePreview.planTier.toUpperCase()} Referral Preview Active
              </span>
            </div>
            <p className="text-xs text-[#172B36] dark:text-[#E2ECEF]">
              Activated via <span className="font-mono-code font-bold">{activePreview.codeUsed}</span> · Expires{' '}
              <span className="font-mono-code font-semibold">{activePreview.expiresAt.slice(0, 10)}</span> · No payment card stored and zero auto-conversion.
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-white/80 dark:bg-[#0B171D] text-xs font-bold text-[#084E4A] dark:text-[#72C8C0] shrink-0">
            Zero Auto-Charge
          </span>
        </section>
      ) : (
        <section className="rounded-2xl bg-[#F7F9F8] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 grid lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6 space-y-1">
            <h2 className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Invited by a Batchmate or Senior?
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Enter their opaque <span className="font-mono-code">CQ-XXXXXX</span> code to activate your {growth.config.friendPreviewDays}-day Plus preview cleanly (self-referrals are automatically blocked).
            </p>
          </div>
          <form onSubmit={handleClaimInvite} className="lg:col-span-6 space-y-1.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={friendCodeInput}
                onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter friend's CQ-XXXXXX code"
                aria-label="Friend referral code"
                data-testid="inapp-claim-code-input"
                className="flex-1 min-w-0 w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] font-mono-code text-xs uppercase"
              />
              <button
                type="submit"
                data-testid="inapp-claim-code-submit"
                className="min-h-[40px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs font-semibold shrink-0 w-full sm:w-auto cursor-pointer"
              >
                Activate {growth.config.friendPreviewDays}-Day Preview
              </button>
            </div>
            {claimStatus && (
              <p
                role="status"
                data-testid="inapp-claim-feedback"
                className={`text-xs font-semibold ${
                  claimStatus.kind === 'ok'
                    ? 'text-[#0F6B66] dark:text-[#72C8C0]'
                    : 'text-[#8C261F] dark:text-[#FECACA]'
                }`}
              >
                {claimStatus.text}
              </p>
            )}
          </form>
        </section>
      )}

      {/* Wallet & Funnel Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums min-w-0">
        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-1 min-w-0">
          <div className="flex items-center justify-between text-xs text-[#526571] dark:text-[#A3B4BE]">
            <span>Available Wallet Credit</span>
            <Wallet className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          </div>
          <div
            data-testid="wallet-available-balance"
            className="font-mono-code text-2xl font-bold text-[#0F6B66] dark:text-[#72C8C0]"
          >
            {formatInrFromPaise(metrics.wallet.availableBalanceInrPaise)}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Subscription credit only · Non-withdrawable
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#526571] dark:text-[#A3B4BE]">
            <span>Pending Hold ({growth.config.refundReviewHoldDays}d Review)</span>
            <Clock className="w-4 h-4 text-[#9A6208]" aria-hidden="true" />
          </div>
          <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {formatInrFromPaise(metrics.wallet.pendingBalanceInrPaise)}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Clears automatically if no refund/flag
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#526571] dark:text-[#A3B4BE]">
            <span>Qualified Paid Referrals</span>
            <CheckCircle2 className="w-4 h-4 text-[#0F6B66]" aria-hidden="true" />
          </div>
          <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {qualifiedCount}{' '}
            <span className="text-xs font-normal text-[#526571] dark:text-[#A3B4BE]">
              / {monthCap} mo cap
            </span>
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            {metrics.pendingReferrals} in progress · {metrics.flaggedOrReversed} flagged/reversed
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#526571] dark:text-[#A3B4BE]">
            <span>Lifetime Credits Redeemed</span>
            <IndianRupee className="w-4 h-4 text-[#0F6B66]" aria-hidden="true" />
          </div>
          <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {formatInrFromPaise(metrics.wallet.lifetimeRedeemedInrPaise)}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Clicks recorded: {growth.clicksCount}
          </div>
        </div>
      </section>

      {/* Main Share Kit + QR + Story Poster Exporter */}
      <GrowthShareKit
        referralCode={growth.myReferralCode}
        landingPath="/referral-programme"
        onShareRecorded={() => onNotify('Referral link shared cleanly (zero patient data).', 'success')}
      />

      {/* Milestones Progress */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Milestone Bonuses ({qualifiedCount} Qualified)
          </h2>
          <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Updated dynamically by Growth &amp; Monetisation Settings
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {growth.config.milestones.map((m) => {
            const reached = qualifiedCount >= m.threshold;
            return (
              <div
                key={m.threshold}
                className={`rounded-xl border p-3.5 space-y-1 ${
                  reached
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66]/40'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-base font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {m.threshold}
                  </span>
                  {reached && <CheckCircle2 className="w-4 h-4 text-[#0F6B66]" aria-hidden="true" />}
                </div>
                <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">{m.title}</div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  {m.bonusWalletInrPaise > 0
                    ? `+${formatInrFromPaise(m.bonusWalletInrPaise)} credit`
                    : `+${m.bonusPreviewDays}d preview`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Referral Ledger + Partner Hub Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
        <section className="lg:col-span-7 min-w-0 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Wallet Ledger &amp; Referral History (Zero PII / Zero PHI)
          </h2>
          {growth.rewardLedger.length === 0 ? (
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE] py-4">
              No wallet entries recorded yet. When an invited friend upgrades cleanly and passes the {growth.config.refundReviewHoldDays}-day refund check, your reward ledger entry appears here with full audit timestamps.
            </p>
          ) : (
            <div className="overflow-x-auto cq-scroller-x -mx-1 px-1">
              <table className="w-full min-w-[440px] text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                  {growth.rewardLedger.slice(0, 10).map((entry) => (
                    <tr key={entry.entryId}>
                      <td className="py-2 pr-3 font-mono-code">{entry.createdAt.slice(0, 10)}</td>
                      <td className="py-2 pr-3">{entry.note}</td>
                      <td className="py-2 pr-3 font-mono-code font-bold">
                        {entry.amountInrPaise < 0 ? '-' : '+'}
                        {formatInrFromPaise(Math.abs(entry.amountInrPaise))}
                      </td>
                      <td className="py-2 uppercase font-bold text-[11px]">{entry.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 min-w-0 space-y-4">
          {/* Partner Paths */}
          <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3 min-w-0">
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Creator &amp; Medical College Programmes
            </h2>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onOpenPublicGrowthRoute('/affiliate')}
                className="w-full p-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] hover:border-[#0F6B66] text-left flex items-center justify-between gap-3 cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Megaphone className="w-4 h-4 text-[#0F6B66] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold break-words">Affiliate Partner Programme</div>
                    <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] break-words">
                      15%–25% commission + personal tracking coupon
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#0F6B66] shrink-0">Open</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPublicGrowthRoute('/campus-ambassador')}
                className="w-full p-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] hover:border-[#0F6B66] text-left flex items-center justify-between gap-3 cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GraduationCap className="w-4 h-4 text-[#0F6B66] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold break-words">Campus Ambassador Programme</div>
                    <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] break-words">
                      Lead ward demos &amp; earn a verified certificate
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#0F6B66] shrink-0">Open</span>
              </button>
            </div>
          </div>

          {/* Dispute & Support Form */}
          <form
            onSubmit={handleSubmitDispute}
            className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3 min-w-0"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
              <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Report Missing Attribution / Reward Question
              </h2>
            </div>
            <SelectDropdown<GrowthDisputeItem['category']>
              value={disputeCategory}
              onChange={(val) => setDisputeCategory(val)}
              ariaLabel="Growth dispute category"
              size="md"
              minWidthClass="min-w-0"
              className="w-full"
              testId="growth-dispute-category-select"
              options={[
                {
                  value: 'missing_referral',
                  label: 'Friend signed up without code capture',
                  description: 'Link or QR code did not attach during signup',
                },
                {
                  value: 'pending_wallet_credit',
                  label: 'Reward still pending beyond 14 days',
                  description: 'Qualified upgrade cleared refund hold window',
                },
                {
                  value: 'commission_query',
                  label: 'Affiliate commission reconciliation',
                  description: 'Verify coupon attribution or payout ledger',
                },
                {
                  value: 'ambassador_certificate',
                  label: 'Campus Ambassador certificate query',
                  description: 'Check workshop verification or issuance status',
                },
              ]}
            />
            <textarea
              rows={2}
              required
              value={disputeSummary}
              onChange={(e) => {
                setDisputeSummary(e.target.value);
                setDisputeSaved(false);
              }}
              placeholder="Summarize cleanly (zero patient details or personal phone numbers)..."
              className="w-full p-2.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm focus:outline-none focus:border-[#0EA5A0] dark:focus:border-[#2DD4BF] focus:ring-2 focus:ring-[#0EA5A0]/20"
            />
            <button
              type="submit"
              className="cq-press min-h-[40px] px-4 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A] w-full sm:w-auto cursor-pointer transition-colors"
            >
              Submit Non-PHI Growth Inquiry
            </button>
            {disputeSaved && (
              <p className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                Inquiry logged cleanly for Growth Ops review.
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
