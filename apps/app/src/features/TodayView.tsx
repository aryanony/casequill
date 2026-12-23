import React, { useState } from 'react';
import { evaluateCompleteness } from '@casequill/domain';
import type { BillingInterval, CaseType, LocalCaseRecord } from '@casequill/schemas';
import type {
  ActiveClinicalPosting,
  ClinicalDepartmentPathway,
  PlanTierId,
  PostingProgressSnapshot,
} from '@casequill/config';
import { HomePricingPreviewSection } from '../../../site/src/components/PricingPageSection.tsx';
import {
  getTemplateById,
  PRIMARY_SYNTHETIC_CASE,
  SYNTHETIC_SHORT_CASE,
} from '@casequill/templates';
import {
  Button,
  SaveStateIndicator,
  WorkflowStrip,
} from '@casequill/ui';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  CopyPlus,
  FilePlus2,
  FileText,
  LogIn,
  ShieldCheck,
  Sparkles,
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
  activePosting?: ActiveClinicalPosting | null;
  activePostingDept?: ClinicalDepartmentPathway | null;
  activePostingProgress?: PostingProgressSnapshot | null;
  onOpenSwitchPosting?: () => void;
  onOpenSignIn?: () => void;
  onCreateCase: (type: CaseType) => void;
  onOpenDepartmentPicker?: () => void;
  onOpenCase: (caseId: string) => void;
  onOpenSyntheticSample: (sampleId?: string) => void;
  onCloneSyntheticSample: (sampleId?: string) => void;
  onNavigateTab?: (tab: 'cases' | 'learn' | 'plans' | 'account') => void;
  onOpenMentor?: () => void;
  onOpenTour?: () => void;
}

const BEGINNER_WORKFLOW = [
  { step: 1, title: 'Pick a case', subtitle: 'Choose a department format or sample.' },
  { step: 2, title: 'Record findings', subtitle: 'Use sliders, checkboxes, radios & states.' },
  { step: 3, title: 'Check gaps', subtitle: 'See blank items honestly — zero grading.' },
  { step: 4, title: 'Present & export', subtitle: 'Case sheet, ISBAR & viva cue card.' },
] as const;

const QUICK_DEPARTMENTS = [
  'Medicine',
  'Surgery',
  'OBGYN',
  'Paediatrics',
  'Orthopaedics',
  'Psychiatry',
  'ENT',
  'Ophthalmology',
  'Dermatology',
] as const;

export const TodayView: React.FC<TodayViewProps> = ({
  localCases,
  isOnline,
  pendingSyncCount = 0,
  authEmailMasked,
  activePosting,
  activePostingDept,
  activePostingProgress,
  onOpenSwitchPosting,
  planQuotaSummary,
  onOpenSignIn,
  onCreateCase,
  onOpenDepartmentPicker,
  onOpenCase,
  onOpenSyntheticSample,
  onCloneSyntheticSample,
  onNavigateTab,
  onOpenMentor,
  onOpenTour,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);

  const sampleTemplate = getTemplateById(PRIMARY_SYNTHETIC_CASE.templateId);
  const sampleCompleteness = evaluateCompleteness(sampleTemplate, PRIMARY_SYNTHETIC_CASE.facts);
  const activeLocalCases = localCases.filter((c) => c.status !== 'archived');
  const latestLocalCase = activeLocalCases[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col gap-6">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.618fr)_minmax(290px,1fr)] gap-5 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Minimal Direct Header */}
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#526571] dark:text-[#A3B4BE]">
                <span className="font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                  Saved on this device
                </span>
                <span aria-hidden="true">·</span>
                <span>Zero AI guesswork</span>
                {!isOnline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#7A4B06] dark:text-[#FDE68A]">
                      <WifiOff className="w-3 h-3" aria-hidden="true" />
                      Offline
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-headline text-xl sm:text-2xl font-bold tracking-tight text-[#172B36] dark:text-[#E2ECEF]">
                Start a clinical case in one tap
              </h1>
            </div>
            {onOpenTour && (
              <Button
                variant="subtle"
                size="sm"
                onClick={onOpenTour}
                data-testid="today-open-tour-btn"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tour</span>
              </Button>
            )}
          </div>

          {/* Active 1–1.5 Month Clinical Posting Rotation Banner */}
          {onOpenSwitchPosting && (
            <section
              aria-label="Current active MBBS clinical posting"
              data-testid="today-active-posting-card"
              className="rounded-2xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-3.5 sm:p-4 flex flex-col gap-2.5"
            >
              {activePosting && activePostingDept && activePostingProgress ? (
                <>
                  <div className="flex items-start justify-between gap-2.5 flex-wrap">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white text-xs font-extrabold shadow-xs"
                        style={{ backgroundColor: activePostingDept.accentHex }}
                        aria-hidden="true"
                      >
                        {activePostingDept.shortName.slice(0, 3).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                          Active Posting · Default Everywhere
                        </div>
                        <div className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                          {activePostingDept.name} — {activePosting.postingUnit}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenSwitchPosting}
                      data-testid="today-switch-posting-btn"
                      className="h-8 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66] hover:text-[#0F6B66] cursor-pointer shrink-0"
                    >
                      Switch Posting
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                      <span>{activePostingProgress.statusLabel}</span>
                      <span>
                        {activePostingProgress.isOngoing
                          ? `Since ${activePosting.startDateIso}`
                          : `Ends ${activePostingProgress.endDateIso}`}
                      </span>
                    </div>
                    {!activePostingProgress.isOngoing && activePostingProgress.progressPct !== undefined && (
                      <div className="h-1.5 rounded-full bg-[#E6EFEF] dark:bg-[#1B2E38] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${activePostingProgress.progressPct}%`,
                            backgroundColor: activePostingDept.accentHex,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Working in a department right now?
                    </div>
                    <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                      Set your department once — stay fixed or choose any custom dates. CaseQuill tracks your posting history when you switch.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSwitchPosting}
                    data-testid="today-set-posting-btn"
                    className="cq-press h-8 px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] border border-[#0F6B66]/35 text-xs font-bold text-[#084E4A] dark:text-[#D2F2EE] shrink-0 cursor-pointer"
                  >
                    Set Department
                  </button>
                </div>
              )}
            </section>
          )}

          {/* AI Clinical History & Diagnostic Mentor Launcher */}
          {onOpenMentor && (
            <button
              type="button"
              onClick={onOpenMentor}
              data-testid="today-open-ai-mentor-btn"
              className="cq-press cq-card-interactive w-full rounded-2xl bg-gradient-to-r from-[#0F6B66] via-[#0D6072] to-[#1D4E89] text-white px-4 py-3.5 text-left flex items-center justify-between gap-3 border border-[#0EA5A0]/40 shadow-sm cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4.5 h-4.5 text-[#C6F6EE]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="font-headline text-sm sm:text-[15px] font-bold leading-tight flex items-center gap-2 flex-wrap">
                    <span>
                      {activePostingDept
                        ? `AI ${activePostingDept.shortName} History & Diagnosis`
                        : 'AI Clinical History & Diagnostic Mentor'}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/18 text-[#E0FBF6]">
                      {activePostingDept ? activePostingDept.shortName : '14 Depts'}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#D6F4EF] truncate">
                    {activePostingDept
                      ? `Smart conditional ${activePostingDept.shortName} history → AI diagnosis → PDF / DOC export`
                      : 'Smart conditional history → AI diagnosis → PDF / DOC export'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 text-[#C6F6EE]" aria-hidden="true" />
            </button>
          )}

          {/* Single Direct Case Starter — Zero case-type friction up front */}
          <section
            aria-label="Start a new clinical note"
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <button
              type="button"
              onClick={() => onCreateCase('long')}
              data-testid="new-case-direct-btn"
              className="cq-press cq-card-interactive flex-1 min-h-[60px] px-4 py-3 rounded-xl bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF] border border-[#DFE7E7] dark:border-[#263B46] text-left flex items-center justify-between gap-3 hover:border-[#0F6B66] dark:hover:border-[#72C8C0] cursor-pointer"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <FilePlus2 className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <div className="font-headline text-sm font-bold leading-tight">
                    {activePostingDept
                      ? `New ${activePostingDept.shortName} Case Sheet`
                      : 'New Structured Case Sheet'}
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                    Jump straight to inputs — choose PDF, DOC or other export format at the end
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
            </button>
          </section>

          {/* Compact Department Quick Switcher */}
          {onOpenDepartmentPicker && (
            <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap cq-scroller-x pb-0.5">
              <button
                type="button"
                onClick={onOpenDepartmentPicker}
                data-testid="today-open-departments-btn"
                className="cq-press h-8 px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/50 border border-[#0F6B66]/25 text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE] whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All 9 Depts</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
              {QUICK_DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={onOpenDepartmentPicker}
                  className="h-8 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] hover:border-[#0F6B66]/50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {dept}
                </button>
              ))}
            </div>
          )}

          {/* Continue Where You Left Off (Compact 1-Row) */}
          {latestLocalCase && (
            <section
              aria-label="Continue where you left off"
              className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {latestLocalCase.caseRef}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {latestLocalCase.title.trim() || 'Untitled draft'}
                  </span>
                  <span className="hidden sm:inline shrink-0">
                    <SaveStateIndicator state={latestLocalCase.saveState} />
                  </span>
                </div>
                <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 tabular-nums">
                  {latestLocalCase.caseType === 'quick'
                    ? 'Quick Note'
                    : latestLocalCase.caseType === 'short'
                      ? 'Short Case'
                      : 'Long Case'}{' '}
                  · v{latestLocalCase.localRevision} · Updated{' '}
                  {new Date(latestLocalCase.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => onOpenCase(latestLocalCase.id)}
                className="shrink-0"
              >
                <span>Resume</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </section>
          )}

          {/* Compact Recent Local Drafts */}
          {activeLocalCases.length > 1 && (
            <section aria-label="Recent drafts on this phone" className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[#526571] dark:text-[#A3B4BE]">
                  Recent drafts ({activeLocalCases.length})
                </h2>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('cases')}
                    className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                {activeLocalCases.slice(1, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenCase(item.id)}
                    className="w-full h-11 px-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] transition-colors first:rounded-t-xl last:rounded-b-xl cursor-pointer"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="font-mono-code text-[11px] font-bold text-[#0F6B66] dark:text-[#72C8C0] shrink-0">
                        {item.caseRef}
                      </span>
                      <span className="text-xs font-medium text-[#172B36] dark:text-[#E2ECEF] truncate">
                        {item.title.trim() || 'Untitled draft'}
                      </span>
                    </div>
                    <SaveStateIndicator state={item.saveState} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Compact Side-by-Side Practice Samples */}
          <section aria-label="Sample synthetic cases" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-[#526571] dark:text-[#A3B4BE]">
                Practice Samples
              </h2>
              <span className="text-[11px] text-[#7A4B06] dark:text-[#FDE68A] font-medium">
                Synthetic — not real patients
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
              <article
                data-testid="synthetic-sample-card"
                className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    <span
                      data-testid="synthetic-banner-label"
                      className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]"
                    >
                      {PRIMARY_SYNTHETIC_CASE.caseRef}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Long Case</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {sampleCompleteness.resolvedFields}/{sampleCompleteness.totalFields}
                    </span>
                  </div>
                  <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                    {PRIMARY_SYNTHETIC_CASE.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onOpenSyntheticSample(PRIMARY_SYNTHETIC_CASE.id)}
                    data-testid="explore-sample-btn"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Explore</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onCloneSyntheticSample(PRIMARY_SYNTHETIC_CASE.id)}
                    data-testid="edit-sample-copy-btn"
                  >
                    <CopyPlus className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                    <span>Edit Copy</span>
                  </Button>
                </div>
              </article>

              <article
                data-testid="synthetic-short-sample-card"
                className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                      {SYNTHETIC_SHORT_CASE.caseRef}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Short Case</span>
                  </div>
                  <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                    {SYNTHETIC_SHORT_CASE.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenSyntheticSample(SYNTHETIC_SHORT_CASE.id)}
                    data-testid="explore-short-sample-btn"
                  >
                    <span>Explore</span>
                  </Button>
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => onCloneSyntheticSample(SYNTHETIC_SHORT_CASE.id)}
                  >
                    <span>Edit Copy</span>
                  </Button>
                </div>
              </article>
            </div>
          </section>

          {/* Progressive Disclosure: Workflow Guide & Privacy Details Tucked Inside Parent Section */}
          <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white/80 dark:bg-[#112028]/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              aria-expanded={guideOpen}
              data-testid="today-toggle-guide-btn"
              className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>How it works &amp; privacy notice (never enter real patient IDs)</span>
              </span>
              {guideOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
            {guideOpen && (
              <div className="px-4 pb-4 pt-1 flex flex-col gap-3 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60">
                <WorkflowStrip steps={BEGINNER_WORKFLOW} label="Four simple steps in CaseQuill" />
                <div
                  data-testid="privacy-storage-notice"
                  className="rounded-lg bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/20 p-3 text-xs text-[#1E4768] dark:text-[#D6EBFA] leading-relaxed"
                >
                  Never enter patient names, phone numbers, addresses, UHID/IP numbers, ABHA IDs,
                  or patient photos. Drafts stay saved locally on this device (not a hospital
                  record). Cloud sync and AI features stay off unless enabled.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Minimal Right Workspace Snapshot */}
        <aside
          aria-label="Workspace overview and shortcuts"
          className="flex flex-col gap-3 xl:sticky xl:top-20"
        >
          <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2">
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Drafts</div>
                <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                  {activeLocalCases.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2">
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Queued</div>
                <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                  {pendingSyncCount}
                </div>
              </div>
            </div>

            {planQuotaSummary && (
              <div
                data-testid="today-plan-indicator"
                className="flex items-center justify-between gap-2 text-xs tabular-nums px-1"
              >
                <span className="text-[#526571] dark:text-[#A3B4BE]">
                  Plan:{' '}
                  <strong className="text-[#172B36] dark:text-[#E2ECEF]">
                    {planQuotaSummary.planLabel}
                  </strong>{' '}
                  ({activeLocalCases.length}/{planQuotaSummary.maxActiveCases})
                </span>
                {planQuotaSummary.onOpenPricing && (
                  <button
                    type="button"
                    onClick={planQuotaSummary.onOpenPricing}
                    data-testid="today-view-plans-link"
                    className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline shrink-0 cursor-pointer"
                  >
                    Plans
                  </button>
                )}
              </div>
            )}

            {onOpenSignIn &&
              (authEmailMasked ? (
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  data-testid="today-signed-in-btn"
                  className="cq-press h-10 w-full px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/35 dark:border-[#72C8C0]/35 text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE] flex items-center justify-between gap-2 cursor-pointer"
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
                  className="cq-press h-10 w-full px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Sign In / Create Account</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}

            {onNavigateTab && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigateTab('learn')}
                  className="font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
                >
                  Clinical Guide
                </button>
                <span className="text-[#DFE7E7] dark:text-[#263B46]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('account')}
                  className="font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
                >
                  Theme &amp; Backup
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Directly Visible Pricing Plans Preview */}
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
