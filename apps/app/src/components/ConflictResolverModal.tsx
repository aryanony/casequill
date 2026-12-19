import React, { useMemo, useState } from 'react';
import type { CaseFact, ConflictResolutionChoice, LocalCaseRecord } from '@casequill/schemas';
import { FACT_STATE_META } from '@casequill/domain';
import { AlertTriangle, CheckCircle2, CopyPlus, GitMerge, X } from 'lucide-react';
import { resolveConflictChoice } from '../lib/sync-engine.ts';

function formatFactDisplayValue(fact: CaseFact): string {
  if (fact.value !== null && fact.value !== undefined) {
    const raw =
      typeof fact.value === 'object'
        ? JSON.stringify(fact.value)
        : String(fact.value);
    if (raw.trim().length > 0) {
      return fact.unit ? `${raw} ${fact.unit}` : raw;
    }
  }
  return fact.detailNote?.trim() || '—';
}

export interface ConflictResolverModalProps {
  open: boolean;
  originalCase: LocalCaseRecord;
  conflictCopy: LocalCaseRecord;
  onClose: () => void;
  onResolved: (result: { primaryCase: LocalCaseRecord; choice: ConflictResolutionChoice }) => void;
}

export const ConflictResolverModal: React.FC<ConflictResolverModalProps> = ({
  open,
  originalCase,
  conflictCopy,
  onClose,
  onResolved,
}) => {
  const differingFieldIds = useMemo(() => {
    const keys = new Set([
      ...Object.keys(originalCase.facts),
      ...Object.keys(conflictCopy.facts),
    ]);
    return Array.from(keys).filter((fieldId) => {
      const a = originalCase.facts[fieldId];
      const b = conflictCopy.facts[fieldId];
      return (
        a?.factState !== b?.factState ||
        JSON.stringify(a?.value ?? null) !== JSON.stringify(b?.value ?? null) ||
        (a?.detailNote ?? '') !== (b?.detailNote ?? '')
      );
    });
  }, [originalCase.facts, conflictCopy.facts]);

  const [manualMode, setManualMode] = useState(false);
  const [mergedTitle, setMergedTitle] = useState(
    originalCase.title.trim() || conflictCopy.title.replace(/\s*\[Conflict copy\]$/i, '').trim(),
  );
  const [fieldChoices, setFieldChoices] = useState<Record<string, 'cloud' | 'local'>>({});
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const executeResolution = async (choice: ConflictResolutionChoice) => {
    setBusy(true);
    try {
      const mergedFacts: Record<string, CaseFact> = { ...originalCase.facts };
      if (choice === 'manual_merge') {
        for (const fieldId of differingFieldIds) {
          const picked = fieldChoices[fieldId] ?? 'cloud';
          const sourceFact =
            picked === 'local' ? conflictCopy.facts[fieldId] : originalCase.facts[fieldId];
          if (sourceFact) {
            mergedFacts[fieldId] = sourceFact;
          } else {
            delete mergedFacts[fieldId];
          }
        }
      }

      const res = await resolveConflictChoice({
        originalCaseId: originalCase.id,
        conflictCopyId: conflictCopy.id,
        choice,
        mergedTitle,
        mergedFacts,
      });
      onResolved({ primaryCase: res.primaryCase, choice });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B171D]/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Resolve Sync Conflict Safely"
      data-testid="conflict-resolver-modal"
    >
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-5 py-4 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#7A4B06] dark:text-[#FDE68A] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Resolve Conflicting Revision Safely
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Nothing was overwritten. Choose how to combine or preserve both drafts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conflict resolver"
            className="min-h-[38px] min-w-[38px] rounded-lg inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto cq-scroller-y p-5 space-y-4">
          {/* Side-by-side Version Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-1">
              <div className="font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                Cloud / Primary Version ({originalCase.caseRef})
              </div>
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                {originalCase.title.trim() || 'Untitled draft'}
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Revision v{originalCase.localRevision} · {Object.keys(originalCase.facts).length} items · Updated{' '}
                {originalCase.updatedAt.slice(0, 16).replace('T', ' ')}
              </div>
            </div>

            <div className="rounded-xl bg-[#FFF4DF]/55 dark:bg-[#4D2E04]/40 border border-[#C98A2B]/45 p-3.5 space-y-1">
              <div className="font-bold text-[#7A4B06] dark:text-[#FDE68A]">
                Local Conflict Copy ({conflictCopy.caseRef})
              </div>
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                {conflictCopy.title.trim() || 'Untitled draft'}
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                {Object.keys(conflictCopy.facts).length} items · Updated{' '}
                {conflictCopy.updatedAt.slice(0, 16).replace('T', ' ')}
              </div>
            </div>
          </div>

          {/* Field Differences / Manual Merge Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                Changed Clinical Fields ({differingFieldIds.length})
              </h3>
              <button
                type="button"
                onClick={() => setManualMode((v) => !v)}
                data-testid="toggle-manual-merge-btn"
                className="min-h-[32px] px-2.5 rounded-lg border border-[#0F6B66]/45 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 cursor-pointer"
              >
                <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{manualMode ? 'Hide Field Selector' : 'Manual Field-by-Field Merge'}</span>
              </button>
            </div>

            {manualMode && (
              <label className="block text-xs space-y-1">
                <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  Merged Case Title
                </span>
                <input
                  type="text"
                  value={mergedTitle}
                  onChange={(e) => setMergedTitle(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF]"
                />
              </label>
            )}

            {differingFieldIds.length === 0 ? (
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Metadata or title differs while clinical fact entries match.
              </p>
            ) : (
              <div className="space-y-2">
                {differingFieldIds.map((fieldId) => {
                  const cloudFact = originalCase.facts[fieldId];
                  const localFact = conflictCopy.facts[fieldId];
                  const picked = fieldChoices[fieldId] ?? 'cloud';
                  return (
                    <div
                      key={fieldId}
                      className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs space-y-2"
                    >
                      <div className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {fieldId}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!manualMode}
                          onClick={() => setFieldChoices((prev) => ({ ...prev, [fieldId]: 'cloud' }))}
                          className={`text-left rounded-lg border p-2 transition-colors ${
                            manualMode && picked === 'cloud'
                              ? 'border-[#0F6B66] bg-[#E6F3F1]/65 dark:bg-[#084E4A]/45'
                              : 'border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                            Cloud ({FACT_STATE_META[cloudFact?.factState ?? 'not_entered'].label})
                          </div>
                          <div className="text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                            {cloudFact ? formatFactDisplayValue(cloudFact) : 'Not recorded'}
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={!manualMode}
                          onClick={() => setFieldChoices((prev) => ({ ...prev, [fieldId]: 'local' }))}
                          className={`text-left rounded-lg border p-2 transition-colors ${
                            manualMode && picked === 'local'
                              ? 'border-[#0F6B66] bg-[#E6F3F1]/65 dark:bg-[#084E4A]/45'
                              : 'border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#7A4B06] dark:text-[#FDE68A]">
                            Local Copy ({FACT_STATE_META[localFact?.factState ?? 'not_entered'].label})
                          </div>
                          <div className="text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                            {localFact ? formatFactDisplayValue(localFact) : 'Not recorded'}
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4 Explicit Safe Actions */}
        <footer className="px-5 py-4 border-t border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void executeResolution('keep_cloud')}
              data-testid="conflict-choice-keep-cloud"
              className="min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-semibold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
            >
              Keep Cloud Version
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void executeResolution('keep_local')}
              data-testid="conflict-choice-keep-local"
              className="min-h-[38px] px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#112028] font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
            >
              Keep Local Copy
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void executeResolution('save_both')}
              data-testid="conflict-choice-save-both"
              className="min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] font-semibold text-[#526571] dark:text-[#A3B4BE] inline-flex items-center gap-1 cursor-pointer"
            >
              <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Both Separately</span>
            </button>
          </div>

          {manualMode && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void executeResolution('manual_merge')}
              data-testid="conflict-choice-manual-merge"
              className="min-h-[38px] px-4 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Apply Manual Merge</span>
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
