import React from 'react';
import {
  evaluateCompleteness,
  getFactStateLabel,
  type GapStateKey,
  type SectionStatus,
} from '@casequill/domain';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardCheck } from 'lucide-react';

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

const SECTION_STATUS_LABELS: Record<SectionStatus, { label: string; className: string }> = {
  complete: {
    label: 'Complete',
    className: 'bg-[#E7F4EC] dark:bg-[#0E4B3B]/45 text-[#0E4B3B] dark:text-[#C8F5E6]',
  },
  partially_complete: {
    label: 'Partially complete',
    className: 'bg-[#EAF2F9] dark:bg-[#1E4768]/45 text-[#1E4768] dark:text-[#D6EBFA]',
  },
  needs_attention: {
    label: 'Needs attention',
    className: 'bg-[#FFF4DF] dark:bg-[#5C3804]/55 text-[#6B4208] dark:text-[#FFF4DF]',
  },
  not_started: {
    label: 'Not started',
    className: 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]',
  },
  not_applicable: {
    label: 'Not applicable',
    className: 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]',
  },
};

export const CompletenessView: React.FC<CompletenessViewProps> = ({
  record,
  template,
  onJumpToField,
  onToggleAcknowledged,
  onOpenCaseSheet,
}) => {
  const report = evaluateCompleteness(template, record.facts);
  const cls = report.exportClassification;
  const savedLabel = (() => {
    try {
      return new Date(record.updatedAt).toLocaleString();
    } catch {
      return record.updatedAt;
    }
  })();

  return (
    <div
      data-testid="review-completeness-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-6"
    >
      {/* Case Overview & Verdict */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-1.5 max-w-prose">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            Review Your Case · {template.departmentName}
          </p>
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            {report.resolvedFields} of {report.totalFields} active fields explicitly resolved
          </h2>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            {template.name} (v{template.version}) · <span className="font-mono-code font-semibold">{record.caseRef}</span> · Saved {savedLabel}
          </p>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Missing or unexamined items are listed neutrally below. CaseQuill never assumes blank
            fields are normal and never claims clinical completeness automatically.
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-4 py-3 text-right shrink-0">
          <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">Sections done</div>
          <div className="font-mono-code text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
            {report.completedSections}/{report.totalSections}
          </div>
          {report.skippedConditionalFields > 0 && (
            <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE]">
              {report.skippedConditionalFields} conditional hidden
            </div>
          )}
        </div>
      </div>

      {/* Honest Verdict Banner */}
      <div
        role="status"
        data-testid="review-verdict-banner"
        className={`rounded-xl p-4 border flex items-start gap-3 text-xs sm:text-sm ${
          cls.hasBlockers || cls.hasImportantWarnings
            ? 'bg-[#FFF4DF] dark:bg-[#5C3804]/45 border-[#A86B16]/35 text-[#6B4208] dark:text-[#FFF4DF]'
            : 'bg-[#E7F4EC] dark:bg-[#0E4B3B]/40 border-[#23856D]/30 text-[#0E4B3B] dark:text-[#C8F5E6]'
        }`}
      >
        {cls.hasBlockers || cls.hasImportantWarnings ? (
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-semibold">{cls.verdictMessage}</p>
          <p className="text-xs opacity-90 mt-0.5">
            {cls.blockers.length} essential blank · {cls.importantToReview.length} important to review · {cls.optionalMissing.length} optional remaining · {cls.explicitlyUnavailable.length} marked not asked/examined/available/N/A
          </p>
        </div>
      </div>

      {/* 4-Tier Export Classification Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A2822] dark:text-[#F29D96]">
            Essential Blank
          </div>
          <div className="font-mono-code text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
            {cls.blockers.length}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Template core items</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4208] dark:text-[#F0B865]">
            Important Review
          </div>
          <div className="font-mono-code text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
            {cls.importantToReview.length}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Recommended / flagged</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Optional Open
          </div>
          <div className="font-mono-code text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
            {cls.optionalMissing.length}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Never blocks export</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
            Explicitly Unstated
          </div>
          <div className="font-mono-code text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
            {cls.explicitlyUnavailable.length}
          </div>
          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Not asked/exam/avail</div>
        </div>
      </div>

      {/* Section Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {report.sections.map((sec) => {
          const badge = SECTION_STATUS_LABELS[sec.status];
          return (
            <button
              key={sec.section.id}
              type="button"
              onClick={() => onJumpToField(sec.section.id, '')}
              className="p-3.5 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-left hover:border-[#0F6B66] dark:hover:border-[#72C8C0] transition-colors flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="flex-1 min-w-0 font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  {sec.section.shortTitle}
                </span>
                <span className="font-mono-code text-xs text-[#0F6B66] dark:text-[#72C8C0] font-semibold shrink-0 tabular-nums">
                  {sec.resolvedFields}/{sec.totalFields}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${badge.className}`}>
                  {badge.label}
                </span>
                <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                  {sec.summaryText}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Grouped Unresolved Items */}
      {report.unresolvedItems.length === 0 ? (
        <div className="rounded-xl bg-[#E7F4EC] dark:bg-[#0E4B3B]/40 border border-[#23856D]/30 p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#23856D] dark:text-[#7DD7BB] shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium text-[#0E4B3B] dark:text-[#C8F5E6]">
            Every active template field has an explicit resolved state (Present, Negative, or Not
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
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-[#172B36] dark:text-[#E2ECEF]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                          {item.sectionTitle} • {item.importance}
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
            className={`cq-press w-full sm:w-auto min-h-[44px] px-4 rounded-[10px] border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              record.acknowledgedMissingInfo
                ? 'bg-[#E7F4EC] dark:bg-[#0E4B3B]/45 border-[#23856D] text-[#0E4B3B] dark:text-[#C8F5E6]'
                : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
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
          className="cq-press w-full sm:w-auto min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#084E4A]"
        >
          <span>Open Case Sheet</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
