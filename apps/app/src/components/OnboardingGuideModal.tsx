import React, { useEffect, useState } from 'react';
import {
  Button,
  CaseQuillIllustration,
  type IllustrationName,
} from '@casequill/ui';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';

export interface OnboardingStep {
  id: string;
  illustration: IllustrationName;
  kicker: string;
  title: string;
  description: string;
  tip: string;
}

export const ONBOARDING_STEPS: ReadonlyArray<OnboardingStep> = [
  {
    id: 'welcome',
    illustration: 'getting-started',
    kicker: 'Step 1 of 5 · Welcome',
    title: 'Your calm notebook for bedside learning',
    description:
      'CaseQuill helps Indian medical students and interns turn ward history and exam notes into neat Case Sheets, handovers, and viva cards — without any AI guesswork.',
    tip: 'You do not need an account to begin. Start practicing right away.',
  },
  {
    id: 'start-case',
    illustration: 'create-case',
    kicker: 'Step 2 of 5 · Where to begin',
    title: 'Explore a ready sample or start a new case',
    description:
      'Tap "Start a New Case" for a Long Case, Short Case, or 90-Second Quick Note. Or open the Practice Sample first to see how a finished case looks.',
    tip: 'Practice samples are clearly labeled so you never mix them with your own drafts.',
  },
  {
    id: 'honest-notes',
    illustration: 'writing-notes',
    kicker: 'Step 3 of 5 · Honest bedside recording',
    title: 'Blank fields are never assumed normal',
    description:
      'For each question or exam item, tap whether it was Present, Absent, Measured, or Not Checked. If you could not examine something, mark it honestly.',
    tip: 'The Readiness tab gently shows what is still left to check before rounds.',
  },
  {
    id: 'offline-safe',
    illustration: 'saved-on-phone',
    kicker: 'Step 4 of 5 · Saved on this phone',
    title: 'Works inside wards even with no signal',
    description:
      'Every change saves immediately on this device. Watch the calm save status at the top — your notes stay safe even when hospital Wi-Fi or mobile data drops.',
    tip: 'You can save a full backup copy of all your notes anytime in Settings.',
  },
  {
    id: 'privacy-help',
    illustration: 'privacy-shield',
    kicker: 'Step 5 of 5 · Patient privacy & help',
    title: 'Keep patient details out — get help anytime',
    description:
      'Never enter real patient names, phone numbers, Aadhaar, or hospital UHIDs. Before you copy or print, CaseQuill runs a quick reminder check to help protect privacy.',
    tip: 'Need a refresher later? Tap "Quick Tour" or open the Visual Help Hub anytime.',
  },
];

export interface OnboardingGuideModalProps {
  open: boolean;
  onClose: () => void;
  onTrySampleCase: () => void;
  onStartNewCase: () => void;
}

export const OnboardingGuideModal: React.FC<OnboardingGuideModalProps> = ({
  open,
  onClose,
  onTrySampleCase,
  onStartNewCase,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const step = ONBOARDING_STEPS[stepIndex] ?? ONBOARDING_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / ONBOARDING_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B171D]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-guide-title"
      data-testid="onboarding-guide-modal"
    >
      <div className="cq-fade-in w-full max-w-lg rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl overflow-hidden">
        {/* Top bar + Progress */}
        <div className="px-5 pt-4 pb-3 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Quick 1-Minute Tour</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="onboarding-skip-btn"
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] inline-flex items-center gap-1"
          >
            <span>Skip</span>
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="h-1.5 w-full bg-[#EEF3F4] dark:bg-[#182A33]" aria-hidden="true">
          <div
            className="h-full bg-[#0F6B66] dark:bg-[#72C8C0] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step Content */}
        <div className="p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          <CaseQuillIllustration
            name={step.illustration}
            className="w-36 h-28"
            decorative={false}
          />

          <div className="space-y-2 max-w-md">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0] tabular-nums">
              {step.kicker}
            </p>
            <h2
              id="onboarding-guide-title"
              className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]"
            >
              {step.title}
            </h2>
            <p className="text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              {step.description}
            </p>
          </div>

          <div className="w-full rounded-2xl bg-[#E6F3F1]/70 dark:bg-[#084E4A]/35 border border-[#0F6B66]/20 px-4 py-3 text-xs text-[#084E4A] dark:text-[#D2F2EE] flex items-start gap-2 text-left">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{step.tip}</span>
          </div>

          {/* Step Dots */}
          <div className="flex items-center gap-2 pt-1" role="tablist" aria-label="Tour steps">
            {ONBOARDING_STEPS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === stepIndex}
                aria-label={`Go to step ${idx + 1}: ${item.title}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-7 bg-[#0F6B66] dark:bg-[#72C8C0]'
                    : 'w-2.5 bg-[#CBD5E1] dark:bg-[#334E5B] hover:bg-[#94A3B8]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 bg-[#F7F9F8] dark:bg-[#0B171D] border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-wrap items-center justify-between gap-2.5">
          {!isFirst ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              data-testid="onboarding-back-btn"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose();
                onTrySampleCase();
              }}
              data-testid="onboarding-try-sample-early-btn"
            >
              <span>Try Sample Case Now</span>
            </Button>
          )}

          {!isLast ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setStepIndex((i) => Math.min(ONBOARDING_STEPS.length - 1, i + 1))}
              data-testid="onboarding-next-btn"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onClose();
                  onTrySampleCase();
                }}
                data-testid="onboarding-open-sample-btn"
              >
                <span>Explore Sample</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onStartNewCase();
                }}
                data-testid="onboarding-start-new-btn"
              >
                <span>Start a New Case</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
