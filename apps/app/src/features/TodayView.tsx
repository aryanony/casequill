import React from 'react';
import { evaluateCompleteness } from '@casequill/domain';
import type { BillingInterval, CaseType, LocalCaseRecord } from '@casequill/schemas';
import type { PlanTierId } from '@casequill/config';
import { HomePricingPreviewSection } from '../../../site/src/components/PricingPageSection.tsx';
import {
  getTemplateById,
  PRIMARY_SYNTHETIC_CASE,
  SYNTHETIC_SHORT_CASE,
} from '@casequill/templates';
import {
  Button,
  CaseQuillIllustration,
  HelpTooltip,
  SaveStateIndicator,
  WorkflowStrip,
} from '@casequill/ui';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  CopyPlus,
  FilePlus2,
  FileText,
  LogIn,
  ShieldCheck,
  Stethoscope,
  Timer,
  WifiOff,
} from 'lucide-react';

export interface TodayViewProps {
  localCases: LocalCaseRecord[];
  isOnline: boolean;
  pendingSyncCount?: number;
  authEmailMasked?: string | null;
  planQuotaSummary?: {
    planLabel: string;
    maxActiveCases: number;
    onOpenPricing?: () => void;
    onOpenUpgrade?: (planTier?: PlanTierId, interval?: BillingInterval) => void;
  };
  onOpenSignIn?: () => void;
  onCreateCase: (type: CaseType) => void;
  onOpenDepartmentPicker?: () => void;
  onOpenCase: (caseId: string) => void;
  onOpenSyntheticSample: (sampleId?: string) => void;
  onCloneSyntheticSample: (sampleId?: string) => void;
  onNavigateTab?: (tab: 'cases' | 'learn' | 'plans' | 'account') => void;
  onOpenTour?: () => void;
}

const BEGINNER_WORKFLOW = [
  {
    step: 1,
    title: 'Start or open a case',
    subtitle: 'Pick a Long Case, Short Case, Quick Note, or Practice Sample.',
  },
  {
    step: 2,
    title: 'Record honestly',
    subtitle: 'Mark each finding Present, Absent, Measured, or Not Checked.',
  },
  {
    step: 3,
    title: 'Check what is left',
    subtitle: 'See unasked questions or skipped exams clearly with zero grading.',
  },
  {
    step: 4,
    title: 'Review & present',
    subtitle: 'Read your clean Case Sheet, ISBAR summary, or viva cue card.',
  },
] as const;

export const TodayView: React.FC<TodayViewProps> = ({
  localCases,
  isOnline,
  pendingSyncCount = 0,
  authEmailMasked,
  planQuotaSummary,
  onOpenSignIn,
  onCreateCase,
  onOpenDepartmentPicker,
  onOpenCase,
  onOpenSyntheticSample,
  onCloneSyntheticSample,
  onNavigateTab,
  onOpenTour,
}) => {
  const sampleTemplate = getTemplateById(PRIMARY_SYNTHETIC_CASE.templateId);
  const sampleCompleteness = evaluateCompleteness(sampleTemplate, PRIMARY_SYNTHETIC_CASE.facts);
  const activeLocalCases = localCases.filter((c) => c.status !== 'archived');
  const latestLocalCase = activeLocalCases[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 flex flex-col gap-8">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.618fr)_minmax(310px,1fr)] gap-7 items-start">
      <div className="flex flex-col gap-6 min-w-0">
        {/* Header & Calm Beginner-Friendly Greeting */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs font-semibold tracking-wide uppercase text-[#0F6B66] dark:text-[#72C8C0]">
              General Medicine · Saved on this phone
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              {!isOnline && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A4B06] dark:text-[#FDE68A]">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Working offline — notes save on this phone
                </span>
              )}
              {onOpenTour && (
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={onOpenTour}
                  data-testid="today-open-tour-btn"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quick 1-Min Tour</span>
                </Button>
              )}
            </div>
          </div>

          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-[#172B36] dark:text-[#E2ECEF]">
            Calm, structured case notes — ready for ward rounds
          </h1>
          <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] max-w-2xl leading-relaxed">
            Record history and exam findings step by step, see what still needs checking, and turn
            your own entries into a neat Case Sheet, handover summary, and viva card — with zero AI
            guesswork.
          </p>
        </div>

        {/* Primary Creation Actions: Immediately Visible Above the Fold on Mobile & Desktop */}
        <section aria-label="Start a new clinical note" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-stretch">
          <button
            type="button"
            onClick={() => onCreateCase('long')}
            data-testid="new-long-case-btn"
            className="cq-press cq-card-interactive min-h-[84px] h-full p-4 rounded-2xl bg-gradient-to-br from-[#0F6B66] via-[#0E8D87] to-[#0284C7] dark:from-[#5EEAD4] dark:via-[#2DD4BF] dark:to-[#38BDF8] text-white dark:text-[#032220] border border-[#0EA5A0]/45 dark:border-[#5EEAD4]/60 text-left flex items-center justify-between gap-3 shadow-[0_10px_26px_-10px_rgba(14,165,160,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] dark:shadow-[0_10px_28px_-10px_rgba(45,212,191,0.55),inset_0_1px_0_rgba(255,255,255,0.55)]"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/18 dark:bg-[#032220]/14 backdrop-blur-xs border border-white/25 dark:border-[#032220]/20 flex items-center justify-center shrink-0">
                <FilePlus2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-headline text-sm font-bold">Start Long Case</div>
                <div className="text-xs opacity-90">Full history &amp; exam</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onCreateCase('short')}
            data-testid="new-short-case-btn"
            className="cq-press cq-card-interactive min-h-[84px] h-full p-4 rounded-2xl bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF] border border-[#DFE7E7] dark:border-[#263B46] text-left flex items-center justify-between gap-3 hover:border-[#0F6B66] dark:hover:border-[#72C8C0] shadow-xs"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A] text-[#0F6B66] dark:text-[#72C8C0] flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-headline text-sm font-bold">Short Case</div>
                <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Focused bedside exam
                </div>
              </div>
            </div>
            <ArrowRight
              className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onCreateCase('quick')}
            data-testid="new-quick-note-btn"
            className="cq-press cq-card-interactive min-h-[84px] h-full p-4 rounded-2xl bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF] border border-[#DFE7E7] dark:border-[#263B46] text-left flex items-center justify-between gap-3 hover:border-[#0F6B66] dark:hover:border-[#72C8C0] shadow-xs"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] flex items-center justify-center shrink-0">
                <Timer className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-headline text-sm font-bold">90-Sec Quick Note</div>
                <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Fast note · expand later
                </div>
              </div>
            </div>
            <ArrowRight
              className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] shrink-0"
              aria-hidden="true"
            />
          </button>
        </section>

        {onOpenDepartmentPicker && (
          <div className="flex items-center justify-between gap-3 flex-wrap rounded-xl bg-[#E6F3F1]/70 dark:bg-[#084E4A]/30 border border-[#0F6B66]/20 px-4 py-2.5">
            <span className="text-xs text-[#084E4A] dark:text-[#D2F2EE]">
              Need Surgery, OBGYN, Paediatrics, Orthopaedics, Psychiatry, ENT, Ophthalmology, or Dermatology?
            </span>
            <button
              type="button"
              onClick={onOpenDepartmentPicker}
              data-testid="today-open-departments-btn"
              className="min-h-[38px] px-3.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#084E4A] shrink-0"
            >
              <span>Browse All 9 Departments</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Visual 4-Step Workflow Strip so First-Time Users Understand Instantly */}
        <WorkflowStrip steps={BEGINNER_WORKFLOW} label="Four simple steps in CaseQuill" />

        {/* Continue Where You Left Off */}
        {latestLocalCase && (
          <section aria-label="Continue where you left off" className="flex flex-col gap-3">
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Continue where you left off
            </h2>
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {latestLocalCase.caseRef}
                  </span>
                  <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                    ·{' '}
                    {latestLocalCase.caseType === 'quick'
                      ? '90-Second Quick Note'
                      : latestLocalCase.caseType === 'short'
                        ? 'Medicine Short Case'
                        : 'Medicine Long Case'}
                  </span>
                  <SaveStateIndicator state={latestLocalCase.saveState} />
                </div>
                <p className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  {latestLocalCase.title.trim() || 'Untitled draft on this phone'}
                </p>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                  Version {latestLocalCase.localRevision} · Updated{' '}
                  {new Date(latestLocalCase.updatedAt).toLocaleString()}
                </p>
              </div>
              <Button variant="subtle" onClick={() => onOpenCase(latestLocalCase.id)} className="shrink-0">
                <span>Open Draft</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </section>
        )}

        {/* Featured Polished Synthetic General Medicine Long Case */}
        <section aria-label="Sample synthetic cases" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Try a ready-made Practice Case first
              </h2>
              <HelpTooltip
                title="What is a Practice Sample?"
                explanation="It is a fake teaching case already filled in so you can explore the Case Sheet, Readiness check, and Viva cards safely without writing anything first."
              />
            </div>
            <span className="text-xs font-semibold text-[#7A4B06] dark:text-[#FDE68A]">
              {sampleTemplate.reviewNotice}
            </span>
          </div>

          <article
            data-testid="synthetic-sample-card"
            className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  data-testid="synthetic-banner-label"
                  className="inline-block px-2.5 py-0.5 rounded-lg bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] text-xs font-semibold tracking-wide"
                >
                  SYNTHETIC — NOT A REAL PATIENT
                </span>
                <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {PRIMARY_SYNTHETIC_CASE.caseRef}
                </span>
              </div>
              <h3 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {PRIMARY_SYNTHETIC_CASE.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
                {sampleTemplate.departmentName} · {sampleTemplate.name} ·{' '}
                <span className="tabular-nums font-medium">
                  {sampleCompleteness.resolvedFields} of {sampleCompleteness.totalFields} items
                  filled
                </span>{' '}
                ({sampleCompleteness.unresolvedItems.length} left open on purpose to show honest
                gap checking)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs items-stretch">
              <div className="rounded-xl bg-white/85 dark:bg-[#112028] border border-[#DFE7E7]/80 dark:border-[#263B46] p-3.5 flex flex-col justify-between h-full">
                <div className="text-[#526571] dark:text-[#A3B4BE] font-medium">Main Complaints</div>
                <div className="text-[#172B36] dark:text-[#E2ECEF] font-semibold mt-1 leading-snug">
                  Breathlessness on walking (14d), swelling of both feet (7d)
                </div>
              </div>
              <div className="rounded-xl bg-white/85 dark:bg-[#112028] border border-[#DFE7E7]/80 dark:border-[#263B46] p-3.5 flex flex-col justify-between h-full">
                <div className="text-[#526571] dark:text-[#A3B4BE] font-medium">Vitals Recorded</div>
                <div className="font-mono-code text-[#172B36] dark:text-[#E2ECEF] font-semibold mt-1 leading-snug">
                  PR 96/min · BP 118/76 · SpO2 95%
                </div>
              </div>
              <div className="rounded-xl bg-white/85 dark:bg-[#112028] border border-[#DFE7E7]/80 dark:border-[#263B46] p-3.5 flex flex-col justify-between h-full">
                <div className="text-[#526571] dark:text-[#A3B4BE] font-medium">Open Gaps Shown</div>
                <div className="text-[#172B36] dark:text-[#E2ECEF] font-semibold mt-1 leading-snug">
                  Cyanosis: Not examined · Meds: Not available
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <Button
                variant="primary"
                onClick={() => onOpenSyntheticSample(PRIMARY_SYNTHETIC_CASE.id)}
                data-testid="explore-sample-btn"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Explore Sample Case</span>
              </Button>

              <Button
                variant="secondary"
                onClick={() => onCloneSyntheticSample(PRIMARY_SYNTHETIC_CASE.id)}
                data-testid="edit-sample-copy-btn"
              >
                <CopyPlus className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>Make My Own Editable Copy</span>
              </Button>
            </div>
          </article>

          {/* Secondary Compact Synthetic Medicine Short Case */}
          <article
            data-testid="synthetic-short-sample-card"
            className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] text-[11px] font-semibold">
                  SYNTHETIC — NOT A REAL PATIENT
                </span>
                <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {SYNTHETIC_SHORT_CASE.caseRef}
                </span>
                <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  · Medicine Short Case
                </span>
              </div>
              <h3 className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {SYNTHETIC_SHORT_CASE.title}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpenSyntheticSample(SYNTHETIC_SHORT_CASE.id)}
                data-testid="explore-short-sample-btn"
              >
                Explore Short Case
              </Button>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => onCloneSyntheticSample(SYNTHETIC_SHORT_CASE.id)}
              >
                Edit Copy
              </Button>
            </div>
          </article>
        </section>

        {/* Plain-Language Privacy & Storage Notice with Original Illustration */}
        <section
          aria-label="Privacy and storage guidance"
          data-testid="privacy-storage-notice"
          className="rounded-2xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 p-4 sm:p-5 flex items-start gap-4"
        >
          <CaseQuillIllustration
            name="privacy-shield"
            className="hidden sm:block w-16 h-14 shrink-0"
          />
          <div className="flex-1 min-w-0 text-xs sm:text-sm text-[#1E4768] dark:text-[#D6EBFA] space-y-1">
            <p className="font-headline font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0 sm:hidden" aria-hidden="true" />
              <span>Keep patient details out — notes stay saved on this phone</span>
            </p>
            <p className="leading-relaxed opacity-95">
              Never type real patient names, phone numbers, addresses, hospital UHID/IP numbers,
              ABHA IDs, or patient photos. Your drafts save right away on this device (browser
              storage is <span className="font-semibold">not a hospital record or permanent archive</span>
              ), and cloud sync is off until staging launches. All AI tools remain turned off.
            </p>
          </div>
        </section>

        {/* Recent Local Drafts List */}
        {activeLocalCases.length > 1 && (
          <section aria-label="Recent drafts on this phone" className="flex flex-col gap-2.5">
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              More drafts saved on this phone ({activeLocalCases.length})
            </h2>
            <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
              {activeLocalCases.slice(1, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenCase(item.id)}
                  className="w-full min-h-[56px] px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                        {item.caseRef}
                      </span>
                      <span className="text-sm font-medium text-[#172B36] dark:text-[#E2ECEF] truncate">
                        {item.title.trim() || 'Untitled draft'}
                      </span>
                    </div>
                    <div className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                      {item.caseType === 'quick'
                        ? 'Quick Note'
                        : item.caseType === 'short'
                          ? 'Medicine Short Case'
                          : 'Medicine Long Case'}{' '}
                      · {item.status.replace('_', ' ')}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <SaveStateIndicator state={item.saveState} />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Desktop Contextual Workspace Rail */}
      <aside
        aria-label="Workspace overview and shortcuts"
        className="flex flex-col gap-4 xl:sticky xl:top-20"
      >
        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Saved on This Phone
            </h2>
            <HelpTooltip
              title="Where are my notes saved?"
              align="right"
              explanation="Right now, every draft is stored privately inside this browser on your phone or computer. Export a backup copy anytime in Settings."
            />
          </div>
          <dl className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
              <dt className="text-[#526571] dark:text-[#A3B4BE]">Your Drafts</dt>
              <dd className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5 tabular-nums">
                {activeLocalCases.length}
              </dd>
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
              <dt className="text-[#526571] dark:text-[#A3B4BE]">Waiting to Sync</dt>
              <dd className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5 tabular-nums">
                {pendingSyncCount}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {isOnline
              ? 'Works even if hospital Wi-Fi drops. Download a backup file anytime in Settings.'
              : 'You are offline right now — your edits are safely stored on this device.'}
          </p>
          {planQuotaSummary && (
            <div
              data-testid="today-plan-indicator"
              className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex items-center justify-between gap-2 text-xs tabular-nums"
            >
              <span className="text-[#526571] dark:text-[#A3B4BE]">
                Plan: <strong className="text-[#172B36] dark:text-[#E2ECEF]">{planQuotaSummary.planLabel}</strong>{' '}
                ({activeLocalCases.length}/{planQuotaSummary.maxActiveCases} cases)
              </span>
              {planQuotaSummary.onOpenPricing && (
                <button
                  type="button"
                  onClick={planQuotaSummary.onOpenPricing}
                  data-testid="today-view-plans-link"
                  className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline shrink-0 cursor-pointer"
                >
                  View Plans
                </button>
              )}
            </div>
          )}
          {onOpenSignIn && (
            authEmailMasked ? (
              <button
                type="button"
                onClick={onOpenSignIn}
                data-testid="today-signed-in-btn"
                className="cq-press min-h-[40px] w-full px-3 rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/35 dark:border-[#72C8C0]/35 text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{authEmailMasked}</span>
                </span>
                <span className="text-[11px] opacity-80 shrink-0">Account</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSignIn}
                data-testid="today-signin-cta"
                className="cq-press min-h-[42px] w-full px-3 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign In for Cloud Sync</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )
          )}
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('account')}
              className="cq-press min-h-[42px] w-full px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:border-[#0F6B66] transition-colors text-left flex items-center justify-between cursor-pointer"
            >
              <span>Settings, Plans &amp; Backup</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-2.5">
          <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Ready Case Templates
          </h2>
          <p className="text-xs text-[#7A4B06] dark:text-[#FDE68A] font-medium">
            Draft templates — clinical review pending
          </p>
          <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] text-xs">
            <button
              type="button"
              onClick={() => onCreateCase('long')}
              className="w-full min-h-[44px] py-2 text-left flex items-center justify-between hover:text-[#0F6B66] dark:hover:text-[#72C8C0]"
            >
              <span className="font-medium">General Medicine Long Case</span>
              <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Draft v1
              </span>
            </button>
            <button
              type="button"
              onClick={() => onCreateCase('short')}
              className="w-full min-h-[44px] py-2 text-left flex items-center justify-between hover:text-[#0F6B66] dark:hover:text-[#72C8C0]"
            >
              <span className="font-medium">General Medicine Short Case</span>
              <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Draft v1
              </span>
            </button>
            <button
              type="button"
              onClick={() => onCreateCase('quick')}
              className="w-full min-h-[44px] py-2 text-left flex items-center justify-between hover:text-[#0F6B66] dark:hover:text-[#72C8C0]"
            >
              <span className="font-medium">90-Second Bedside Quick Note</span>
              <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Draft v1
              </span>
            </button>
          </div>
        </section>

        {onNavigateTab && (
          <section className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-2">
            <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              New to CaseQuill?
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              See how the 9 finding labels, handover summaries, and viva timing cards work.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('learn')}
              className="cq-press min-h-[42px] w-full px-3 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] text-left flex items-center justify-between"
            >
              <span>Open Simple Clinical Guide</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </section>
        )}
      </aside>
      </div>

      {/* Directly Visible Pricing Plans Preview (All active plans shown immediately on Home) */}
      <HomePricingPreviewSection
        onNavigatePricing={() => {
          if (planQuotaSummary?.onOpenPricing) {
            planQuotaSummary.onOpenPricing();
          } else {
            onNavigateTab?.('plans');
          }
        }}
        onSelectPlan={(planId, interval) => {
          if (planId === 'free') {
            onCreateCase('long');
          } else if (planQuotaSummary?.onOpenUpgrade) {
            planQuotaSummary.onOpenUpgrade(planId, interval);
          } else {
            onNavigateTab?.('plans');
          }
        }}
      />
    </div>
  );
};
