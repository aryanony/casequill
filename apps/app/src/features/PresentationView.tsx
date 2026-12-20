import React, { useEffect, useRef, useState } from 'react';
import { composeCueCard, composePresentationSlides } from '@casequill/composer';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { RangeSlider } from '@casequill/ui';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  evaluateHorizontalSwipe,
  isEditableEventTarget,
  triggerHapticFeedback,
} from '../lib/interaction-manager.ts';

export interface PresentationViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onPrintCueCard: () => void;
}

type PresentationSubMode = 'slides' | 'cue_card';
type DurationMinutes = number;

export const PresentationView: React.FC<PresentationViewProps> = ({
  record,
  template,
  onPrintCueCard,
}) => {
  const [subMode, setSubMode] = useState<PresentationSubMode>('slides');
  const [durationMinutes, setDurationMinutes] = useState<DurationMinutes>(7);
  const [secondsLeft, setSecondsLeft] = useState<number>(7 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const slideSwipeRef = useRef<{ x: number; y: number; ts: number } | null>(null);

  const slides = composePresentationSlides(record, template);
  const cueCard = composeCueCard(record, template);
  const safeSlideIndex = Math.min(slideIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeSlideIndex];

  // Keyboard navigation in Timed Presentation (ArrowLeft/ArrowRight + Space for timer)
  useEffect(() => {
    if (subMode !== 'slides') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === ' ' && (e.target as HTMLElement | null)?.tagName !== 'BUTTON') {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subMode, slides.length]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const handleSelectDuration = (mins: DurationMinutes) => {
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
    setIsRunning(false);
  };

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  return (
    <div
      data-testid="presentation-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Top Sub-Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DFE7E7] dark:border-[#263B46] pb-4">
        <div role="tablist" aria-label="Presentation format" className="flex items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'slides'}
            onClick={() => setSubMode('slides')}
            data-testid="tab-timed-slides"
            className={`cq-press min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold transition-all inline-flex items-center gap-2 ${
              subMode === 'slides'
                ? 'cq-tab-active'
                : 'bg-white/85 dark:bg-[#112028]/85 text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]'
            }`}
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Timed Presentation</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'cue_card'}
            onClick={() => setSubMode('cue_card')}
            data-testid="tab-viva-cue-card"
            className={`cq-press min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold transition-all inline-flex items-center gap-2 ${
              subMode === 'cue_card'
                ? 'cq-tab-active'
                : 'bg-white/85 dark:bg-[#112028]/85 text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]'
            }`}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>30-Second Viva Cue Card</span>
          </button>
        </div>

        {subMode === 'cue_card' && (
          <button
            type="button"
            onClick={onPrintCueCard}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center gap-2 hover:border-[#0F6B66]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print 1-page Cue Card</span>
          </button>
        )}
      </div>

      {subMode === 'slides' ? (
        <div className="flex flex-col gap-5">
          {/* 3 / 7 / 15-Minute Presets + Precision Custom Slider */}
          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE] mr-1">
                  Presets:
                </span>
                {([3, 7, 15] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    aria-pressed={durationMinutes === mins}
                    onClick={() => handleSelectDuration(mins)}
                    data-testid={`timer-mode-${mins}m`}
                    className={`cq-press min-h-[40px] px-3.5 rounded-[10px] border text-xs font-semibold transition-all ${
                      durationMinutes === mins
                        ? 'cq-tab-active'
                        : 'bg-[#EEF3F4]/85 dark:bg-[#182A33]/85 border-transparent text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0EA5A0]/50'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>

            <div className="flex items-center gap-3">
              <span
                data-testid="presentation-timer-readout"
                title="Double-tap or press Space to start/pause timer"
                onDoubleClick={() => {
                  triggerHapticFeedback('light');
                  setIsRunning((prev) => !prev);
                }}
                className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] min-w-[76px] select-none cursor-pointer"
              >
                {formattedTime}
              </span>
              <button
                type="button"
                onClick={() => setIsRunning((prev) => !prev)}
                data-testid="timer-toggle-btn"
                className="cq-press cq-tab-active min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold inline-flex items-center gap-1.5"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                aria-label="Reset presentation timer"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(durationMinutes * 60);
                }}
                className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            </div>

            <div className="pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
              <RangeSlider
                label="Custom Viva Pacing Duration"
                value={durationMinutes}
                min={2}
                max={20}
                step={1}
                unit="min"
                milestones={[3, 7, 10, 15, 20]}
                onChange={(mins) => handleSelectDuration(mins)}
                testId="viva-duration-slider"
              />
            </div>
          </div>

          {/* Large Readable Presentation Slide (Swipe Left/Right + Arrow Keys) */}
          {currentSlide && (
            <section
              aria-label={`Presentation slide ${currentSlide.stepNumber} of ${currentSlide.totalSteps}`}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (!t) return;
                slideSwipeRef.current = { x: t.clientX, y: t.clientY, ts: Date.now() };
              }}
              onTouchEnd={(e) => {
                const s = slideSwipeRef.current;
                const t = e.changedTouches[0];
                slideSwipeRef.current = null;
                if (!s || !t) return;
                const dir = evaluateHorizontalSwipe({
                  startX: s.x,
                  startY: s.y,
                  endX: t.clientX,
                  endY: t.clientY,
                  viewportWidth: window.innerWidth,
                  viewportHeight: window.innerHeight,
                  elapsedMs: Date.now() - s.ts,
                });
                if (dir === 'left' && safeSlideIndex < slides.length - 1) {
                  triggerHapticFeedback('light');
                  setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
                } else if (dir === 'right' && safeSlideIndex > 0) {
                  triggerHapticFeedback('light');
                  setSlideIndex((i) => Math.max(0, i - 1));
                }
              }}
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 min-h-[280px] flex flex-col justify-between gap-6 shadow-xs"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                  <span>
                    Slide {currentSlide.stepNumber} of {currentSlide.totalSteps} •{' '}
                    {durationMinutes}-min pace
                  </span>
                  <span className="font-mono-code">{record.caseRef}</span>
                </div>
                <h3 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {currentSlide.heading}
                </h3>
                <ul className="space-y-3 text-lg sm:text-xl leading-relaxed text-[#172B36] dark:text-[#E2ECEF]">
                  {currentSlide.bodyLines.map((line, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        className="text-[#0F6B66] dark:text-[#72C8C0] font-bold select-none"
                        aria-hidden="true"
                      >
                        •
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#DFE7E7] dark:border-[#263B46]">
                <button
                  type="button"
                  disabled={safeSlideIndex <= 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={safeSlideIndex >= slides.length - 1}
                  onClick={() => setSlideIndex((i) => Math.min(slides.length - 1, i + 1))}
                  className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <span>Next slide</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}
        </div>
      ) : (
        /* 30-Second Viva Cue Card */
        <section
          data-testid="viva-cue-card"
          className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#DFE7E7] dark:border-[#263B46] pb-3">
            <div className="flex-1 min-w-[200px]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                30-Second Viva Cue Card
              </p>
              <h3 className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                {cueCard.title}
              </h3>
            </div>
            <span className="font-mono-code text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] shrink-0">
              {cueCard.caseRef}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
              <h4 className="font-headline text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Chief Complaints Entered
              </h4>
              {cueCard.chiefComplaints.length > 0 ? (
                <ul className="list-disc pl-5 text-sm text-[#172B36] dark:text-[#E2ECEF] space-y-1">
                  {cueCard.chiefComplaints.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm italic text-[#526571] dark:text-[#8E9FA8]">
                  Not entered yet
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
              <h4 className="font-headline text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Vitals Entered
              </h4>
              {cueCard.vitals.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {cueCard.vitals.map((v) => (
                    <div key={v.label} className="text-sm">
                      <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">{v.label}</div>
                      <div className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                        {v.value}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm italic text-[#526571] dark:text-[#8E9FA8]">
                  No vitals entered yet
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
              <h4 className="font-headline text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Entered Positive Findings
              </h4>
              {cueCard.positiveFindings.length > 0 ? (
                <ul className="list-disc pl-5 text-sm text-[#172B36] dark:text-[#E2ECEF] space-y-1">
                  {cueCard.positiveFindings.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm italic text-[#526571] dark:text-[#8E9FA8]">
                  No positive findings recorded yet
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
              <h4 className="font-headline text-xs font-bold uppercase tracking-wider text-[#23856D] dark:text-[#7DD7BB]">
                Confirmed Pertinent Negatives
              </h4>
              {cueCard.pertinentNegatives.length > 0 ? (
                <ul className="list-disc pl-5 text-sm text-[#172B36] dark:text-[#E2ECEF] space-y-1">
                  {cueCard.pertinentNegatives.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm italic text-[#526571] dark:text-[#8E9FA8]">
                  No pertinent negatives explicitly marked yet
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
            {cueCard.footerNotice}
          </p>
        </section>
      )}
    </div>
  );
};
