import React, { useEffect, useMemo, useState } from 'react';
import {
  evaluateCompleteness,
  getEffectiveImportance,
  getFactStateLabel,
  isFieldConditionMet,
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
import { FactStateSelector, HelpTooltip, SelectDropdown } from '@casequill/ui';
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
import { useDebouncedFieldBuffer } from '../hooks/useDebouncedFieldBuffer.ts';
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
  const fieldBuffer = useDebouncedFieldBuffer(250);
  const [titleDraft, setTitleDraft] = useState<string>(record.title);
  const [textDrafts, setTextDrafts] = useState<Record<string, string>>({});
  const [detailNoteDrafts, setDetailNoteDrafts] = useState<Record<string, string>>({});
  const [complaintDrafts, setComplaintDrafts] = useState<Record<string, ComplaintEntry[]>>({});
  const [investigationDrafts, setInvestigationDrafts] = useState<
    Record<string, InvestigationEntry[]>
  >({});
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] =
    useState<SectionFeedback['category']>('missing_field');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [showSectionRail, setShowSectionRail] = useState(true);
  const [showContextPanel, setShowContextPanel] = useState(true);
  const [dragComplaintIdx, setDragComplaintIdx] = useState<number | null>(null);
  const feedbackDeIdScan = useMemo(() => scanForLikelyIdentifiers(feedbackText), [feedbackText]);

  // Reset local buffers when switching to a different case record
  useEffect(() => {
    setTitleDraft(record.title);
    setTextDrafts({});
    setDetailNoteDrafts({});
    setComplaintDrafts({});
    setInvestigationDrafts({});
  }, [record.id]);

  // Sync title from parent only when there is no unflushed local title keystroke
  useEffect(() => {
    if (!fieldBuffer.hasPending('__title__')) {
      setTitleDraft(record.title);
    }
  }, [record.title, fieldBuffer]);

  const handleSelectSectionSafe = (sectionId: string) => {
    fieldBuffer.flushAll();
    onSelectSection(sectionId);
  };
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
        .filter((f) => f.sectionId === currentSection.id && isFieldConditionMet(f, record.facts))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [template.fields, currentSection.id, record.facts],
  );

  const currentSectionIdx = sortedSections.findIndex((s) => s.id === currentSection.id);

  const renderFieldControl = (field: TemplateField) => {
    const existingFact = record.facts[field.id];
    const currentState: FactState = existingFact?.factState ?? 'not_entered';

    const handleStateOnlyChange = (nextState: FactState) => {
      if (isReadOnly) return;
      fieldBuffer.flushKey(`text:${field.id}`);
      fieldBuffer.flushKey(`note:${field.id}`);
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
        detailNote: detailNoteDrafts[field.id] ?? existingFact?.detailNote,
        unit: field.unit ?? existingFact?.unit,
      });
    };

    const handleDetailNoteChange = (note: string) => {
      if (isReadOnly) return;
      setDetailNoteDrafts((prev) => ({ ...prev, [field.id]: note }));
      fieldBuffer.schedule(`note:${field.id}`, () => {
        onUpdateFact(field.id, {
          factState: currentState,
          value: existingFact?.value ?? null,
          detailNote: note || undefined,
          unit: field.unit ?? existingFact?.unit,
        });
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
          <div className="flex-1 min-w-0">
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
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE] whitespace-nowrap">
              {getFactStateLabel(currentState)}
            </span>
            {(() => {
              const importance = getEffectiveImportance(field);
              if (importance === 'optional' && !field.sensitive) return null;
              return (
                <div className="flex items-center gap-1">
                  {field.sensitive && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804]/60 text-[#6B4208] dark:text-[#FFF4DF] text-[10px] font-semibold">
                      Sensitive · Optional
                    </span>
                  )}
                  {importance === 'essential' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A]/50 text-[#084E4A] dark:text-[#D2F2EE] text-[10px] font-semibold">
                      Essential
                    </span>
                  )}
                  {importance === 'recommended' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[#364B57] dark:text-[#A3B4BE] text-[10px] font-semibold">
                      Recommended
                    </span>
                  )}
                  {importance === 'conditional' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EAF2F9] dark:bg-[#1E4768]/50 text-[#1E4768] dark:text-[#D6EBFA] text-[10px] font-semibold">
                      Conditional
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Input Control by Type */}
        {field.inputType === 'complaints_list' && (() => {
          const committedItems: ComplaintEntry[] = Array.isArray(existingFact?.value)
            ? (existingFact.value as ComplaintEntry[])
            : [];
          const items = complaintDrafts[field.id] ?? committedItems;

          const commitItems = (nextItems: ComplaintEntry[]) => {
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

          const saveItemsImmediate = (nextItems: ComplaintEntry[]) => {
            if (isReadOnly) return;
            fieldBuffer.cancelKey(`list:${field.id}`);
            setComplaintDrafts((prev) => ({ ...prev, [field.id]: nextItems }));
            commitItems(nextItems);
          };

          const saveItemsDebounced = (nextItems: ComplaintEntry[]) => {
            if (isReadOnly) return;
            setComplaintDrafts((prev) => ({ ...prev, [field.id]: nextItems }));
            fieldBuffer.schedule(`list:${field.id}`, () => commitItems(nextItems));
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
                    saveItemsImmediate(reorderArrayItems(items, dragComplaintIdx, idx));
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
                          saveItemsImmediate(reorderArrayItems(items, idx, idx - 1));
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
                          saveItemsImmediate(reorderArrayItems(items, idx, idx + 1));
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
                      saveItemsDebounced(next);
                    }}
                    onBlur={() => fieldBuffer.flushKey(`list:${field.id}`)}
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
                      saveItemsDebounced(next);
                    }}
                    onBlur={() => fieldBuffer.flushKey(`list:${field.id}`)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove complaint ${idx + 1}`}
                      onClick={() => saveItemsImmediate(items.filter((c) => c.id !== entry.id))}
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
                    saveItemsImmediate([
                      ...items,
                      { id: makeItemId('cmp'), complaint: '', duration: '' },
                    ])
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
          const committedItems: InvestigationEntry[] = Array.isArray(existingFact?.value)
            ? (existingFact.value as InvestigationEntry[])
            : [];
          const items = investigationDrafts[field.id] ?? committedItems;

          const commitItems = (nextItems: InvestigationEntry[]) => {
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

          const saveItemsImmediate = (nextItems: InvestigationEntry[]) => {
            if (isReadOnly) return;
            fieldBuffer.cancelKey(`inv:${field.id}`);
            setInvestigationDrafts((prev) => ({ ...prev, [field.id]: nextItems }));
            commitItems(nextItems);
          };

          const saveItemsDebounced = (nextItems: InvestigationEntry[]) => {
            if (isReadOnly) return;
            setInvestigationDrafts((prev) => ({ ...prev, [field.id]: nextItems }));
            fieldBuffer.schedule(`inv:${field.id}`, () => commitItems(nextItems));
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
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, testName: e.target.value } : row,
                        ),
                      );
                    }}
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.resultText}
                    aria-label={`Test result ${idx + 1}`}
                    placeholder="Entered value / report text"
                    onChange={(e) => {
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, resultText: e.target.value } : row,
                        ),
                      );
                    }}
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] font-mono-code disabled:opacity-70"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.unit ?? ''}
                    aria-label={`Unit ${idx + 1}`}
                    placeholder="Unit"
                    onChange={(e) => {
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, unit: e.target.value || undefined } : row,
                        ),
                      );
                    }}
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove investigation ${idx + 1}`}
                      onClick={() => saveItemsImmediate(items.filter((row) => row.id !== inv.id))}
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
                    saveItemsImmediate([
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
            type="text"
            inputMode={field.inputType === 'number' ? 'decimal' : 'text'}
            disabled={isReadOnly}
            value={
              textDrafts[field.id] !== undefined
                ? textDrafts[field.id]
                : typeof existingFact?.value === 'string' || typeof existingFact?.value === 'number'
                  ? String(existingFact.value)
                  : ''
            }
            placeholder={field.placeholder ?? 'Blank = Not entered (never assumed normal)'}
            onChange={(e) => {
              if (isReadOnly) return;
              const raw = e.target.value;
              setTextDrafts((prev) => ({ ...prev, [field.id]: raw }));
              fieldBuffer.schedule(`text:${field.id}`, () => {
                const nextState = resolveTextFactState(currentState, raw);
                onUpdateFact(field.id, {
                  factState: nextState,
                  value: raw.trim() ? raw : null,
                  unit: field.unit,
                });
              });
            }}
            onBlur={() => fieldBuffer.flushKey(`text:${field.id}`)}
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
            value={
              textDrafts[field.id] !== undefined
                ? textDrafts[field.id]
                : typeof existingFact?.value === 'string'
                  ? existingFact.value
                  : ''
            }
            placeholder={field.placeholder ?? 'Blank = Not entered (never assumed normal)'}
            onChange={(e) => {
              if (isReadOnly) return;
              const raw = e.target.value;
              setTextDrafts((prev) => ({ ...prev, [field.id]: raw }));
              fieldBuffer.schedule(`text:${field.id}`, () => {
                const nextState = resolveTextFactState(currentState, raw);
                onUpdateFact(field.id, {
                  factState: nextState,
                  value: raw.trim() ? raw : null,
                });
              });
            }}
            onBlur={() => fieldBuffer.flushKey(`text:${field.id}`)}
            className="w-full p-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/80 disabled:opacity-70"
          />
        )}

        {/* Smart Structured Input Types (Segmented, Radio Cards, Multi Chips, Select, Date, Duration, Laterality, Region) */}
        {field.inputType === 'segmented' && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={field.label}>
            {(field.options ?? []).map((opt) => {
              const selected =
                existingFact?.factState === 'present' &&
                String(existingFact.value ?? '') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isReadOnly}
                  aria-pressed={selected}
                  onClick={() => {
                    if (isReadOnly) return;
                    triggerHapticFeedback('selection');
                    onUpdateFact(field.id, {
                      factState: 'present',
                      value: opt.value,
                    });
                  }}
                  className={`min-h-[42px] px-3.5 rounded-[10px] border text-xs sm:text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-60`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {field.inputType === 'laterality' && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={field.label}>
            {[
              { value: 'Left', label: 'Left' },
              { value: 'Right', label: 'Right' },
              { value: 'Bilateral', label: 'Bilateral' },
              { value: 'Not applicable', label: 'Not applicable' },
            ].map((opt) => {
              const isNA = opt.value === 'Not applicable';
              const selected = isNA
                ? currentState === 'not_applicable'
                : currentState === 'present' && String(existingFact?.value ?? '') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isReadOnly}
                  aria-pressed={selected}
                  onClick={() => {
                    if (isReadOnly) return;
                    triggerHapticFeedback('selection');
                    onUpdateFact(field.id, {
                      factState: isNA ? 'not_applicable' : 'present',
                      value: isNA ? null : opt.value,
                    });
                  }}
                  className={`min-h-[42px] px-3.5 rounded-[10px] border text-xs sm:text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-60`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {field.inputType === 'radio_cards' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label={field.label}>
            {(field.options ?? []).map((opt) => {
              const selected =
                existingFact?.factState === 'present' &&
                String(existingFact.value ?? '') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isReadOnly}
                  onClick={() => {
                    if (isReadOnly) return;
                    triggerHapticFeedback('selection');
                    onUpdateFact(field.id, {
                      factState: 'present',
                      value: opt.value,
                    });
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] dark:border-[#72C8C0]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                  } disabled:opacity-60`}
                >
                  <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {opt.label}
                  </div>
                  {opt.helpText && (
                    <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                      {opt.helpText}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {(field.inputType === 'multi_chips' || field.inputType === 'region_select') && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={field.label}>
            {(field.options ?? []).map((opt) => {
              const isMulti = field.inputType === 'multi_chips';
              const currentTokens =
                typeof existingFact?.value === 'string' && existingFact.value.trim()
                  ? existingFact.value.split(',').map((s) => s.trim())
                  : [];
              const selected =
                existingFact?.factState === 'present' &&
                (isMulti
                  ? currentTokens.includes(opt.value) || currentTokens.includes(opt.label)
                  : String(existingFact.value ?? '') === opt.value ||
                    String(existingFact.value ?? '') === opt.label);
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isReadOnly}
                  aria-pressed={selected}
                  onClick={() => {
                    if (isReadOnly) return;
                    triggerHapticFeedback('selection');
                    if (isMulti) {
                      const next = selected
                        ? currentTokens.filter((t) => t !== opt.value && t !== opt.label)
                        : [...currentTokens, opt.label];
                      onUpdateFact(field.id, {
                        factState: next.length > 0 ? 'present' : 'not_entered',
                        value: next.length > 0 ? next.join(', ') : null,
                      });
                    } else {
                      onUpdateFact(field.id, {
                        factState: 'present',
                        value: opt.label,
                      });
                    }
                  }}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-60`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {field.inputType === 'select' && (
          <SelectDropdown
            testId={`select-${field.id}`}
            ariaLabel={field.label}
            value={
              existingFact?.factState === 'present' && typeof existingFact.value === 'string'
                ? existingFact.value
                : ''
            }
            placeholder="Choose option (blank = Not entered)"
            options={(field.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
            disabled={isReadOnly}
            onChange={(nextVal) => {
              if (isReadOnly) return;
              onUpdateFact(field.id, {
                factState: nextVal ? 'present' : 'not_entered',
                value: nextVal || null,
              });
            }}
          />
        )}

        {field.inputType === 'date' && (
          <input
            id={`input-${field.id}`}
            type="date"
            disabled={isReadOnly}
            value={typeof existingFact?.value === 'string' ? existingFact.value : ''}
            onChange={(e) => {
              if (isReadOnly) return;
              const raw = e.target.value;
              onUpdateFact(field.id, {
                factState: raw ? 'present' : 'not_entered',
                value: raw || null,
              });
            }}
            className="min-h-[44px] w-full sm:max-w-xs px-3.5 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
          />
        )}

        {field.inputType === 'duration' && (() => {
          const rawVal = typeof existingFact?.value === 'string' ? existingFact.value.trim() : '';
          const parts = rawVal.split(/\s+/);
          const numPart = /^\d+(\.\d+)?$/.test(parts[0] ?? '') ? parts[0] : '';
          const units = field.durationUnits ?? ['days', 'weeks', 'months', 'years'];
          const unitPart = units.includes(parts[1] ?? '') ? parts[1] : units[0];
          const commitDuration = (num: string, unit: string) => {
            const clean = num.trim();
            onUpdateFact(field.id, {
              factState: clean ? 'present' : 'not_entered',
              value: clean ? `${clean} ${unit}` : null,
            });
          };
          return (
            <div className="flex items-center gap-2 max-w-sm">
              <input
                id={`input-${field.id}`}
                type="number"
                min="0"
                step="1"
                disabled={isReadOnly}
                value={numPart}
                placeholder="Value"
                onChange={(e) => !isReadOnly && commitDuration(e.target.value, unitPart)}
                className="min-h-[44px] w-28 px-3 rounded-[10px] bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm font-mono-code text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-70"
              />
              <div className="flex flex-wrap gap-1.5">
                {units.map((u) => (
                  <button
                    key={u}
                    type="button"
                    disabled={isReadOnly}
                    aria-pressed={unitPart === u}
                    onClick={() => !isReadOnly && commitDuration(numPart, u)}
                    className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold ${
                      unitPart === u
                        ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66]'
                        : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#364B57] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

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
              value={detailNoteDrafts[field.id] ?? existingFact?.detailNote ?? ''}
              aria-label={`${field.label} detail note`}
              placeholder={`Optional detail for ${field.label.toLowerCase()} (e.g., site, grade, pitting)`}
              onChange={(e) => handleDetailNoteChange(e.target.value)}
              onBlur={() => fieldBuffer.flushKey(`note:${field.id}`)}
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
          <div className="flex-1 min-w-0 max-w-prose text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF]">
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
          <div className="flex-1 min-w-0 max-w-prose text-xs sm:text-sm text-[#084E4A] dark:text-[#D2F2EE]">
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
          value={titleDraft}
          placeholder="e.g., Exertional dyspnoea and pedal oedema — Medicine ward practice"
          onChange={(e) => {
            const nextTitle = e.target.value.slice(0, 200);
            setTitleDraft(nextTitle);
            fieldBuffer.schedule('__title__', () => onUpdateTitle(nextTitle));
          }}
          onBlur={() => fieldBuffer.flushKey('__title__')}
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
        className={`flex items-center gap-1.5 overflow-x-auto cq-scroller-x pb-2 ${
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
              onClick={() => handleSelectSectionSafe(sec.id)}
              className={`cq-press min-h-[44px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                isActive
                  ? 'cq-tab-active'
                  : 'bg-white/85 dark:bg-[#112028]/85 text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0] dark:hover:border-[#2DD4BF]'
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
            ? 'lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[224px_minmax(0,1.618fr)_272px]'
            : showSectionRail
              ? 'lg:grid-cols-[230px_minmax(0,1fr)]'
              : showContextPanel
                ? 'xl:grid-cols-[minmax(0,1.618fr)_280px]'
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
                  onClick={() => handleSelectSectionSafe(sec.id)}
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
        {currentSection.isSensitive && (
          <div className="mt-2 rounded-xl bg-[#FFF4DF]/80 dark:bg-[#5C3804]/40 border border-[#A86B16]/30 p-3 flex items-start gap-2 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Sensitive section — optional for ordinary use. Never enter patient names, phone numbers, or hospital IDs.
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
          onClick={() => handleSelectSectionSafe(sortedSections[currentSectionIdx - 1].id)}
          className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-40"
        >
          Previous section
        </button>
        <button
          type="button"
          disabled={currentSectionIdx >= sortedSections.length - 1}
          onClick={() => handleSelectSectionSafe(sortedSections[currentSectionIdx + 1].id)}
          className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold disabled:opacity-40"
        >
          Next section
        </button>
      </div>

      {/* Section-Level Template Feedback (PRD §12.1) */}
      {onSubmitSectionFeedback && (
        <div className="rounded-xl bg-[#EEF3F4]/70 dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex-1 min-w-[200px] text-xs text-[#526571] dark:text-[#A3B4BE]">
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
                <SelectDropdown<SectionFeedback['category']>
                  id="section-feedback-category"
                  testId="section-feedback-category"
                  ariaLabel="Template feedback category"
                  size="sm"
                  minWidthClass="min-w-[210px]"
                  value={feedbackCategory}
                  onChange={(val) => setFeedbackCategory(val)}
                  options={[
                    { value: 'missing_field', label: 'Missing clinical field' },
                    { value: 'wording_unclear', label: 'Wording unclear' },
                    { value: 'order_issue', label: 'Section/field order issue' },
                    { value: 'clinical_suggestion', label: 'Clinical review suggestion' },
                  ]}
                />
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
