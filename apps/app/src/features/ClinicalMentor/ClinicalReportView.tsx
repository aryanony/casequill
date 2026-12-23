import React, { useMemo, useState } from 'react';
import {
  CLINICAL_EXPORT_FORMATS,
  SUMMARY_PARAGRAPH_TYPES,
  buildClinicalExportArtifact,
  formatTriageLabel,
  resolveSummaryParagraphs,
  type ClinicalDepartmentPathway,
  type ClinicalExportFormat,
  type ClinicalIntake,
  type ClinicalReportResponse,
  type SummaryParagraphKey,
} from '@casequill/config';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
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

const LIKELIHOOD_BADGE: Record<'high' | 'moderate' | 'low', string> = {
  high: 'bg-[#FCEDEA] dark:bg-[#4A1C19]/80 text-[#9B2C2C] dark:text-[#FECACA] border-[#E5A39D]',
  moderate: 'bg-[#FEF3DC] dark:bg-[#3A2807]/80 text-[#8A4B08] dark:text-[#FDE68A] border-[#E6C07B]',
  low: 'bg-[#F1F5F6] dark:bg-[#13222A] text-[#526571] dark:text-[#A3B4BE] border-[#D4DFE2]',
};

const TRIAGE_BADGE: Record<
  NonNullable<ClinicalReportResponse['triageDisposition']>,
  { cls: string; short: string }
> = {
  emergency_casualty: {
    cls: 'bg-[#DC2626] text-white border-[#FCA5A5]/40',
    short: 'Emergency / Casualty',
  },
  same_day_urgent: {
    cls: 'bg-[#D97706] text-white border-[#FDE68A]/40',
    short: 'Same-Day Urgent',
  },
  routine_opd: {
    cls: 'bg-white/20 text-white border-white/30',
    short: 'Routine OPD',
  },
};

function triggerBlobDownload(filename: string, mimeType: string, content: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ClinicalReportView: React.FC<ClinicalReportViewProps> = ({
  department,
  intake,
  report,
  onAskMoreQuestions,
  onNewCase,
}) => {
  const initialSummaries = useMemo(
    () => resolveSummaryParagraphs(department.name, intake, report),
    [department.name, intake, report],
  );

  const [hopiText, setHopiText] = useState(report.hopi);
  const [summaries, setSummaries] = useState<Record<SummaryParagraphKey, string>>(initialSummaries);
  const [activeSummaryKey, setActiveSummaryKey] = useState<SummaryParagraphKey>('wardPresentation');
  const [selectedPrimaryExport, setSelectedPrimaryExport] = useState<'pdf' | 'doc'>('pdf');
  const [showAdvancedSummaryStyles, setShowAdvancedSummaryStyles] = useState(false);
  const [advancedExportOpen, setAdvancedExportOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadedFmt, setDownloadedFmt] = useState<ClinicalExportFormat | null>(null);

  const [activeVivaCategory, setActiveVivaCategory] = useState<string>('All');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  const activeSummaryMeta =
    SUMMARY_PARAGRAPH_TYPES.find((m) => m.key === activeSummaryKey) ?? SUMMARY_PARAGRAPH_TYPES[0];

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

  const handleDownloadFormat = (format: ClinicalExportFormat) => {
    const artifact = buildClinicalExportArtifact({
      format,
      deptName: department.name,
      intake,
      report: {
        ...report,
        hopi: hopiText,
        caseSummary: summaries.wardPresentation,
      },
      summaries,
    });
    triggerBlobDownload(artifact.filename, artifact.mimeType, artifact.content);
    setDownloadedFmt(format);
    window.setTimeout(() => setDownloadedFmt(null), 2000);
  };

  const allSummariesText = useMemo(() => {
    return SUMMARY_PARAGRAPH_TYPES.map(
      (meta) => `${meta.label.toUpperCase()} (${meta.audience})\n${summaries[meta.key]}`,
    ).join('\n\n');
  }, [summaries]);

  const fullMarkdown = useMemo(() => {
    return buildClinicalExportArtifact({
      format: 'md',
      deptName: department.name,
      intake,
      report: {
        ...report,
        hopi: hopiText,
        caseSummary: summaries.wardPresentation,
      },
      summaries,
    }).content;
  }, [department.name, intake, report, hopiText, summaries]);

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

  const safetyBanner = report.urgentSafetyBanner?.active ? report.urgentSafetyBanner : null;
  const triageMeta = report.triageDisposition ? TRIAGE_BADGE[report.triageDisposition] : null;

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
            onClick={() => window.print()}
            data-testid="report-top-pdf-btn"
            className="h-9 px-3.5 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#112028] text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export PDF</span>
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

      {/* SECTION 1 — Single-Line Clinical Diagnosis + ICD-11 Hint + Triage Disposition */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0F6B66] via-[#0D5F5B] to-[#124D6B] text-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C6F6EE]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Section 1 · Provisional AI Clinical Diagnosis</span>
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {triageMeta && report.triageDisposition && (
              <span
                data-testid="report-triage-badge"
                className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${triageMeta.cls}`}
                title={formatTriageLabel(report.triageDisposition)}
              >
                {triageMeta.short}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-lg bg-white/15 text-[11px] font-semibold text-white">
              {report.diagnosisBasisLabel}
            </span>
          </div>
        </div>

        <h1
          data-testid="report-single-line-diagnosis"
          className="font-headline text-xl sm:text-2xl font-bold leading-snug"
        >
          {report.singleLineDiagnosis}
        </h1>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D6F4EF]">
          <span>
            {department.name}
            {intake.postingUnit ? ` · ${intake.postingUnit}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {intake.complaints.join(', ')}
            {intake.duration ? ` (${intake.duration})` : ''}
          </span>
          {report.icd11Hint && (
            <>
              <span aria-hidden="true">·</span>
              <span
                data-testid="report-icd11-hint"
                className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-white/15 text-white"
              >
                ICD-11 Hint: {report.icd11Hint}
              </span>
            </>
          )}
        </div>

        {report.triageRationale && (
          <p className="text-xs text-[#D6F4EF]/95 pt-1 border-t border-white/15">
            <strong>Disposition note:</strong> {report.triageRationale}
          </p>
        )}
      </section>

      {/* SECTION 2 — Editable HOPI */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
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
            <span>{copiedKey === 'hopi' ? 'Copied' : 'Copy HOPI'}</span>
          </button>
        </div>
        <textarea
          aria-label="Editable History of Presenting Illness"
          rows={6}
          value={hopiText}
          onChange={(e) => setHopiText(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FBFDFD] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/30"
        />
      </section>

      {/* SECTION 3 — Multi-Style Paragraph Summary Studio (5 Export Types) */}
      <section
        data-testid="report-summary-studio"
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Section 3 · Case Summary Paragraph
              </div>
              <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Export-Ready Summary
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap print:hidden">
            <button
              type="button"
              onClick={() => void copyText('active-summary', summaries[activeSummaryKey])}
              data-testid="summary-copy-active-btn"
              className="h-8 px-2.5 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-[11px] font-bold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'active-summary' ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedKey === 'active-summary' ? 'Copied!' : 'Copy Summary'}</span>
            </button>
          </div>
        </div>

        {/* Default clean style selector (Ward + OPD) with toggle for more styles */}
        <div
          role="tablist"
          aria-label="Summary paragraph styles"
          className="flex items-center gap-1.5 flex-wrap print:hidden"
        >
          {(showAdvancedSummaryStyles
            ? SUMMARY_PARAGRAPH_TYPES
            : SUMMARY_PARAGRAPH_TYPES.filter(
                (m) => m.key === 'wardPresentation' || m.key === 'opdCrisp',
              )
          ).map((meta) => {
            const active = meta.key === activeSummaryKey;
            return (
              <button
                key={meta.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`summary-tab-${meta.key}`}
                onClick={() => setActiveSummaryKey(meta.key)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                    : 'bg-[#F4F7F7] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                {meta.shortLabel}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowAdvancedSummaryStyles((v) => !v)}
            data-testid="toggle-more-summary-styles-btn"
            className="h-8 px-2.5 rounded-lg text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/40 cursor-pointer"
          >
            <span>{showAdvancedSummaryStyles ? 'Fewer styles' : '+3 more styles'}</span>
            {showAdvancedSummaryStyles ? (
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
            <span className="font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {activeSummaryMeta.label} ·{' '}
              <span className="font-medium text-[#0F6B66] dark:text-[#72C8C0]">
                {activeSummaryMeta.audience}
              </span>
            </span>
            <span className="text-[#526571] dark:text-[#A3B4BE]">{activeSummaryMeta.description}</span>
          </div>
          <textarea
            aria-label={`Editable ${activeSummaryMeta.label}`}
            data-testid="active-summary-textarea"
            rows={5}
            value={summaries[activeSummaryKey]}
            onChange={(e) =>
              setSummaries((prev) => ({ ...prev, [activeSummaryKey]: e.target.value }))
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FBFDFD] dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/30"
          />
        </div>
      </section>

      {/* SECTION 4 — Focused Clinical Reasoning + Structured Differential Matrix + Criteria Check */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              Section 4
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Focused Clinical Reasoning &amp; Differential Matrix
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
          {report.clinicalReasoning.whyMostProbable}
        </p>

        {/* Ranked Differential Diagnosis Matrix */}
        {report.differentialMatrix && report.differentialMatrix.length > 0 && (
          <div className="space-y-2.5" data-testid="report-differential-matrix">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#084E4A] dark:text-[#72C8C0]">
              Ranked Differential Diagnosis Matrix
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.differentialMatrix.map((diff) => (
                <article
                  key={diff.diagnosis}
                  className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F8FAFA] dark:bg-[#0B171D] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-[#172B36] dark:text-[#E2ECEF] text-sm">
                      {diff.diagnosis}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase shrink-0 ${LIKELIHOOD_BADGE[diff.likelihood]}`}
                    >
                      {diff.likelihood}
                    </span>
                  </div>
                  {diff.supportingClues.length > 0 && (
                    <p className="text-[#234A45] dark:text-[#BCEBE5]">
                      <strong>For:</strong> {diff.supportingClues.join(' · ')}
                    </p>
                  )}
                  {diff.againstClues.length > 0 && (
                    <p className="text-[#526571] dark:text-[#A3B4BE]">
                      <strong>Against:</strong> {diff.againstClues.join(' · ')}
                    </p>
                  )}
                  <p className="text-[11px] bg-white dark:bg-[#112028] border border-[#DFE7E7]/80 dark:border-[#263B46] rounded-lg px-2.5 py-1.5 text-[#1E4768] dark:text-[#D6EBFA]">
                    <strong>Next differentiator:</strong> {diff.keyNextDifferentiator}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Diagnostic Criteria Check */}
        {report.diagnosticCriteriaCheck && (
          <div
            data-testid="report-diagnostic-criteria"
            className="rounded-xl border border-[#0F6B66]/25 bg-[#F2FAF9] dark:bg-[#092927]/55 p-3.5 space-y-2.5 text-xs"
          >
            <div className="flex items-center gap-2 font-bold text-[#084E4A] dark:text-[#72C8C0]">
              <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Evidence Framework Check: {report.diagnosticCriteriaCheck.frameworkName}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="font-bold text-[#084E4A] dark:text-[#D2F2EE] mb-1">
                  History Criteria Met
                </div>
                <ul className="space-y-1 text-[#234A45] dark:text-[#BCEBE5]">
                  {report.diagnosticCriteriaCheck.historyCriteriaMet.length > 0 ? (
                    report.diagnosticCriteriaCheck.historyCriteriaMet.map((c) => (
                      <li key={c} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F6B66] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{c}</span>
                      </li>
                    ))
                  ) : (
                    <li>• Insufficient history elicited to score criteria yet</li>
                  )}
                </ul>
              </div>
              <div>
                <div className="font-bold text-[#526571] dark:text-[#CBD7DD] mb-1">
                  Pending Exam / Lab Criteria
                </div>
                <ul className="space-y-1 text-[#526571] dark:text-[#A3B4BE]">
                  {report.diagnosticCriteriaCheck.pendingExamOrLabCriteria.length > 0 ? (
                    report.diagnosticCriteriaCheck.pendingExamOrLabCriteria.map((c) => (
                      <li key={c}>◦ {c}</li>
                    ))
                  ) : (
                    <li>◦ Bedside examination confirmation still required</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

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

        {/* Educational Management & Return Precautions */}
        {report.managementPrinciples && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
            <div className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1.5">
              <h3 className="font-bold text-[#084E4A] dark:text-[#72C8C0]">
                Initial Bedside Priorities (Edu.)
              </h3>
              <ul className="space-y-1 text-[#364954] dark:text-[#CBD7DD]">
                {report.managementPrinciples.initialPriorities.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1.5">
              <h3 className="font-bold text-[#172B36] dark:text-[#E2ECEF]">Counselling Points</h3>
              <ul className="space-y-1 text-[#364954] dark:text-[#CBD7DD]">
                {report.managementPrinciples.counsellingPoints.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#FFF5F5] dark:bg-[#4A1C19]/35 border border-[#DC2626]/25 p-3 space-y-1.5">
              <h3 className="font-bold text-[#9B2C2C] dark:text-[#FECACA]">
                Red-Flag Return Precautions
              </h3>
              <ul className="space-y-1 text-[#7A1E18] dark:text-[#FECACA]/90">
                {report.managementPrinciples.redFlagReturnPrecautions.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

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

      {/* EXPORT STUDIO — Default PDF (selected) & DOC only; rare formats inside Advanced */}
      <section
        data-testid="report-export-studio"
        aria-label="Download clinical report"
        className="rounded-2xl bg-[#F4F8F8] dark:bg-[#0D1A21] border border-[#CBD6D8] dark:border-[#263B46] p-4 sm:p-5 space-y-3.5 print:hidden"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              Export Report
            </div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Choose format to save or print
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
            PDF selected by default
          </span>
        </div>

        {/* Clean Default: Only PDF & DOC */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="grid grid-cols-2 gap-2 flex-1" role="radiogroup" aria-label="Primary export format">
            <button
              type="button"
              role="radio"
              aria-checked={selectedPrimaryExport === 'pdf'}
              data-testid="export-select-pdf"
              onClick={() => setSelectedPrimaryExport('pdf')}
              className={`cq-press rounded-xl border p-3 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                selectedPrimaryExport === 'pdf'
                  ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A]/55 ring-1 ring-[#0F6B66]/25'
                  : 'border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028]'
              }`}
            >
              <Printer className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">PDF (Default)</div>
                <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE] truncate">Clean A4 print / save</div>
              </div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={selectedPrimaryExport === 'doc'}
              data-testid="export-select-doc"
              onClick={() => setSelectedPrimaryExport('doc')}
              className={`cq-press rounded-xl border p-3 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                selectedPrimaryExport === 'doc'
                  ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A]/55 ring-1 ring-[#0F6B66]/25'
                  : 'border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028]'
              }`}
            >
              <FileText className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">Word (.doc)</div>
                <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE] truncate">Editable document</div>
              </div>
            </button>
          </div>

          <button
            type="button"
            data-testid="export-primary-action-btn"
            onClick={() => {
              if (selectedPrimaryExport === 'pdf') window.print();
              else handleDownloadFormat('doc');
            }}
            className="cq-press h-11 px-5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            {selectedPrimaryExport === 'pdf' ? (
              <>
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Save / Print PDF</span>
              </>
            ) : downloadedFmt === 'doc' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>DOC Downloaded!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download .DOC</span>
              </>
            )}
          </button>
        </div>

        {/* Collapsible Advanced Options (rare formats & bulk copy) */}
        <div className="pt-1 border-t border-[#DFE7E7]/80 dark:border-[#263B46]/80">
          <button
            type="button"
            aria-expanded={advancedExportOpen}
            data-testid="export-toggle-advanced-btn"
            onClick={() => setAdvancedExportOpen((v) => !v)}
            className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer py-1"
          >
            {advancedExportOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Advanced export options (TXT, MD, HTML, JSON, CSV &amp; bulk copy)</span>
          </button>

          {advancedExportOpen && (
            <div data-testid="export-advanced-panel" className="pt-3 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {CLINICAL_EXPORT_FORMATS.filter((m) => m.format !== 'doc').map((meta) => {
                  const done = downloadedFmt === meta.format;
                  return (
                    <button
                      key={meta.format}
                      type="button"
                      data-testid={`export-btn-${meta.format}`}
                      onClick={() => handleDownloadFormat(meta.format)}
                      className="cq-press rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] hover:border-[#0F6B66] p-2.5 text-left flex flex-col gap-0.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-code text-[11px] font-extrabold text-[#0F6B66] dark:text-[#72C8C0] uppercase">
                          .{meta.extension}
                        </span>
                        {done ? (
                          <Check className="w-3 h-3 text-[#0F6B66]" aria-hidden="true" />
                        ) : (
                          <Download className="w-3 h-3 text-[#526571]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {done ? 'Downloaded!' : meta.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('all-summaries', allSummariesText)}
                  className="h-8 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'all-summaries' ? (
                    <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedKey === 'all-summaries' ? 'Copied All 5!' : 'Copy All 5 Summary Styles'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void copyText('full', fullMarkdown)}
                  data-testid="report-copy-full-btn"
                  className="h-8 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#364954] dark:text-[#CBD7DD] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'full' ? (
                    <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedKey === 'full' ? 'Copied!' : 'Copy Full Report (Markdown)'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
