import React, { useState } from 'react';
import { ALL_FACT_STATES, FACT_STATE_META } from '@casequill/domain';
import { Button, CaseQuillIllustration, HelpTooltip } from '@casequill/ui';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  CopyPlus,
  FileText,
  Globe,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react';

export interface LearnViewProps {
  onOpenSyntheticSample: () => void;
  onCloneSyntheticSample: () => void;
  onOpenTour?: () => void;
  onOpenKnowledgeHub?: () => void;
  onOpenPublicSite?: () => void;
  onSubmitGeneralFeedback?: (
    category: 'bug' | 'feature' | 'template' | 'accessibility',
    message: string,
  ) => void;
}

const IDENTIFIER_PATTERN =
  /(\+91[\s-]?\d{10}|\b[6-9]\d{9}\b|\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|\b(uhid|mrn|ipd|opd)[\s:#-]*\w+|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b)/i;

export const LearnView: React.FC<LearnViewProps> = ({
  onOpenSyntheticSample,
  onCloneSyntheticSample,
  onOpenTour,
  onOpenKnowledgeHub,
  onOpenPublicSite,
  onSubmitGeneralFeedback,
}) => {
  const [fbCategory, setFbCategory] = useState<'bug' | 'feature' | 'template' | 'accessibility'>(
    'template',
  );
  const [fbText, setFbText] = useState('');
  const [fbSubmitted, setFbSubmitted] = useState(false);

  const hasPotentialIdentifier = IDENTIFIER_PATTERN.test(fbText);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbText.trim() || hasPotentialIdentifier) return;
    onSubmitGeneralFeedback?.(fbCategory, fbText.trim());
    setFbText('');
    setFbSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-7">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 flex-1 min-w-0 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            Simple Clinical Guide
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            How CaseQuill keeps your notes honest
          </h1>
          <p className="text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Every finding has a clear label so blank questions or skipped exams are never printed as
            &ldquo;normal&rdquo; during ward rounds or vivas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 lg:shrink-0 lg:justify-end">
          {onOpenTour && (
            <Button
              variant="subtle"
              size="sm"
              onClick={onOpenTour}
              data-testid="learn-open-tour-btn"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Quick 1-Min Tour</span>
            </Button>
          )}
          {onOpenKnowledgeHub && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenKnowledgeHub}
              data-testid="learn-open-docs-btn"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Visual Help Hub</span>
            </Button>
          )}
          {onOpenPublicSite && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenPublicSite}
              data-testid="learn-open-site-btn"
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>Website &amp; Policies</span>
            </Button>
          )}
        </div>
      </div>

      {/* Illustrated Practice Sample Card — Spacious Prose + Balanced Action Alignment */}
      <section className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5 shadow-xs">
        <div className="hidden sm:flex w-28 h-24 rounded-2xl bg-white/75 dark:bg-[#112028]/75 border border-[#DFE7E7]/80 dark:border-[#263B46] items-center justify-center shrink-0 p-2">
          <CaseQuillIllustration name="learning" className="w-24 h-20" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0 max-w-prose">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Guided Practice Case</span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
              Practice on General Medicine Long Case (CQ-SYN1-M)
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              SYNTHETIC — NOT A REAL PATIENT · Draft template — clinical review pending.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <Button variant="primary" size="md" onClick={onOpenSyntheticSample}>
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Explore Sample</span>
            </Button>
            <Button variant="secondary" size="md" onClick={onCloneSyntheticSample}>
              <CopyPlus className="w-4 h-4" aria-hidden="true" />
              <span>Make My Own Copy</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Nine Explicit Clinical Fact States */}
      <section aria-label="Nine clinical fact states" className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
            The 9 Clinical Finding Labels
          </h2>
          <HelpTooltip
            title="Why 9 labels?"
            buttonLabel="Why this matters"
            align="right"
            explanation="In real wards, 'Not examined' is very different from 'Examined and normal'. Picking an exact label keeps your notes truthful and helps you see what still needs checking."
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
          {ALL_FACT_STATES.map((state) => {
            const meta = FACT_STATE_META[state];
            return (
              <div
                key={state}
                className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col justify-between gap-2 h-full hover:border-[#0F6B66]/45 dark:hover:border-[#72C8C0]/45 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] flex-1 min-w-0">
                    {meta.label}
                  </span>
                  <span className="font-mono-code text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7]/80 dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] shrink-0">
                    {meta.code}
                  </span>
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* General Feedback, Bug Report & Feature Request Intake (De-ID Guarded, Saved Locally) */}
      <section
        aria-label="Product feedback and bug report"
        data-testid="general-feedback-section"
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start gap-4">
          <CaseQuillIllustration name="feedback" className="hidden sm:block w-20 h-16 shrink-0" />
          <div className="space-y-1 flex-1 min-w-0 max-w-prose">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
              <MessageSquarePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Help Improve CaseQuill</span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Send Feedback, Report a Problem, or Suggest a Template
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Saved safely on this phone for review. Please remove patient details — never include
              names, phone numbers, emails, Aadhaar, or hospital UHIDs.
            </p>
          </div>
        </div>

        <form onSubmit={handleFeedbackSubmit} className="space-y-3.5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['template', 'Template Idea'],
                ['bug', 'Report a Problem'],
                ['feature', 'New Feature Idea'],
                ['accessibility', 'Ease-of-Use Issue'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setFbCategory(val);
                  setFbSubmitted(false);
                }}
                className={`cq-press min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-all ${
                  fbCategory === val
                    ? 'cq-tab-active'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:border-[#0EA5A0]/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="general-feedback-textarea"
              className="block text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] mb-1.5"
            >
              Tell us what happened or what would help you
            </label>
            <textarea
              id="general-feedback-textarea"
              rows={3}
              value={fbText}
              onChange={(e) => {
                setFbText(e.target.value);
                setFbSubmitted(false);
              }}
              placeholder="Example: Please add a plantar reflex prompt in CNS exam, or tell us if a button felt hard to find..."
              className="w-full p-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>

          {hasPotentialIdentifier && (
            <div
              role="alert"
              className="rounded-xl bg-[#FCEDEA] dark:bg-[#5C1C18] border border-[#B64A42]/40 px-3.5 py-2.5 text-xs text-[#8C261F] dark:text-[#FECACA] flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="flex-1 min-w-0">
                Please check this field: it looks like a phone number, email, Aadhaar, or hospital
                ID. Remove patient details before saving.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!fbText.trim() || hasPotentialIdentifier}
              data-testid="submit-general-feedback-btn"
            >
              Save Feedback on This Phone
            </Button>
            {fbSubmitted && (
              <span
                role="status"
                className="text-xs font-semibold text-[#166534] dark:text-[#86EFAC] inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Saved on this phone for review</span>
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Zero-AI Clinical Safety Boundary */}
      <section className="rounded-2xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 p-5 flex items-start gap-3.5 text-xs sm:text-sm text-[#1E4768] dark:text-[#D6EBFA]">
        <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 flex-1 min-w-0 max-w-prose">
          <p className="font-headline font-bold">Manual-first reliability &amp; clinical safety</p>
          <p className="leading-relaxed">
            CaseQuill is a study and note-structuring tool — never a diagnostic system. All AI
            features are turned off (Gate 0). CaseQuill never invents diagnoses, drug doses,
            prescriptions, or test interpretations.
          </p>
        </div>
      </section>
    </div>
  );
};
