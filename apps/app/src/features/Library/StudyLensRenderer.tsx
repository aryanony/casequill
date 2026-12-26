import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Target,
} from 'lucide-react';
import {
  buildStudyPack,
  type StudyLensPrefs,
  type VisualConceptNode,
} from './study-lens.ts';

export interface StudyLensRendererProps {
  sectionTitle: string;
  chapterTitle: string;
  text: string;
  prefs: StudyLensPrefs;
  fontScale: number;
  lineSpacing: 'normal' | 'relaxed';
  isPaper: boolean;
}

const NODE_STYLES: Record<VisualConceptNode['tag'], string> = {
  core: 'border-[#0F6B66]/45 bg-[#E8F4F2]/75 dark:bg-[#0B3B3A]/55 text-[#084E4A] dark:text-[#CCF5EF]',
  mechanism: 'border-[#9A6208]/40 bg-[#FDF4E2]/80 dark:bg-[#493007]/50 text-[#5C3A05] dark:text-[#FDE68A]',
  clinical: 'border-[#2E5E8C]/40 bg-[#EBF3FA]/80 dark:bg-[#14304B]/50 text-[#1A3D5C] dark:text-[#CBE3F8]',
  recall: 'border-[#8C3B2B]/40 bg-[#FBECE8]/80 dark:bg-[#4B1D16]/50 text-[#5C2318] dark:text-[#F7CEC6]',
};

const PAPER_NODE_STYLES: Record<VisualConceptNode['tag'], string> = {
  core: 'border-[#19594D]/45 bg-[#E9EFE4]/85 text-[#194037]',
  mechanism: 'border-[#966623]/45 bg-[#F4E7C8]/80 text-[#4D3411]',
  clinical: 'border-[#4D637A]/40 bg-[#E8ECEF]/80 text-[#263442]',
  recall: 'border-[#8A4130]/45 bg-[#F3E1DA]/85 text-[#542419]',
};

export const StudyLensRenderer: React.FC<StudyLensRendererProps> = ({
  sectionTitle,
  chapterTitle,
  text,
  prefs,
  fontScale,
  lineSpacing,
  isPaper,
}) => {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});

  const fontSizePx = Math.round(15 * fontScale);
  const leadingClass = lineSpacing === 'relaxed' ? 'leading-8' : 'leading-6';

  // Exact untouched book view when Full Book + Standard + Reading
  if (prefs.goal === 'full_book' && prefs.tone === 'standard' && prefs.format === 'reading') {
    return (
      <div
        data-testid="study-lens-full-book"
        className={`${leadingClass} whitespace-pre-line select-text ${isPaper ? 'cq-paper-ink-body' : ''}`}
        style={{ fontSize: `${fontSizePx}px` }}
      >
        {text}
      </div>
    );
  }

  const pack = buildStudyPack(sectionTitle, chapterTitle, text, prefs);
  const masteredCount = Object.values(masteredIds).filter(Boolean).length;
  const mutedBorder = isPaper ? 'border-[#CBB896]' : 'border-current/15';
  const softCard = isPaper
    ? 'bg-[#FBF5E8]/75 border-[#CBB896]/80'
    : 'bg-current/[0.03] border-current/12';

  // ==================== VISUAL CONCEPT MAP FORMAT ====================
  if (prefs.format === 'visual') {
    return (
      <div data-testid="study-lens-visual-map" className="space-y-4">
        <div className={`rounded-xl border p-3.5 ${softCard} flex flex-wrap items-center justify-between gap-2`}>
          <div className="space-y-0.5 min-w-0">
            <div className={`text-[10px] font-bold uppercase tracking-wider ${isPaper ? 'text-[#7C3A27]' : 'text-[#0F6B66] dark:text-[#5EEAD4]'}`}>
              Visual Concept Flow · ~{pack.readTimeMin} min scan
            </div>
            <div className="font-semibold text-sm">{pack.headline}</div>
          </div>
          <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${mutedBorder} font-mono-code`}>
            {pack.visualNodes.length} key blocks
          </span>
        </div>

        {/* Linked Flow Diagram */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pack.visualNodes.map((node, idx) => (
            <div
              key={node.id}
              className={`rounded-xl border p-3.5 space-y-1.5 relative ${isPaper ? PAPER_NODE_STYLES[node.tag] : NODE_STYLES[node.tag]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                  {idx + 1}. {node.label}
                </span>
                <span className="text-[10px] font-semibold capitalize opacity-70">{node.tag}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ fontSize: `${Math.max(12, fontSizePx - 1)}px` }}>
                {node.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Visual Comparison Strip (when detected) */}
        {pack.comparisonPairs.length > 0 && (
          <div className={`rounded-xl border overflow-hidden ${mutedBorder}`}>
            <div className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider border-b ${mutedBorder} ${isPaper ? 'bg-[#EFE3CC]/70 text-[#5C3A1E]' : 'bg-current/[0.04]'}`}>
              Side-by-Side Contrast
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-current/10">
              <div className="p-3 text-xs leading-relaxed">{pack.comparisonPairs[0].left}</div>
              <div className="p-3 text-xs leading-relaxed">{pack.comparisonPairs[0].right}</div>
            </div>
          </div>
        )}

        {/* Memory Anchor Chain */}
        <div className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${isPaper ? 'bg-[#F5E9C9]/70 border-[#BFA36D]/60 text-[#463110]' : 'bg-[#FFF6E5]/80 dark:bg-[#493007]/30 border-[#C98A2B]/35 text-[#5C3A05] dark:text-[#FDE68A]'}`}>
          <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="font-medium leading-relaxed">{pack.mnemonicHook}</span>
        </div>
      </div>
    );
  }

  // ==================== INTERACTIVE VIVA FLASHCARDS ====================
  if (prefs.goal === 'viva_prep') {
    return (
      <div data-testid="study-lens-viva" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
            <span>Tap any card to reveal the grounded viva answer</span>
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono-code text-[11px] opacity-80">
              Mastered {masteredCount}/{pack.vivaCards.length}
            </span>
            {Object.keys(revealedIds).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRevealedIds({});
                  setMasteredIds({});
                }}
                className={`h-6 px-2 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer ${mutedBorder}`}
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {pack.vivaCards.map((card, i) => {
            const revealed = Boolean(revealedIds[card.id]);
            const mastered = Boolean(masteredIds[card.id]);
            return (
              <div key={card.id} className={`rounded-xl border p-4 space-y-2.5 transition-colors ${softCard}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className={`text-[10px] font-bold uppercase tracking-wider ${isPaper ? 'text-[#7C3A27]' : 'text-[#0F6B66] dark:text-[#5EEAD4]'}`}>
                      Viva Q{i + 1} · {card.anchor}
                    </div>
                    <p className="font-semibold text-sm leading-snug">{card.question}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevealedIds((p) => ({ ...p, [card.id]: !p[card.id] }))}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${mutedBorder}`}
                  >
                    {revealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{revealed ? 'Hide' : 'Reveal'}</span>
                  </button>
                </div>

                {revealed && (
                  <div className={`pt-2.5 border-t border-current/10 space-y-2 ${isPaper ? 'cq-paper-ink-body' : ''}`}>
                    <p className="leading-relaxed" style={{ fontSize: `${Math.max(13, fontSizePx - 1)}px` }}>
                      {card.answer}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMasteredIds((p) => ({ ...p, [card.id]: !p[card.id] }))}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        mastered
                          ? 'bg-[#0F6B66] text-white'
                          : `border ${mutedBorder} opacity-80 hover:opacity-100`
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>{mastered ? 'Got it' : 'Mark mastered'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== GOAL-TAILORED READING VIEWS ====================
  const goalMeta: Record<string, { kicker: string; actionNote: string; icon: React.ReactNode }> = {
    exam_tomorrow: {
      kicker: `Last-Minute High-Yield · ~${pack.readTimeMin} min`,
      actionNote: 'Say these anchors out loud once, close the book, and recall them from memory.',
      icon: <Target className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    exam_next_month: {
      kicker: 'Spaced Mastery Plan · Day 1 → Week 2 → Pre-Exam',
      actionNote: 'Read once slowly today, revisit in 3 days using Viva Prep, and test yourself next week.',
      icon: <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    written_exam: {
      kicker: 'Written Answer Framework',
      actionNote: 'Structure answers as: Definition → Hallmarks / Mechanism → Clinical Contrast → Summary.',
      icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    practical_bedside: {
      kicker: 'Bedside & Real-World Lens',
      actionNote: 'Link each point to what you ask the patient, inspect first, and flag for your senior.',
      icon: <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    quick_revision: {
      kicker: `Rapid Summary · ${pack.anchors.length} core anchors`,
      actionNote: 'Skim the highlighted takeaway and anchor keywords before moving to the next page.',
      icon: <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    personal_interest: {
      kicker: `Big-Picture Reading · ~${pack.readTimeMin} min`,
      actionNote: 'No exam rush — focus on the story and why each idea connects to real life.',
      icon: <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    full_book: {
      kicker: prefs.tone === 'memorable' ? 'Memorable Edition' : 'Simplified Reading',
      actionNote: 'Same source facts, easier to absorb.',
      icon: <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  };

  const meta = goalMeta[prefs.goal] ?? goalMeta.quick_revision;

  return (
    <div data-testid={`study-lens-${prefs.goal}`} className={`space-y-4 ${isPaper ? 'cq-paper-ink-body' : ''}`}>
      {/* Compact Goal Banner */}
      <div className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${softCard}`}>
        <span className={`font-bold inline-flex items-center gap-1.5 ${isPaper ? 'text-[#7C3A27]' : 'text-[#0F6B66] dark:text-[#5EEAD4]'}`}>
          {meta.icon}
          <span>{meta.kicker}</span>
        </span>
        <span className="text-[11px] opacity-75">{pack.wordCount} source words</span>
      </div>

      {/* Core Takeaway */}
      <div className={`rounded-xl border-l-4 p-3.5 ${isPaper ? 'border-[#7C3A27] bg-[#F2E5C9]/55' : 'border-[#0F6B66] bg-[#E6F3F1]/45 dark:bg-[#084E4A]/25'}`}>
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-1">
          Core Takeaway
        </div>
        <p className={`font-medium ${leadingClass}`} style={{ fontSize: `${fontSizePx}px` }}>
          {pack.leadSummary}
        </p>
      </div>

      {/* Structured Supporting Points */}
      {(() => {
        const deduped = pack.keyPoints.filter(
          (pt) => pt.trim().toLowerCase() !== pack.leadSummary.trim().toLowerCase(),
        );
        const visiblePoints = deduped.length > 0 ? deduped : pack.keyPoints;
        return (
          <ul className="space-y-2.5 list-none p-0 m-0">
            {visiblePoints.map((pt, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2.5 ${leadingClass}`}
                style={{ fontSize: `${Math.max(13, fontSizePx - (prefs.length === 'short' ? 1 : 0))}px` }}
              >
                <span
                  className={`mt-1.5 w-5 h-5 rounded-full text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${
                    isPaper
                      ? 'bg-[#7C3A27]/15 text-[#7C3A27]'
                      : 'bg-[#0F6B66]/15 text-[#0F6B66] dark:text-[#5EEAD4]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="flex-1 min-w-0">{pt}</span>
              </li>
            ))}
          </ul>
        );
      })()}

      {/* Anchor Keywords & Memory Hook */}
      {(prefs.goal === 'exam_tomorrow' || prefs.goal === 'quick_revision' || prefs.tone === 'memorable') && (
        <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${isPaper ? 'bg-[#F5E9C9]/70 border-[#BFA36D]/60 text-[#463110]' : 'bg-[#FFF6E5]/80 dark:bg-[#493007]/30 border-[#C98A2B]/35 text-[#5C3A05] dark:text-[#FDE68A]'}`}>
          <div className="font-bold flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{pack.mnemonicHook}</span>
          </div>
          <p className="opacity-85 leading-relaxed">{meta.actionNote}</p>
        </div>
      )}

      {/* Spaced Roadmap Strip for Exam Next Month */}
      {prefs.goal === 'exam_next_month' && (
        <div className={`grid grid-cols-3 gap-2 text-center text-[11px] pt-1`}>
          {[
            { step: 'Day 1', label: 'Understand & highlight' },
            { step: 'Day 7', label: 'Test via Viva Prep' },
            { step: 'Pre-Exam', label: 'Skim Quick Revision' },
          ].map((s) => (
            <div key={s.step} className={`rounded-lg border p-2 ${softCard}`}>
              <div className="font-bold">{s.step}</div>
              <div className="opacity-75 text-[10px]">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Actionable Hint */}
      {prefs.goal !== 'exam_tomorrow' && prefs.goal !== 'quick_revision' && prefs.tone !== 'memorable' && (
        <p className="text-[11px] opacity-70 italic pt-1">{meta.actionNote}</p>
      )}
    </div>
  );
};
