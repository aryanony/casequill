import React, { useMemo, useState } from 'react';
import {
  buildSafeExportFilename,
  composeNarrativeParagraph,
  extractPatientBasics,
  formatCaseSheetCsv,
  formatCaseSheetDoc,
  formatCaseSheetJson,
  formatCaseSheetMarkdown,
  formatCaseSheetPrintHtml,
  formatISBARPlainText,
  formatReportPlainText,
  formatWhatsAppText,
  getAvailableReportProfiles,
  type NarrativeOutputStyleId,
  type ReportRenderOptions,
} from '@casequill/composer';
import { scanForLikelyIdentifiers } from '@casequill/domain';
import type { LocalCaseRecord, ReportProfileId, TemplateDefinition } from '@casequill/schemas';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  MessageSquareText,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export interface ExportViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onRequestDeIdCopy: (actionTitle: string, text: string) => void;
  onPrintCaseSheet: () => void;
  onPrintCueCard: () => void;
}

type OutputChoiceId = NarrativeOutputStyleId | ReportProfileId;

interface OutputChoiceMeta {
  id: OutputChoiceId;
  label: string;
  audience: string;
  description: string;
  kind: 'narrative' | 'structured';
}

const PRIMARY_OUTPUT_CHOICES: OutputChoiceMeta[] = [
  {
    id: 'ward_presentation',
    label: 'Ward Presentation Paragraph',
    audience: 'MBBS / Rounds / Viva',
    description: 'Continuous bedside paragraph ready for professor rounds and case presentation.',
    kind: 'narrative',
  },
  {
    id: 'full_case_sheet',
    label: 'Full Case Sheet',
    audience: 'College / Hospital Chart',
    description: 'Complete structured case record arranged by standard department sections.',
    kind: 'structured',
  },
  {
    id: 'opd_crisp',
    label: 'OPD / Intern Crisp Note',
    audience: 'Interns / Residents',
    description: 'Tight single-paragraph summary of key complaints, positives, negatives & plan.',
    kind: 'narrative',
  },
  {
    id: 'isbar_handover',
    label: 'ISBAR Handover',
    audience: 'Doctors / Shift Duty',
    description: 'Source-only Identify–Situation–Background–Assessment–Request format.',
    kind: 'structured',
  },
];

const EXTRA_NARRATIVE_CHOICES: OutputChoiceMeta[] = [
  {
    id: 'discharge_referral',
    label: 'Discharge / Referral Summary',
    audience: 'Hospital / Referral',
    description: 'Multi-paragraph formal referral or discharge summary from entered facts.',
    kind: 'narrative',
  },
];

function triggerBlobDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ExportView: React.FC<ExportViewProps> = ({
  record,
  template,
  onRequestDeIdCopy,
  onPrintCaseSheet,
  onPrintCueCard,
}) => {
  const profiles = useMemo(() => getAvailableReportProfiles(template), [template]);
  const patientBasics = useMemo(() => extractPatientBasics(record), [record]);

  const [selectedChoice, setSelectedChoice] = useState<OutputChoiceId>('ward_presentation');
  const [showMoreStyles, setShowMoreStyles] = useState(false);
  const [showAdvancedExport, setShowAdvancedExport] = useState(false);
  const [defaultFormat, setDefaultFormat] = useState<'pdf' | 'doc'>('pdf');
  const [includeEmptyOptional, setIncludeEmptyOptional] = useState(false);
  const [includeFactStateLabels, setIncludeFactStateLabels] = useState(true);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter'>('A4');
  const [lastExportNotice, setLastExportNotice] = useState<string | null>(null);
  const [editedNarratives, setEditedNarratives] = useState<Partial<Record<NarrativeOutputStyleId, string>>>({});

  const isNarrative =
    selectedChoice === 'ward_presentation' ||
    selectedChoice === 'opd_crisp' ||
    selectedChoice === 'discharge_referral';

  const activeProfileId: ReportProfileId = isNarrative
    ? 'full_case_sheet'
    : (selectedChoice as ReportProfileId);

  const renderOptions: ReportRenderOptions = useMemo(
    () => ({
      profileId: activeProfileId,
      includeEmptyOptional,
      includeFactStateLabels,
      includeHeaderFooter: true,
      pageSize,
    }),
    [activeProfileId, includeEmptyOptional, includeFactStateLabels, pageSize],
  );

  const generatedNarrative = useMemo(() => {
    if (!isNarrative) return '';
    return composeNarrativeParagraph(record, template, selectedChoice as NarrativeOutputStyleId);
  }, [isNarrative, record, template, selectedChoice]);

  const activeNarrativeText = isNarrative
    ? editedNarratives[selectedChoice as NarrativeOutputStyleId] ?? generatedNarrative
    : '';

  const structuredPlainText = useMemo(
    () => formatReportPlainText(record, template, renderOptions),
    [record, template, renderOptions],
  );

  const activeOutputText = isNarrative ? activeNarrativeText : structuredPlainText;
  const whatsAppText = useMemo(() => formatWhatsAppText(record, template), [record, template]);
  const isbarText = useMemo(() => formatISBARPlainText(record, template), [record, template]);
  const scan = useMemo(() => scanForLikelyIdentifiers(activeOutputText), [activeOutputText]);

  const extraChoices = useMemo<OutputChoiceMeta[]>(() => {
    const profileExtras = profiles
      .filter((p) => p.id !== 'full_case_sheet' && p.id !== 'isbar_handover')
      .map((p) => ({
        id: p.id as OutputChoiceId,
        label: p.label,
        audience: 'Structured',
        description: p.description,
        kind: 'structured' as const,
      }));
    return [...EXTRA_NARRATIVE_CHOICES, ...profileExtras];
  }, [profiles]);

  const allChoices = [...PRIMARY_OUTPUT_CHOICES, ...extraChoices];
  const activeMeta = allChoices.find((c) => c.id === selectedChoice) ?? PRIMARY_OUTPUT_CHOICES[0];

  const handleDownload = (ext: 'doc' | 'txt' | 'md' | 'json' | 'csv' | 'html') => {
    const filename = buildSafeExportFilename(record.caseRef, selectedChoice, ext);
    if (ext === 'doc') {
      triggerBlobDownload(
        filename,
        formatCaseSheetDoc(record, template, renderOptions, isNarrative ? activeNarrativeText : undefined),
        'application/msword;charset=utf-8',
      );
    } else if (ext === 'txt') {
      triggerBlobDownload(filename, activeOutputText, 'text/plain;charset=utf-8');
    } else if (ext === 'md') {
      triggerBlobDownload(
        filename,
        isNarrative ? `# ${activeMeta.label}\n\n${activeNarrativeText}` : formatCaseSheetMarkdown(record, template, renderOptions),
        'text/markdown;charset=utf-8',
      );
    } else if (ext === 'json') {
      triggerBlobDownload(
        filename,
        formatCaseSheetJson(record, template, renderOptions),
        'application/json;charset=utf-8',
      );
    } else if (ext === 'csv') {
      triggerBlobDownload(
        filename,
        formatCaseSheetCsv(record, template, renderOptions),
        'text/csv;charset=utf-8',
      );
    } else if (ext === 'html') {
      triggerBlobDownload(
        filename,
        formatCaseSheetPrintHtml(record, template, renderOptions),
        'text/html;charset=utf-8',
      );
    }
    setLastExportNotice(`Downloaded ${filename}`);
  };

  const handlePrimaryExport = () => {
    if (defaultFormat === 'doc') {
      handleDownload('doc');
    } else {
      onPrintCaseSheet();
    }
  };

  return (
    <div
      data-testid="export-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0 max-w-prose">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            Output &amp; Export Studio · {template.departmentName}
          </p>
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Choose your summary style &amp; export format
          </h2>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Built strictly from the details you entered — ready for college rounds, hospital charts,
            intern handovers, and MBBS exams.
          </p>
          {patientBasics.formattedLine && (
            <p className="text-xs font-medium text-[#084E4A] dark:text-[#A6E3DC] pt-1">
              Patient: {patientBasics.formattedLine}
            </p>
          )}
        </div>
      </div>

      {/* Subtle Identifier Privacy Reminder */}
      {scan.hasLikelyIdentifiers ? (
        <div
          role="alert"
          data-testid="export-identifier-banner"
          className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/40 px-4 py-3 flex items-start gap-3"
        >
          <ShieldAlert className="w-4 h-4 text-[#B64A42] dark:text-[#F29D96] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0 text-xs text-[#7A2822] dark:text-[#FCEDEA] space-y-0.5">
            <p className="font-semibold">
              Privacy check: possible identifier detected ({scan.warnings.map((w) => w.label).join(', ')}).
            </p>
            <p className="opacity-90">
              Use patient initials if sharing outside your hospital or college logbook.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#E7F4EC] dark:bg-[#0E4B3B]/35 border border-[#23856D]/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#0E4B3B] dark:text-[#C8F5E6]">
          <ShieldCheck className="w-4 h-4 text-[#23856D] dark:text-[#7DD7BB] shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            No obvious personal ID pattern detected. Always verify before sharing.
          </span>
        </div>
      )}

      {/* Step 1 — Choose Output Purpose / Summary Style */}
      <section aria-label="Output purpose and summary type" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
            1. What type of output do you need?
          </h3>
          <button
            type="button"
            data-testid="toggle-more-output-styles"
            aria-expanded={showMoreStyles}
            onClick={() => setShowMoreStyles((v) => !v)}
            className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>{showMoreStyles ? 'Fewer styles' : `+${extraChoices.length} more medical styles`}</span>
            {showMoreStyles ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-stretch">
          {(showMoreStyles ? allChoices : PRIMARY_OUTPUT_CHOICES).map((opt) => {
            const active = opt.id === selectedChoice;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`export-profile-${opt.id}`}
                aria-pressed={active}
                onClick={() => setSelectedChoice(opt.id)}
                className={`text-left p-3 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer ${
                  active
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#72C8C0] shadow-xs'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                <div className="font-headline text-xs sm:text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                  {opt.label}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                  {opt.audience}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                  {opt.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2 — Live Output Preview (Editable for paragraph styles) */}
      <section aria-label="Live report preview" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
            2. Preview — {activeMeta.label}
          </h3>
          <div className="flex items-center gap-2">
            {lastExportNotice && (
              <span
                role="status"
                data-testid="export-download-notice"
                className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
              >
                {lastExportNotice}
              </span>
            )}
            <button
              type="button"
              onClick={() => onRequestDeIdCopy(activeMeta.label, activeOutputText)}
              data-testid="export-copy-plain-btn"
              className="h-8 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              <span>Copy</span>
            </button>
          </div>
        </div>

        {isNarrative ? (
          <textarea
            data-testid="export-live-preview"
            aria-label={`Editable ${activeMeta.label}`}
            rows={7}
            value={activeNarrativeText}
            onChange={(e) =>
              setEditedNarratives((prev) => ({
                ...prev,
                [selectedChoice as NarrativeOutputStyleId]: e.target.value,
              }))
            }
            className="w-full rounded-xl bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 text-xs sm:text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66] resize-y"
          />
        ) : (
          <pre
            data-testid="export-live-preview"
            className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 font-mono-code text-xs leading-relaxed text-[#172B36] dark:text-[#E2ECEF]"
          >
            {structuredPlainText}
          </pre>
        )}
      </section>

      {/* Step 3 — Minimal Default Export (PDF Default + Word .doc; rare formats inside Advanced) */}
      <section aria-label="Export file format" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          3. Export File Format
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          <button
            type="button"
            onClick={() => setDefaultFormat('pdf')}
            aria-pressed={defaultFormat === 'pdf'}
            data-testid="export-format-pdf-choice"
            className={`cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl border text-left flex flex-col justify-between gap-2 shadow-xs cursor-pointer ${
              defaultFormat === 'pdf'
                ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#72C8C0]'
                : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
            }`}
          >
            <div className="flex items-center justify-between w-full text-[#0F6B66] dark:text-[#72C8C0]">
              <Printer className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wide">Default</span>
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                PDF Document
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Best for print, viva &amp; logbook ({pageSize})
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setDefaultFormat('doc')}
            aria-pressed={defaultFormat === 'doc'}
            data-testid="export-format-doc-choice"
            className={`cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl border text-left flex flex-col justify-between gap-2 shadow-xs cursor-pointer ${
              defaultFormat === 'doc'
                ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#72C8C0]'
                : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
            }`}
          >
            <div className="flex items-center justify-between w-full text-[#0F6B66] dark:text-[#72C8C0]">
              <FileText className="w-5 h-5" aria-hidden="true" />
              <Download className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Word (.doc)
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Opens directly in MS Word &amp; Google Docs
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePrimaryExport}
            data-testid="export-print-sheet-btn"
            className="cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-left flex flex-col justify-between gap-2 shadow-xs hover:bg-[#0B534F] cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <Download className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wide opacity-90">
                {defaultFormat.toUpperCase()}
              </span>
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-bold">
                Export as {defaultFormat === 'doc' ? 'Word (.doc)' : 'PDF / Print'}
              </div>
              <div className="text-xs opacity-90">
                {activeMeta.label}
              </div>
            </div>
          </button>
        </div>

        {/* Collapsible Advanced Export Options */}
        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white/75 dark:bg-[#112028]/75 overflow-hidden">
          <button
            type="button"
            data-testid="toggle-advanced-export-btn"
            aria-expanded={showAdvancedExport}
            onClick={() => setShowAdvancedExport((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
          >
            <span>Advanced export options (.txt, .md, .html, .csv, .json, WhatsApp, layout)</span>
            {showAdvancedExport ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showAdvancedExport && (
            <div className="p-3.5 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#364B57] dark:text-[#A3B4BE]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEmptyOptional}
                    onChange={(e) => setIncludeEmptyOptional(e.target.checked)}
                    className="accent-[#0F6B66] w-4 h-4"
                  />
                  <span>Include blank optional fields</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFactStateLabels}
                    onChange={(e) => setIncludeFactStateLabels(e.target.checked)}
                    className="accent-[#0F6B66] w-4 h-4"
                  />
                  <span>Show status labels</span>
                </label>
                <div className="inline-flex items-center gap-1.5">
                  <span>Page size:</span>
                  {(['A4', 'Letter'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      aria-pressed={pageSize === sz}
                      onClick={() => setPageSize(sz)}
                      className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                        pageSize === sz
                          ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                          : 'bg-white dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {[
                  { ext: 'txt' as const, label: 'Plain Text', sub: '.txt', Icon: FileText },
                  { ext: 'md' as const, label: 'Markdown', sub: '.md', Icon: FileCode2 },
                  { ext: 'html' as const, label: 'Print HTML', sub: '.html', Icon: Download },
                  { ext: 'csv' as const, label: 'CSV Table', sub: '.csv', Icon: FileSpreadsheet },
                  { ext: 'json' as const, label: 'JSON Backup', sub: '.json', Icon: Code2 },
                ].map(({ ext, label, sub, Icon }) => (
                  <button
                    key={ext}
                    type="button"
                    data-testid={`export-download-${ext}-btn`}
                    onClick={() => handleDownload(ext)}
                    className="h-12 px-3 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] text-left flex items-center gap-2 cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">{label}</div>
                      <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE]">{sub}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onRequestDeIdCopy('WhatsApp-Formatted Note', whatsAppText)}
                  data-testid="export-copy-whatsapp-btn"
                  className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  <span>Copy for WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeIdCopy('ISBAR Handover', isbarText)}
                  data-testid="export-copy-isbar-btn"
                  className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  <span>Copy ISBAR</span>
                </button>
                <button
                  type="button"
                  onClick={onPrintCueCard}
                  data-testid="export-print-cue-btn"
                  className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  <span>Print 1-Page Viva Cue Card</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
