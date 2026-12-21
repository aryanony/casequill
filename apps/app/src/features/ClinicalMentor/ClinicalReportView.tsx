import React, { useMemo, useState } from 'react';
import {
  formatClinicalReportMarkdown,
  type ClinicalDepartmentPathway,
  type ClinicalIntake,
  type ClinicalReportResponse,
} from '@casequill/config';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FlaskConical,
  GraduationCap,
  Printer,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

export interface ClinicalReportViewProps {
  department: ClinicalDepartmentPathway;
  intake: ClinicalIntake;
  report: ClinicalReportResponse;
  onAskMoreQuestions: () => void;
  onNewCase: () => void;
}

export const ClinicalReportView: React.FC<ClinicalReportViewProps> = ({
  department,
  intake,
  report,
  onAskMoreQuestions,
  onNewCase,
}) => {
  const [hopiText, setHopiText] = useState(report.hopi);
  const [summaryText, setSummaryText] = useState(report.caseSummary);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeVivaCategory, setActiveVivaCategory] = useState<string>('All');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  const vivaCategories = useMemo(() => {
    const cats = Array.from(new Set(report.vivaQuestions.map((v) => v.category)));
    return ['All', ...cats];
  }, [report.vivaQuestions]);

  const filteredViva = useMemo(() => {
    if (activeVivaCategory === 'All') return report.vivaQuestions;
    return report.vivaQuestions.filter((v) => v.category === activeVivaCategory);
  }, [activeVivaCategory, report.vivaQuestions]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted contexts; ignore silently
    }
  };

  const toggleVivaAnswer = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const revealAllVisible = () => {
    const allOpen = filteredViva.every((v) => revealedIds.has(v.id));
    if (allOpen) {
      setRevealedIds(new Set());
    } else {
      setRevealedIds(new Set(report.vivaQuestions.map((v) => v.id)));
    }
  };

  const fullMarkdown = useMemo(() => {
    return formatClinicalReportMarkdown(department.name, intake, {
      ...report,
      hopi: hopiText,
      caseSummary: summaryText,
    });
  }, [department.name, intake, report, hopiText, summaryText]);

  const safetyBanner = report.urgentSafetyBanner?.active ? report.urgentSafetyBanner : null;

  return (
    <div data-testid="clinical-report-view" className="space-y-5">
      {/* Action Header Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap print:hidden">
        <button
          type="button"
          onClick={onAskMoreQuestions}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Interview / Ask More</span>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void copyText('full', fullMarkdown)}
            data-testid="report-copy-full-btn"
            className="h-9 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedKey === 'full' ? (
              <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copiedKey === 'full' ? 'Copied!' : 'Copy Full Report'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print A4</span>
          </button>

          <button
            type="button"
            onClick={onNewCase}
            className="cq-press h-9 px-3.5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Case</span>
          </button>
        </div>
      </div>

      {/* Urgent Safety Alert if Applicable */}
      {safetyBanner && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            safetyBanner.urgency === 'emergency'
              ? 'bg-[#FCEDEA] dark:bg-[#4A1C19]/90 border-[#B64A42]/50 text-[#7A1E18] dark:text-[#FECACA]'
              : 'bg-[#FFFBEB] dark:bg-[#3A2807]/85 border-[#D97706]/45 text-[#7A4B06] dark:text-[#FDE68A]'
          }`}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
            <div className="font-bold uppercase tracking-wide text-[11px]">
              {safetyBanner.urgency === 'emergency'
                ? 'Emergency Evaluation Required'
                : 'Urgent Clinical Precaution'}
            </div>
            <p>{safetyBanner.message}</p>
          </div>
        </div>
      )}

      {/* SECTION 1 — Single-Line Clinical Diagnosis */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0F6B66] via-[#0D5F5B] to-[#124D6B] text-white p-5 sm:p-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C6F6EE]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Section 1 · Single-Line Clinical Diagnosis</span>
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white/15 text-[11px] font-semibold text-white">
            {report.diagnosisBasisLabel}
          </span>
        </div>

        <h1
          data-testid="report-single-line-diagnosis"
          className="font-headline text-xl sm:text-2xl font-bold leading-snug"
        >
          {report.singleLineDiagnosis}
        </h1>

        <p className="text-xs text-[#D6F4EF]">
          {department.name} · Presenting complaints: {intake.complaints.join(', ')}
          {intake.duration ? ` (${intake.duration})` : ''}
        </p>
      </section>

      {/* SECTION 2 & SECTION 3 — Editable HOPI & Case Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Section 2
              </div>
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Complete Chronological HOPI
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void copyText('hopi', hopiText)}
              className="h-8 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] inline-flex items-center gap-1 cursor-pointer print:hidden"
            >
              {copiedKey === 'hopi' ? (
                <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedKey === 'hopi' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            aria-label="Editable History of Presenting Illness"
            rows={8}
            value={hopiText}
            onChange={(e) => setHopiText(e.target.value)}
            className="flex-1 w-full px-3 py-2.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FBFDFD] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/30"
          />
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Section 3
              </div>
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Case Summary (Presentation Ready)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void copyText('summary', summaryText)}
              className="h-8 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] inline-flex items-center gap-1 cursor-pointer print:hidden"
            >
              {copiedKey === 'summary' ? (
                <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedKey === 'summary' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            aria-label="Editable Case Summary Paragraph"
            rows={8}
            value={summaryText}
            onChange={(e) => setSummaryText(e.target.value)}
            className="flex-1 w-full px-3 py-2.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FBFDFD] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/30"
          />
        </section>
      </div>

      {/* SECTION 4 — Focused Clinical Reasoning */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              Section 4
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Focused Clinical Reasoning
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
          {report.clinicalReasoning.whyMostProbable}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-[#084E4A] dark:text-[#72C8C0]">
              Supporting Historical Findings
            </h3>
            <ul className="space-y-1 text-xs text-[#364954] dark:text-[#CBD7DD]">
              {report.clinicalReasoning.supportingFindings.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="text-[#0F6B66] font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Alternatives Considered &amp; Why Less Likely
            </h3>
            <div className="space-y-2 text-xs">
              {report.clinicalReasoning.alternativesConsidered.map((alt) => (
                <div key={alt.diagnosis} className="space-y-0.5">
                  <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{alt.diagnosis}</div>
                  <p className="text-[#526571] dark:text-[#A3B4BE] leading-snug">
                    <strong>Considered:</strong> {alt.whyConsidered}. <strong>Less likely:</strong>{' '}
                    {alt.whyLessLikely}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-[#FFFBEB] dark:bg-[#3A2807]/50 border border-[#D97706]/25 p-3 space-y-1.5">
            <h3 className="font-bold text-[#7A4B06] dark:text-[#FDE68A]">Risk Factors Identified</h3>
            <ul className="space-y-1 text-[#5A3A0A] dark:text-[#FDE68A]/90">
              {report.clinicalReasoning.riskFactorsIdentified.length > 0 ? (
                report.clinicalReasoning.riskFactorsIdentified.map((rf) => <li key={rf}>• {rf}</li>)
              ) : (
                <li>• None explicitly elicited</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl bg-[#FCEDEA] dark:bg-[#4A1C19]/50 border border-[#B64A42]/25 p-3 space-y-1.5">
            <h3 className="font-bold text-[#8C261F] dark:text-[#FECACA]">
              Complications to Consider
            </h3>
            <ul className="space-y-1 text-[#6C201B] dark:text-[#FECACA]/90">
              {report.clinicalReasoning.complicationsToConsider.length > 0 ? (
                report.clinicalReasoning.complicationsToConsider.map((c) => <li key={c}>• {c}</li>)
              ) : (
                <li>• None flagged from history</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/50 border border-[#356F9D]/25 p-3 space-y-1.5">
            <h3 className="font-bold text-[#1E4768] dark:text-[#D6EBFA]">
              Unelicited Important History
            </h3>
            <ul className="space-y-1 text-[#1E4768]/90 dark:text-[#D6EBFA]/90">
              {report.clinicalReasoning.unelicitedImportantHistory.length > 0 ? (
                report.clinicalReasoning.unelicitedImportantHistory.map((u) => (
                  <li key={u}>• {u}</li>
                ))
              ) : (
                <li>• Core targeted domains covered</li>
              )}
            </ul>
          </div>
        </div>

        <p className="text-[11px] italic text-[#526571] dark:text-[#A3B4BE] pt-1 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
          {report.clinicalReasoning.confirmationNote}
        </p>
      </section>

      {/* SECTION 5 — Prioritised Investigations */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              Section 5
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Prioritised Investigations to Suggest
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#084E4A] dark:text-[#72C8C0]">
              Essential Initial
            </h3>
            <div className="space-y-2">
              {report.investigations.essentialInitial.map((inv) => (
                <div
                  key={inv.name}
                  className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1 text-xs"
                >
                  <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{inv.name}</div>
                  <p className="text-[#364954] dark:text-[#CBD7DD]">
                    <strong>Why:</strong> {inv.whyIndicated}
                  </p>
                  <p className="text-[#526571] dark:text-[#A3B4BE]">
                    <strong>Helps identify / exclude:</strong> {inv.identifiesOrExcludes}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              Conditional / Advanced
            </h3>
            <div className="space-y-2">
              {report.investigations.conditionalAdvanced.length > 0 ? (
                report.investigations.conditionalAdvanced.map((inv) => (
                  <div
                    key={inv.name}
                    className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1 text-xs"
                  >
                    <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{inv.name}</div>
                    <p className="text-[#364954] dark:text-[#CBD7DD]">
                      <strong>Why:</strong> {inv.whyIndicated}
                    </p>
                    <p className="text-[#526571] dark:text-[#A3B4BE]">
                      <strong>Helps identify / exclude:</strong> {inv.identifiesOrExcludes}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  No advanced imaging/tests specifically flagged beyond initial workup unless
                  clinical course worsens.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 — Interactive Case-Specific Viva Questions */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Section 6 · {report.vivaQuestions.length} Case-Specific Questions
              </div>
              <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Examiner Viva Preparation
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={revealAllVisible}
            data-testid="viva-toggle-all-btn"
            className="h-8 px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer print:hidden"
          >
            {filteredViva.every((v) => revealedIds.has(v.id)) ? (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide All Answers</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reveal All Answers</span>
              </>
            )}
          </button>
        </div>

        {/* Viva Category Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto cq-scroller-x pb-1 print:hidden">
          {vivaCategories.map((cat) => {
            const active = cat === activeVivaCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveVivaCategory(cat)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                    : 'bg-[#F8FAFA] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Interactive Q&A Cards */}
        <div className="space-y-2.5">
          {filteredViva.map((item, idx) => {
            const isOpen = revealedIds.has(item.id);
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F8FAFA] dark:bg-[#0B171D] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleVivaAnswer(item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-4 py-3 text-left flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                      Q{idx + 1} · {item.category}
                    </span>
                    <div className="text-xs sm:text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                      {item.question}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-1 print:hidden">
                    {isOpen ? 'Hide' : 'Reveal'}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-3.5 pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 space-y-2 text-xs sm:text-sm text-[#243944] dark:text-[#D5E1E7] leading-relaxed">
                    <p>{item.answer}</p>
                    {item.examinerTip && (
                      <p className="text-[11px] font-medium text-[#7A4B06] dark:text-[#FDE68A] bg-[#FFFBEB] dark:bg-[#3A2807]/50 rounded-lg px-2.5 py-1.5">
                        <strong>Examiner Tip:</strong> {item.examinerTip}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
