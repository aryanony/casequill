import React, { useMemo, useState } from 'react';
import {
  buildSafeExportFilename,
  formatCaseSheetCsv,
  formatCaseSheetJson,
  formatCaseSheetMarkdown,
  formatCaseSheetPrintHtml,
  formatISBARPlainText,
  formatReportPlainText,
  formatWhatsAppText,
  getAvailableReportProfiles,
  type ReportRenderOptions,
} from '@casequill/composer';
import { scanForLikelyIdentifiers } from '@casequill/domain';
import type { LocalCaseRecord, ReportProfileId, TemplateDefinition } from '@casequill/schemas';
import {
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
  const [profileId, setProfileId] = useState<ReportProfileId>(
    profiles[0]?.id ?? 'full_case_sheet',
  );
  const [includeEmptyOptional, setIncludeEmptyOptional] = useState(true);
  const [includeFactStateLabels, setIncludeFactStateLabels] = useState(true);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter'>('A4');
  const [lastExportNotice, setLastExportNotice] = useState<string | null>(null);

  const renderOptions: ReportRenderOptions = useMemo(
    () => ({
      profileId,
      includeEmptyOptional,
      includeFactStateLabels,
      includeHeaderFooter: true,
      pageSize,
    }),
    [profileId, includeEmptyOptional, includeFactStateLabels, pageSize],
  );

  const plainText = useMemo(
    () => formatReportPlainText(record, template, renderOptions),
    [record, template, renderOptions],
  );
  const whatsAppText = useMemo(() => formatWhatsAppText(record, template), [record, template]);
  const isbarText = useMemo(() => formatISBARPlainText(record, template), [record, template]);
  const scan = useMemo(() => scanForLikelyIdentifiers(plainText), [plainText]);

  const handleDownload = (ext: 'txt' | 'md' | 'json' | 'csv' | 'html') => {
    const filename = buildSafeExportFilename(record.caseRef, profileId, ext);
    if (ext === 'txt') {
      triggerBlobDownload(filename, plainText, 'text/plain;charset=utf-8');
    } else if (ext === 'md') {
      triggerBlobDownload(
        filename,
        formatCaseSheetMarkdown(record, template, renderOptions),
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

  const activeProfile = profiles.find((p) => p.id === profileId) ?? profiles[0];

  return (
    <div
      data-testid="export-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-6"
    >
      <div className="space-y-1 max-w-prose">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
          Report Preview &amp; Export Centre · {template.departmentName}
        </p>
        <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
          Generate structured reports &amp; real downloadable files
        </h2>
        <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
          Every export is generated deterministically from your saved case record without altering
          the source. Every copy action requires de-identification confirmation.
        </p>
      </div>

      {/* Live Local Identifier Check Status */}
      {scan.hasLikelyIdentifiers ? (
        <div
          role="alert"
          data-testid="export-identifier-banner"
          className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/40 p-4 flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-[#B64A42] dark:text-[#F29D96] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0 max-w-prose text-xs sm:text-sm text-[#7A2822] dark:text-[#FCEDEA] space-y-1">
            <p className="font-semibold">
              Possible direct identifier detected ({scan.warnings.length} pattern
              {scan.warnings.length === 1 ? '' : 's'})
            </p>
            <p className="text-xs opacity-95">
              CaseQuill never silently edits your text. Review and remove identifying details in
              Capture before exporting or printing.
            </p>
            <ul className="list-disc pl-5 text-xs space-y-0.5">
              {scan.warnings.map((w, idx) => (
                <li key={`${w.category}-${idx}`}>
                  <span className="font-semibold">{w.label}</span> ({w.matchedSample})
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#E7F4EC] dark:bg-[#0E4B3B]/35 border border-[#23856D]/25 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#0E4B3B] dark:text-[#C8F5E6]">
          <ShieldCheck className="w-5 h-5 text-[#23856D] dark:text-[#7DD7BB] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0 max-w-prose">
            <p className="font-semibold">No obvious identifier pattern detected by local check</p>
            <p className="text-xs opacity-90 mt-0.5">{scan.limitationNotice}</p>
          </div>
        </div>
      )}

      {/* Report Profile Selector & Render Options */}
      <section aria-label="Report profile and options" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          1. Choose Report Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {profiles.map((p) => {
            const active = p.id === profileId;
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`export-profile-${p.id}`}
                onClick={() => setProfileId(p.id)}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] dark:border-[#72C8C0]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                <div className="font-headline text-xs sm:text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                  {p.label}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">
                  {p.description}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#364B57] dark:text-[#A3B4BE]">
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
            <span>Show explicit fact-state labels</span>
          </label>
          <div className="inline-flex items-center gap-1.5">
            <span>Page size:</span>
            {(['A4', 'Letter'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                aria-pressed={pageSize === sz}
                onClick={() => setPageSize(sz)}
                className={`px-2 py-0.5 rounded border font-semibold ${
                  pageSize === sz
                    ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live Preview */}
      <section aria-label="Live report preview" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
            2. Live Preview — {activeProfile?.label}
          </h3>
          {lastExportNotice && (
            <span
              role="status"
              data-testid="export-download-notice"
              className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
            >
              {lastExportNotice}
            </span>
          )}
        </div>
        <pre
          data-testid="export-live-preview"
          className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 font-mono-code text-xs leading-relaxed text-[#172B36] dark:text-[#E2ECEF]"
        >
          {plainText}
        </pre>
      </section>

      {/* Real Downloadable File Exports */}
      <section aria-label="Download formatted files" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
            3. Download Validated Files
          </h3>
          <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Note: Native DOCX export is not enabled in this build (use Print-ready HTML or PDF Print).
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            { ext: 'txt' as const, label: 'Plain Text', sub: '.txt file', Icon: FileText },
            { ext: 'md' as const, label: 'Markdown', sub: '.md file', Icon: FileCode2 },
            { ext: 'json' as const, label: 'JSON Snapshot', sub: '.json file', Icon: Code2 },
            { ext: 'csv' as const, label: 'CSV Table', sub: '.csv file', Icon: FileSpreadsheet },
            { ext: 'html' as const, label: 'Print HTML', sub: '.html A4/Letter', Icon: Download },
          ].map(({ ext, label, sub, Icon }) => (
            <button
              key={ext}
              type="button"
              data-testid={`export-download-${ext}-btn`}
              onClick={() => handleDownload(ext)}
              className="cq-card-interactive cq-press min-h-[76px] p-3 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] dark:hover:border-[#72C8C0] text-left flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between text-[#0F6B66] dark:text-[#72C8C0]">
                <Icon className="w-4 h-4" aria-hidden="true" />
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div>
                <div className="font-headline text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                  {label}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">{sub}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Copy Actions (Gated by Mandatory De-ID Modal) */}
      <section aria-label="Copy formatted text" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          Copy to Clipboard (De-ID confirmation required)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          <button
            type="button"
            onClick={() => onRequestDeIdCopy(activeProfile?.label ?? 'Case Sheet', plainText)}
            data-testid="export-copy-plain-btn"
            className="cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2 shadow-xs"
          >
            <div className="flex items-center justify-between w-full text-[#0F6B66] dark:text-[#72C8C0]">
              <FileText className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Plain-text Case Sheet
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Active profile with explicit gap states
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onRequestDeIdCopy('WhatsApp-Formatted Note', whatsAppText)}
            data-testid="export-copy-whatsapp-btn"
            className="cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2 shadow-xs"
          >
            <div className="flex items-center justify-between w-full text-[#0F6B66] dark:text-[#72C8C0]">
              <MessageSquareText className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                WhatsApp-formatted copy
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Bold headers &amp; bullets — copy only
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onRequestDeIdCopy('ISBAR Handover', isbarText)}
            data-testid="export-copy-isbar-btn"
            className="cq-card-interactive cq-press min-h-[92px] h-full p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2 shadow-xs"
          >
            <div className="flex items-center justify-between w-full text-[#0F6B66] dark:text-[#72C8C0]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="w-full">
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                ISBAR Handover copy
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Source-only I-S-B-A-R with safety banner
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Print Actions (Save as PDF via Browser Print) */}
      <section aria-label="Print clinical documents" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          Clean Browser Print / Save as PDF ({pageSize})
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPrintCaseSheet}
            data-testid="export-print-sheet-btn"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#084E4A]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Full Case Sheet / PDF</span>
          </button>

          <button
            type="button"
            onClick={onPrintCueCard}
            data-testid="export-print-cue-btn"
            className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-2 hover:border-[#0F6B66]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print 1-Page Viva Cue Card</span>
          </button>
        </div>
      </section>
    </div>
  );
};
