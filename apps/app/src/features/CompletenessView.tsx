import React from 'react';
import { evaluateCompleteness, getFactStateLabel, type GapStateKey } from '@casequill/domain';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { ArrowRight, CheckCircle2, ClipboardCheck } from 'lucide-react';

export interface CompletenessViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onJumpToField: (sectionId: string, fieldId: string) => void;
  onToggleAcknowledged: () => void;
  onOpenCaseSheet: () => void;
}

const GAP_GROUP_ORDER: GapStateKey[] = [
  'conflicting',
  'needs_review',
  'not_examined',
  'not_asked',
  'not_available',
  'not_entered',
];

export const CompletenessView: React.FC<CompletenessViewProps> = ({
  record,
  template,
  onJumpToField,
  onToggleAcknowledged,
  onOpenCaseSheet,
}) => {
  const report = evaluateCompleteness(template, record.facts);

  return (
    <div className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-6">
      {/* Neutral Readiness Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            Neutral Readiness &amp; Missing Information Review
          </p>
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {report.resolvedFields} of {report.totalFields} fields explicitly resolved
          </h2>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
            Missing or unexamined items are listed neutrally below. CaseQuill never assumes blank
            fields are normal and never suggests diagnoses or investigations.
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-4 py-3 text-right shrink-0">
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">Open items</div>
          <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {report.unresolvedItems.length}
          </div>
        </div>
      </div>

      {/* Section Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {report.sections.map((sec) => (
          <button
            key={sec.section.id}
            type="button"
            onClick={() => onJumpToField(sec.section.id, '')}
            className="p-3.5 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col gap-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                {sec.section.shortTitle}
              </span>
              <span className="font-mono-code text-xs text-[#0F6B66] dark:text-[#72C8C0] font-semibold">
                {sec.resolvedFields}/{sec.totalFields}
              </span>
            </div>
            <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">{sec.summaryText}</span>
          </button>
        ))}
      </div>

      {/* Grouped Unresolved Items */}
      {report.unresolvedItems.length === 0 ? (
        <div className="rounded-xl bg-[#E7F4EC] dark:bg-[#0E4B3B]/40 border border-[#23856D]/30 p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#23856D] dark:text-[#7DD7BB] shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium text-[#0E4B3B] dark:text-[#C8F5E6]">
            Every template field has an explicit resolved state (Present, Negative, or Not
            applicable).
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {GAP_GROUP_ORDER.map((stateKey) => {
            const items = report.groupedByState[stateKey];
            if (!items || items.length === 0) return null;
            return (
              <section
                key={stateKey}
                aria-label={`${getFactStateLabel(stateKey)} items`}
                className="flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {getFactStateLabel(stateKey)} ({items.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                  {items.map((item) => (
                    <div
                      key={item.fieldId}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#172B36] dark:text-[#E2ECEF]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                          {item.sectionTitle} • {item.requirement}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJumpToField(item.sectionId, item.fieldId)}
                        className="min-h-[40px] px-3 rounded-[10px] bg-[#EEF3F4] dark:bg-[#182A33] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:bg-[#DFE7E7] dark:hover:bg-[#223742] shrink-0"
                      >
                        <span>Review</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Acknowledge Gaps Reviewed & Proceed */}
      <div className="pt-3 border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {!record.isSyntheticSample ? (
          <button
            type="button"
            onClick={onToggleAcknowledged}
            aria-pressed={record.acknowledgedMissingInfo}
            className={`min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              record.acknowledgedMissingInfo
                ? 'bg-[#E7F4EC] dark:bg-[#0E4B3B]/45 border-[#23856D] text-[#0E4B3B] dark:text-[#C8F5E6]'
                : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {record.acknowledgedMissingInfo
                ? 'Missing items reviewed & acknowledged'
                : 'Acknowledge missing items reviewed'}
            </span>
          </button>
        ) : (
          <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Sample case shown in read-only mode.
          </span>
        )}

        <button
          type="button"
          onClick={onOpenCaseSheet}
          className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#084E4A]"
        >
          <span>Open Case Sheet</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
