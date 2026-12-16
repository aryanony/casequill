import React, { useMemo, useState } from 'react';
import {
  evaluateCompleteness,
  getFactStateLabel,
  resolveTextFactState,
  scanForLikelyIdentifiers,
} from '@casequill/domain';
import type {
  CaseFact,
  ComplaintEntry,
  FactState,
  InvestigationEntry,
  LocalCaseRecord,
  SectionFeedback,
  TemplateDefinition,
  TemplateField,
} from '@casequill/schemas';
import { FactStateSelector } from '@casequill/ui';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CopyPlus,
  GripVertical,
  Info,
  MessageSquarePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { reorderArrayItems, triggerHapticFeedback } from '../lib/interaction-manager.ts';

export interface CaptureSectionViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  onUpdateFact: (
    fieldId: string,
    nextFact: Omit<CaseFact, 'fieldId' | 'source' | 'updatedAt'>,
  ) => void;
  onUpdateTitle: (title: string) => void;
  onCloneSyntheticSample: () => void;
  onConvertQuickToLong: () => void;
  onSubmitSectionFeedback?: (input: Omit<SectionFeedback, 'id' | 'createdAt'>) => void;
}

function makeItemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CaptureSectionView: React.FC<CaptureSectionViewProps> = ({
  record,
  template,
  activeSectionId,
  onSelectSection,
  onUpdateFact,
  onUpdateTitle,
  onCloneSyntheticSample,
  onConvertQuickToLong,
  onSubmitSectionFeedback,
}) => {
  const isReadOnly = record.isSyntheticSample;
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] =
    useState<SectionFeedback['category']>('missing_field');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [showSectionRail, setShowSectionRail] = useState(true);
  const [showContextPanel, setShowContextPanel] = useState(true);
  const [dragComplaintIdx, setDragComplaintIdx] = useState<number | null>(null);
  const feedbackDeIdScan = useMemo(() => scanForLikelyIdentifiers(feedbackText), [feedbackText]);
  const completeness = useMemo(
    () => evaluateCompleteness(template, record.facts),
    [template, record.facts],
  );

  const sortedSections = useMemo(
    () => [...template.sections].sort((a, b) => a.order - b.order),
    [template.sections],
  );

  const currentSection =
    sortedSections.find((s) => s.id === activeSectionId) ?? sortedSections[0];

  const sectionFields = useMemo(
    () =>
      template.fields
        .filter((f) => f.sectionId === currentSection.id)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [template.fields, currentSection.id],
  );

  const currentSectionIdx = sortedSections.findIndex((s) => s.id === currentSection.id);

  const renderFieldControl = (field: TemplateField) => {
    const existingFact = record.facts[field.id];
    const currentState: FactState = existingFact?.factState ?? 'not_entered';

    const handleStateOnlyChange = (nextState: FactState) => {
      if (isReadOnly) return;
      let nextValue = existingFact?.value ?? null;
      if (
        nextState === 'not_entered' ||
        nextState === 'not_asked' ||
        nextState === 'not_examined' ||
        nextState === 'not_available' ||
        nextState === 'not_applicable'
      ) {
        if (field.inputType === 'fact_sign') {
          nextValue = null;
        }
      } else if (field.inputType === 'fact_sign') {
        nextValue = nextState === 'present' ? 'Present' : nextState === 'negative' ? 'Negative' : null;
      }

      onUpdateFact(field.id, {
        factState: nextState,
        value: nextValue,
        detailNote: existingFact?.detailNote,
        unit: field.unit ?? existingFact?.unit,
      });
    };

    const handleDetailNoteChange = (note: string) => {
      if (isReadOnly) return;
      onUpdateFact(field.id, {
        factState: currentState,
        value: existingFact?.value ?? null,
        detailNote: note || undefined,
        unit: field.unit ?? existingFact?.unit,
      });
    };

    return (
      <div
        key={field.id}
        id={`field-${field.id}`}
        data-testid={`field-card-${field.id}`}
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <label
              htmlFor={`input-${field.id}`}
              className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] block"
            >
              {field.label}
              {field.unit ? (
                <span className="font-normal text-xs text-[#526571] dark:text-[#A3B4BE] ml-1.5">
                  ({field.unit})
                </span>
              ) : null}
            </label>
            {field.helpText && (
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">{field.helpText}</p>
            )}
          </div>
          <span className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE] whitespace-nowrap">
            {getFactStateLabel(currentState)}
          </span>
        </div>

        {/* Input Control by Type */}
        {field.inputType === 'complaints_list' && (() => {
          const items: ComplaintEntry[] = Array.isArray(existingFact?.value)
            ? (existingFact.value as ComplaintEntry[])
            : [];

          const saveItems = (nextItems: ComplaintEntry[]) => {
            if (isReadOnly) return;
            const nonEmpty = nextItems.filter((c) => c.complaint.trim().length > 0);
            const nextState: FactState =
              nonEmpty.length > 0
                ? currentState === 'needs_review' || currentState === 'conflicting'
                  ? currentState
                  : 'present'
                : 'not_entered';
            onUpdateFact(field.id, {
              factState: nextState,
              value: nextItems,
            });
          };

          return (
            <div className="flex flex-col gap-2.5">
              {items.map((entry, idx) => (
                <div
                  key={entry.id}
                  draggable={!isReadOnly && items.length > 1}
                  onDragStart={() => setDragComplaintIdx(idx)}
                  onDragOver={(e) => {
                    if (!isReadOnly && dragComplaintIdx !== null) e.preventDefault();
                  }}
                  onDrop={() => {
                    if (isReadOnly || dragComplaintIdx === null || dragComplaintIdx === idx) {
                      setDragComplaintIdx(null);
                      return;
                    }
                    saveItems(reorderArrayItems(items, dragComplaintIdx, idx));
                    triggerHapticFeedback('light');
                    setDragComplaintIdx(null);
                  }}
                  onDragEnd={() => setDragComplaintIdx(null)}
                  data-testid={`complaint-row-${idx}`}
                  className={`grid grid-cols-1 sm:grid-cols-[auto_1fr_140px_auto] gap-2 items-center rounded-xl transition-colors ${
                    dragComplaintIdx === idx ? 'opacity-60' : ''
                  }`}
                >
                  {!isReadOnly && items.length > 1 ? (
                    <div className="flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        title="Drag to reorder chief complaint"
                        className="hidden sm:inline-flex min-h-[38px] min-w-[28px] items-center justify-center text-[#526571] dark:text-[#A3B4BE] cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={`Move complaint ${idx + 1} up`}
                        data-testid={`complaint-move-up-${idx}`}
                        onClick={() => {
                          saveItems(reorderArrayItems(items, idx, idx - 1));
                          triggerHapticFeedback('light');
                        }}
                        className="min-h-[38px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        aria-label={`Move complaint ${idx + 1} down`}
                        data-testid={`complaint-move-down-${idx}`}
                        onClick={() => {
                          saveItems(reorderArrayItems(items, idx, idx + 1));
                          triggerHapticFeedback('light');
                        }}
                        className="min-h-[38px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <span className="hidden sm:block" />
                  )}
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={entry.complaint}
                    aria-label={`Complaint ${idx + 1}`}
                    placeholder="Symptom (e.g., Shortness of breath)"
                    onChange={(e) => {
                      const next = items.map((c) =>
                        c.id === entry.id ? { ...c, complaint: e.target.value } : c,
                      );
                      saveItems(next);
                    }}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={entry.duration}
                    aria-label={`Duration ${idx + 1}`}
                    placeholder="Duration (e.g., 3 days)"
                    onChange={(e) => {
                      const next = items.map((c) =>
                        c.id === entry.id ? { ...c, duration: e.target.value } : c,
                      );
                      saveItems(next);
                    }}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove complaint ${idx + 1}`}
                      onClick={() => saveItems(items.filter((c) => c.id !== entry.id))}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-[#526571] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() =>
                    saveItems([...items, { id: makeItemId('cmp'), complaint: '', duration: '' }])
                  }
                  className="self-start min-h-[44px] px-3.5 rounded-[10px] border border-dashed border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 hover:bg-[#E6F3F1] dark:hover:bg-[#182A33]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add chief complaint</span>
                </button>
              )}
            </div>
          );
        })()}

        {field.inputType === 'investigations_list' && (() => {
          const items: InvestigationEntry[] = Array.isArray(existingFact?.value)
            ? (existingFact.value as InvestigationEntry[])
            : [];

          const saveItems = (nextItems: InvestigationEntry[]) => {
            if (isReadOnly) return;
            const nonEmpty = nextItems.filter(
              (inv) => inv.testName.trim().length > 0 && inv.resultText.trim().length > 0,
            );
            const nextState: FactState =
              nonEmpty.length > 0
                ? currentState === 'needs_review' || currentState === 'conflicting'
                  ? currentState
                  : 'present'
                : 'not_entered';
            onUpdateFact(field.id, {
              factState: nextState,
              value: nextItems,
            });
          };

          return (
            <div className="flex flex-col gap-2.5">
              {items.map((inv, idx) => (
                <div
                  key={inv.id}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_90px_44px] gap-2 items-center"
                >
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.testName}
                    aria-label={`Test name ${idx + 1}`}
                    placeholder="Test (e.g., Haemoglobin)"
                    onChange={(e) => {
                      saveItems(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, testName: e.target.value } : row,
                        ),
                      );
                    }}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.resultText}
                    aria-label={`Test result ${idx + 1}`}
                    placeholder="Entered value / report text"
                    onChange={(e) => {
                      saveItems(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, resultText: e.target.value } : row,
                        ),
                      );
                    }}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] font-mono-code disabled:opacity-70"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.unit ?? ''}
                    aria-label={`Unit ${idx + 1}`}
                    placeholder="Unit"
                    onChange={(e) => {
                      saveItems(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, unit: e.target.value || undefined } : row,
                        ),
                      );
                    }}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove investigation ${idx + 1}`}
                      onClick={() => saveItems(items.filter((row) => row.id !== inv.id))}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-[#526571] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() =>
                    saveItems([
                      ...items,
                      { id: makeItemId('inv'), testName: '', resultText: '' },
                    ])
                  }
                  className="self-start min-h-[44px] px-3.5 rounded-[10px] border border-dashed border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 hover:bg-[#E6F3F1] dark:hover:bg-[#182A33]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add text investigation result</span>
                </button>
              )}
            </div>
          );
        })()}

        {(field.inputType === 'text' || field.inputType === 'number') && (
          <input
            id={`input-${field.id}`}
            type={field.inputType === 'number' ? 'text' : 'text'}
            inputMode={field.inputType === 'number' ? 'decimal' : 'text'}
            disabled={isReadOnly}
            value={
              typeof existingFact?.value === 'string' || typeof existingFact?.value === 'number'
                ? String(existingFact.value)
                : ''
            }
            placeholder={field.placeholder ?? 'Blank = Not entered (never assumed normal)'}
            onChange={(e) => {
              if (isReadOnly) return;
              const raw = e.target.value;
              const nextState = resolveTextFactState(currentState, raw);
              onUpdateFact(field.id, {
                factState: nextState,
                value: raw.trim() ? raw : null,
                unit: field.unit,
              });
            }}
            className={`min-h-[44px] w-full px-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/80 disabled:opacity-70 ${
              field.inputType === 'number' || field.id.includes('vital') ? 'font-mono-code' : ''
            }`}
          />
        )}

        {field.inputType === 'textarea' && (
          <textarea
            id={`input-${field.id}`}
            rows={3}
            disabled={isReadOnly}
            value={typeof existingFact?.value === 'string' ? existingFact.value : ''}
            placeholder={field.placeholder ?? 'Blank = Not entered (never assumed normal)'}
            onChange={(e) => {
              if (isReadOnly) return;
              const raw = e.target.value;
              const nextState = resolveTextFactState(currentState, raw);
              onUpdateFact(field.id, {
                factState: nextState,
                value: raw.trim() ? raw : null,
              });
            }}
            className="w-full p-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/80 disabled:opacity-70"
          />
        )}

        {/* Explicit 9-State Fact Selector */}
        <FactStateSelector
          fieldLabel={field.label}
          value={currentState}
          applicableStates={field.applicableFactStates}
          primaryStates={field.primaryFactStates}
          onChange={handleStateOnlyChange}
          disabled={isReadOnly}
        />

        {/* Optional detail note for fact_sign fields */}
        {field.inputType === 'fact_sign' &&
          field.allowDetailNote &&
          (currentState === 'present' ||
            currentState === 'negative' ||
            currentState === 'needs_review' ||
            currentState === 'conflicting') && (
            <input
              type="text"
              disabled={isReadOnly}
              value={existingFact?.detailNote ?? ''}
              aria-label={`${field.label} detail note`}
              placeholder={`Optional detail for ${field.label.toLowerCase()} (e.g., site, grade, pitting)`}
              onChange={(e) => handleDetailNoteChange(e.target.value)}
              className="min-h-[44px] w-full px-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
            />
          )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Immutable Synthetic Sample Banner */}
      {isReadOnly && (
        <div
          role="region"
          aria-label="Read-only synthetic sample notice"
          className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/60 border border-[#A86B16]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF]">
            <p className="font-semibold">SYNTHETIC — NOT A REAL PATIENT (Read-only sample)</p>
            <p className="mt-0.5 opacity-95">
              Create an editable local copy to try editing clinical fact states and autosave without
              altering the bundled reference fixture.
            </p>
          </div>
          <button
            type="button"
            onClick={onCloneSyntheticSample}
            data-testid="workspace-clone-sample-btn"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <CopyPlus className="w-4 h-4" aria-hidden="true" />
            <span>Edit as local copy</span>
          </button>
        </div>
      )}

      {/* Quick Note -> Full Long Case Upgrade Banner */}
      {!isReadOnly && record.caseType === 'quick' && (
        <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/40 border border-[#0F6B66]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#084E4A] dark:text-[#D2F2EE]">
            <p className="font-semibold">90-Second Quick Note Mode</p>
            <p className="mt-0.5">
              Need full systemic exam, past history, and viva cue fields? Convert to a Medicine Long
              Case without losing any entered facts.
            </p>
          </div>
          <button
            type="button"
            onClick={onConvertQuickToLong}
            data-testid="convert-to-long-case-btn"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Convert to full Long Case</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Non-Identifying Case Title */}
      <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-2">
        <label
          htmlFor="case-title-input"
          className="text-xs font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]"
        >
          Non-identifying Case Label (No patient names or UHID)
        </label>
        <input
          id="case-title-input"
          type="text"
          maxLength={200}
          disabled={isReadOnly}
          value={record.title}
          placeholder="e.g., Exertional dyspnoea and pedal oedema — Medicine ward practice"
          onChange={(e) => onUpdateTitle(e.target.value.slice(0, 200))}
          className="min-h-[44px] w-full px-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm font-medium text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
        />
      </div>

      {/* Desktop / Tablet Layout Controls */}
      <div className="hidden lg:flex items-center justify-end gap-2 text-xs">
        <button
          type="button"
          onClick={() => setShowSectionRail((prev) => !prev)}
          className="min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] font-medium"
        >
          {showSectionRail ? 'Hide section rail' : 'Show section rail'}
        </button>
        <button
          type="button"
          onClick={() => setShowContextPanel((prev) => !prev)}
          className="hidden xl:inline-flex items-center min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] font-medium"
        >
          {showContextPanel ? 'Hide guidance panel' : 'Show guidance panel'}
        </button>
      </div>

      {/* Horizontal Section Selector Rail (Mobile + Tablet Portrait, or when left rail collapsed) */}
      <div
        role="tablist"
        aria-label="Clinical capture sections"
        className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 ${
          showSectionRail ? 'lg:hidden' : ''
        }`}
      >
        {sortedSections.map((sec) => {
          const secStats = completeness.sections.find((s) => s.section.id === sec.id);
          const isActive = sec.id === currentSection.id;
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectSection(sec.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
                isActive
                  ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                  : 'bg-white dark:bg-[#112028] text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
              }`}
            >
              <span>{sec.shortTitle}</span>
              <span
                className={`font-mono-code text-[11px] tabular-nums ${
                  isActive ? 'opacity-90' : 'text-[#526571] dark:text-[#A3B4BE]'
                }`}
              >
                {secStats?.resolvedFields ?? 0}/{secStats?.totalFields ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Adaptive Multi-Column Clinical Capture Grid */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          showSectionRail && showContextPanel
            ? 'lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_280px]'
            : showSectionRail
              ? 'lg:grid-cols-[230px_minmax(0,1fr)]'
              : showContextPanel
                ? 'xl:grid-cols-[minmax(0,1fr)_280px]'
                : ''
        }`}
      >
        {/* Left Section Navigator (Desktop / Tablet Landscape) */}
        {showSectionRail && (
          <nav
            aria-label="Case sections"
            className="hidden lg:flex flex-col gap-1.5 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3 sticky top-32"
          >
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              Sections ({completeness.resolvedFields}/{completeness.totalFields})
            </div>
            {sortedSections.map((sec) => {
              const secStats = completeness.sections.find((s) => s.section.id === sec.id);
              const isActive = sec.id === currentSection.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => onSelectSection(sec.id)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'text-[#526571] dark:text-[#A3B4BE] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                  }`}
                >
                  <span className="truncate">{sec.shortTitle}</span>
                  <span className="font-mono-code text-[11px] tabular-nums shrink-0">
                    {secStats?.resolvedFields ?? 0}/{secStats?.totalFields ?? 0}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Center Clinical Form Column */}
        <div className="flex flex-col gap-5 min-w-0">

      {/* Active Section Header */}
      <div className="flex flex-col gap-1">
        <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
          {currentSection.title}
        </h2>
        <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
          {currentSection.description}
        </p>
        {currentSection.isUserWrittenOnly && (
          <div className="mt-2 rounded-xl bg-[#EAF2F9] dark:bg-[#1E4768]/40 border border-[#356F9D]/25 p-3 flex items-start gap-2 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              User-written section only. CaseQuill never generates diagnoses, differentials,
              prescriptions, dosages, or clinical recommendations.
            </span>
          </div>
        )}
      </div>

      {/* Fields */}
      <div className="flex flex-col gap-3.5">{sectionFields.map(renderFieldControl)}</div>

      {/* Section Prev / Next Footer */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={currentSectionIdx <= 0}
          onClick={() => onSelectSection(sortedSections[currentSectionIdx - 1].id)}
          className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-40"
        >
          Previous section
        </button>
        <button
          type="button"
          disabled={currentSectionIdx >= sortedSections.length - 1}
          onClick={() => onSelectSection(sortedSections[currentSectionIdx + 1].id)}
          className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold disabled:opacity-40"
        >
          Next section
        </button>
      </div>

      {/* Section-Level Template Feedback (PRD §12.1) */}
      {onSubmitSectionFeedback && (
        <div className="rounded-xl bg-[#EEF3F4]/70 dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Template quality note for <strong>{currentSection.shortTitle}</strong> (stored locally — do not enter patient details)
            </span>
            <button
              type="button"
              data-testid="toggle-section-feedback-btn"
              onClick={() => {
                setFeedbackOpen((prev) => !prev);
                setFeedbackSaved(false);
              }}
              className="min-h-[40px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 shrink-0"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{feedbackOpen ? 'Hide feedback' : 'Report template issue'}</span>
            </button>
          </div>

          {feedbackSaved && (
            <p
              role="status"
              data-testid="section-feedback-saved-msg"
              className="text-xs font-semibold text-[#2E7D5B] dark:text-[#6EE7B7]"
            >
              Template note saved locally on this device for future clinician review.
            </p>
          )}

          {feedbackOpen && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="section-feedback-category"
                  className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE]"
                >
                  Category
                </label>
                <select
                  id="section-feedback-category"
                  data-testid="section-feedback-category"
                  value={feedbackCategory}
                  onChange={(e) =>
                    setFeedbackCategory(e.target.value as SectionFeedback['category'])
                  }
                  className="min-h-[36px] px-2.5 rounded-[10px] bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF]"
                >
                  <option value="missing_field">Missing clinical field</option>
                  <option value="wording_unclear">Wording unclear</option>
                  <option value="order_issue">Section/field order issue</option>
                  <option value="clinical_suggestion">Clinical review suggestion</option>
                </select>
              </div>
              <label htmlFor="section-feedback-input" className="sr-only">
                Template issue or missing field note for {currentSection.title}
              </label>
              <textarea
                id="section-feedback-input"
                data-testid="section-feedback-input"
                rows={2}
                maxLength={400}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="e.g., Suggest adding paroxysmal nocturnal dyspnoea prompt or clearer unit hint (no patient info)"
                className="w-full p-2.5 rounded-[10px] bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
              />
              {feedbackDeIdScan.hasLikelyIdentifiers && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-[#B64A42] dark:text-[#F2B8B5]"
                >
                  Possible identifier detected ({feedbackDeIdScan.warnings[0]?.label}). Remove any
                  patient-identifying text before saving feedback.
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-testid="submit-section-feedback-btn"
                  disabled={!feedbackText.trim() || feedbackDeIdScan.hasLikelyIdentifiers}
                  onClick={() => {
                    onSubmitSectionFeedback({
                      templateId: template.templateId,
                      templateVersion: template.version,
                      sectionId: currentSection.id,
                      category: feedbackCategory,
                      note: feedbackText.trim().slice(0, 400),
                    });
                    setFeedbackText('');
                    setFeedbackOpen(false);
                    setFeedbackSaved(true);
                  }}
                  className="min-h-[40px] px-3.5 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold disabled:opacity-40"
                >
                  Save template note
                </button>
              </div>
            </div>
          )}
        </div>
      )}
        </div>

        {/* Right Contextual Clinical Safety & Section Guidance Panel (xl+) */}
        {showContextPanel && (
          <aside
            aria-label="Clinical capture guidance"
            className="hidden xl:flex flex-col gap-3 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sticky top-32 text-xs"
          >
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Clinical Capture Guardrails
            </h3>
            <p className="text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Blank fields always remain <strong>Not entered</strong> — CaseQuill never auto-fills
              normal findings or converts missing data to negative.
            </p>
            <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1.5">
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Case Progress
              </div>
              <div className="flex items-center justify-between text-[#526571] dark:text-[#A3B4BE]">
                <span>Resolved facts</span>
                <span className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                  {completeness.resolvedFields}/{completeness.totalFields}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#526571] dark:text-[#A3B4BE]">
                <span>Open items</span>
                <span className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                  {completeness.unresolvedItems.length}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1">
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                De-Identification Rule
              </div>
              <p className="text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                Keep patient names, phone numbers, addresses, UHID, and ABHA IDs out of clinical
                notes.
              </p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
