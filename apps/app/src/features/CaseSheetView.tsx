import React from 'react';
import { composeCaseSheet } from '@casequill/composer';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { CheckCircle2, Printer, Share2 } from 'lucide-react';

export interface CaseSheetViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  compact?: boolean;
  onMarkReady?: () => void;
  onPrintCaseSheet?: () => void;
  onOpenExport?: () => void;
}

export const CaseSheetView: React.FC<CaseSheetViewProps> = ({
  record,
  template,
  compact = false,
  onMarkReady,
  onPrintCaseSheet,
  onOpenExport,
}) => {
  const sheet = composeCaseSheet(record, template);

  return (
    <article
      data-testid={compact ? 'live-case-sheet-preview' : 'case-sheet-document'}
      className={`rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] flex flex-col gap-5 ${
        compact ? 'p-4' : 'p-5 sm:p-7'
      }`}
    >
      {/* Document Header */}
      <div className="border-b border-[#DFE7E7] dark:border-[#263B46] pb-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            {sheet.departmentName} • {sheet.templateName} (v{sheet.templateVersion})
          </span>
          <span className="font-mono-code text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
            {sheet.caseRef}
          </span>
        </div>

        {sheet.isSyntheticSample && (
          <div className="inline-block self-start px-2.5 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-xs font-semibold">
            SYNTHETIC — NOT A REAL PATIENT
          </div>
        )}

        <h2
          className={`font-headline font-bold text-[#172B36] dark:text-[#E2ECEF] ${
            compact ? 'text-base' : 'text-xl sm:text-2xl'
          }`}
        >
          {sheet.title}
        </h2>

        <p className="text-xs text-[#6B4208] dark:text-[#F0B865]">{sheet.reviewNotice}</p>
      </div>

      {/* Deterministic Sections */}
      <div className="flex flex-col gap-5">
        {sheet.sections.map((section) => (
          <section key={section.sectionId} className="flex flex-col gap-2">
            <h3 className="font-headline text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0] border-b border-[#DFE7E7]/70 dark:border-[#263B46] pb-1">
              {section.title}
            </h3>
            <dl className="flex flex-col gap-2">
              {section.lines.map((line) => (
                <div
                  key={line.fieldId}
                  className="grid grid-cols-1 sm:grid-cols-[minmax(160px,0.382fr)_minmax(0,0.618fr)] gap-1 sm:gap-4 text-sm"
                >
                  <dt className="font-medium text-[#526571] dark:text-[#A3B4BE]">{line.label}</dt>
                  <dd
                    className={
                      line.isGap
                        ? 'italic text-[#526571] dark:text-[#8E9FA8]'
                        : line.factState === 'negative'
                          ? 'text-[#0E4B3B] dark:text-[#7DD7BB] font-medium'
                          : 'text-[#172B36] dark:text-[#E2ECEF]'
                    }
                  >
                    {line.renderedText}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      {/* Deterministic Footer & Actions */}
      <div className="pt-4 border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-col gap-3">
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{sheet.disclaimer}</p>

        {!compact && (
          <div className="flex flex-wrap items-center gap-2.5">
            {!record.isSyntheticSample && onMarkReady && (
              <button
                type="button"
                onClick={onMarkReady}
                className={`min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  record.status === 'ready'
                    ? 'bg-[#E7F4EC] dark:bg-[#0E4B3B]/45 border-[#23856D] text-[#0E4B3B] dark:text-[#C8F5E6]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{record.status === 'ready' ? 'Marked Ready' : 'Mark case ready'}</span>
              </button>
            )}

            {onPrintCaseSheet && (
              <button
                type="button"
                onClick={onPrintCaseSheet}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-2 hover:border-[#0F6B66]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Case Sheet</span>
              </button>
            )}

            {onOpenExport && (
              <button
                type="button"
                onClick={onOpenExport}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#084E4A]"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Copy / Export</span>
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
