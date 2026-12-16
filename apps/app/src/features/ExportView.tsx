import React from 'react';
import {
  formatCaseSheetPlainText,
  formatISBARPlainText,
  formatWhatsAppText,
} from '@casequill/composer';
import { scanForLikelyIdentifiers } from '@casequill/domain';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { Copy, FileText, MessageSquareText, Printer, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface ExportViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onRequestDeIdCopy: (actionTitle: string, text: string) => void;
  onPrintCaseSheet: () => void;
  onPrintCueCard: () => void;
}

export const ExportView: React.FC<ExportViewProps> = ({
  record,
  template,
  onRequestDeIdCopy,
  onPrintCaseSheet,
  onPrintCueCard,
}) => {
  const plainText = formatCaseSheetPlainText(record, template);
  const whatsAppText = formatWhatsAppText(record, template);
  const isbarText = formatISBARPlainText(record, template);
  const scan = scanForLikelyIdentifiers(plainText);

  return (
    <div
      data-testid="export-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-6"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
          Export &amp; Copy Centre
        </p>
        <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
          De-identified text copy &amp; clean A4 print
        </h2>
        <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
          Every copy action requires explicit de-identification confirmation. CaseQuill copies text
          to your clipboard only and never sends messages automatically.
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
          <div className="text-xs sm:text-sm text-[#7A2822] dark:text-[#FCEDEA] space-y-1">
            <p className="font-semibold">
              Possible direct identifier detected ({scan.warnings.length} pattern
              {scan.warnings.length === 1 ? '' : 's'})
            </p>
            <p className="text-xs opacity-95">
              CaseQuill never silently edits your text. Review and remove identifying details in
              Capture before copying or printing.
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
          <div>
            <p className="font-semibold">No obvious identifier pattern detected by local check</p>
            <p className="text-xs opacity-90 mt-0.5">{scan.limitationNotice}</p>
          </div>
        </div>
      )}

      {/* Copy Actions (Gated by Mandatory De-ID Modal) */}
      <section aria-label="Copy formatted text" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          Copy to Clipboard (De-ID confirmation required)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onRequestDeIdCopy('Plain-Text Case Sheet', plainText)}
            data-testid="export-copy-plain-btn"
            className="min-h-[88px] p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between text-[#0F6B66] dark:text-[#72C8C0]">
              <FileText className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Plain-text Case Sheet
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Clean sections &amp; explicit gap states
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onRequestDeIdCopy('WhatsApp-Formatted Note', whatsAppText)}
            data-testid="export-copy-whatsapp-btn"
            className="min-h-[88px] p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between text-[#0F6B66] dark:text-[#72C8C0]">
              <MessageSquareText className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                WhatsApp-formatted copy
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Bold headers &amp; bulleted findings — copy only
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onRequestDeIdCopy('ISBAR Handover', isbarText)}
            data-testid="export-copy-isbar-btn"
            className="min-h-[88px] p-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between text-[#0F6B66] dark:text-[#72C8C0]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <Copy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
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

      {/* Print Actions */}
      <section aria-label="Print clinical documents" className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
          Clean Browser Print (A4)
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPrintCaseSheet}
            data-testid="export-print-sheet-btn"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#084E4A]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Full Case Sheet</span>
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
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
          Print rules automatically hide app navigation, buttons, and toolbars so only the clinical
          document prints cleanly on A4 paper.
        </p>
      </section>
    </div>
  );
};
