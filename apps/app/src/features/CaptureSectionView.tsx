import React, { useEffect, useMemo, useState } from 'react';
import {
  evaluateCompleteness,
  getEffectiveImportance,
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
import {
  BloodPressureInput,
  CheckboxGroup,
  CompactRangeInput,
  FactStateSelector,
  RadioInlineGroup,
  SelectDropdown,
} from '@casequill/ui';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CopyPlus,
  GripVertical,
  Info,
  MessageSquarePlus,
  Minus,
  PanelLeft,
  PanelRight,
  PenLine,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { PATIENT_BASIC_FIELD_IDS } from '@casequill/composer';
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
  onProceedToExport?: () => void;
}

function makeItemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface EffectiveFieldSpec {
  mode: TemplateField['inputType'];
  min: number;
  max: number;
  step: number;
  milestones: number[];
  fullWidth: boolean;
}

type PhaseKey = 'history' | 'examination' | 'workup';

const PHASE_LABELS: Record<PhaseKey, string> = {
  history: 'History',
  examination: 'Exam',
  workup: 'Workup & Summary',
};

function inferSectionPhase(section: TemplateDefinition['sections'][number]): PhaseKey {
  if (section.category === 'history') return 'history';
  if (section.category === 'examination') return 'examination';
  if (section.category === 'investigations' || section.category === 'summary') return 'workup';
  const id = section.id.toLowerCase();
  if (id.includes('invest') || id.includes('assess') || id.includes('summary') || id.includes('safety')) {
    return 'workup';
  }
  if (id.includes('exam') || id.includes('mse') || id.includes('growth')) {
    return 'examination';
  }
  return 'history';
}

const FAST_TYPED_MODES = new Set<TemplateField['inputType']>([
  'range_slider',
  'bp_pair',
  'checkbox_group',
  'multi_chips',
  'radio_inline',
  'radio_cards',
  'segmented',
  'select',
  'laterality',
  'region_select',
  'duration',
  'date',
  'number',
  'complaints_list',
  'investigations_list',
]);

function isFieldVisibleInSimple(field: TemplateField, fact: CaseFact | undefined): boolean {
  if (fact && fact.factState !== 'not_entered') return true;
  if (field.requirement === 'required' || field.requirement === 'conditional') return true;
  const importance = getEffectiveImportance(field);
  if (importance === 'essential' || importance === 'conditional') return true;
  if (FAST_TYPED_MODES.has(field.inputType)) return true;
  if (field.inputType === 'fact_sign' && importance === 'recommended') return true;
  return false;
}

/**
 * Ensures both newly authored templates and older IndexedDB snapshots
 * automatically get rich, compact, type-appropriate controls.
 */
function resolveEffectiveFieldSpec(field: TemplateField): EffectiveFieldSpec {
  let mode = field.inputType;
  let min = field.min ?? 0;
  let max = field.max ?? 100;
  let step = field.step ?? 1;
  let milestones = field.milestones ? [...field.milestones] : [];

  const lowerId = field.id.toLowerCase();
  const lowerLabel = field.label.toLowerCase();

  if (mode === 'text' && (lowerId === 'exam.vital_bp' || lowerLabel.includes('blood pressure'))) {
    mode = 'bp_pair';
  } else if (mode === 'number' || mode === 'range_slider') {
    if (lowerId.includes('pulse') || lowerLabel.includes('pulse') || lowerLabel.includes('heart rate')) {
      mode = 'range_slider';
      min = field.min ?? 30;
      max = field.max ?? 200;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [60, 80, 100, 130];
    } else if (lowerId.includes('vital_rr') || lowerLabel.includes('respiratory rate')) {
      mode = 'range_slider';
      min = field.min ?? 8;
      max = field.max ?? 60;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [14, 18, 24, 30];
    } else if (lowerId.includes('spo2') || lowerLabel.includes('spo2')) {
      mode = 'range_slider';
      min = field.min ?? 60;
      max = field.max ?? 100;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [88, 92, 95, 100];
    } else if (lowerId.includes('temp') || lowerLabel.includes('temperature')) {
      mode = 'range_slider';
      min = field.min ?? 94;
      max = field.max ?? 106;
      step = field.step ?? 0.2;
      if (milestones.length === 0) milestones = [97, 98.6, 100.4, 103];
    } else if (lowerId.includes('pain_score') || lowerLabel.includes('pain score')) {
      mode = 'range_slider';
      min = field.min ?? 0;
      max = field.max ?? 10;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [0, 3, 6, 9];
    } else if (lowerId.includes('gestational') || lowerLabel.includes('gestational')) {
      mode = 'range_slider';
      min = field.min ?? 4;
      max = field.max ?? 42;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [12, 24, 32, 38];
    } else if (lowerId.includes('iop_') || lowerLabel.startsWith('iop')) {
      mode = 'range_slider';
      min = field.min ?? 5;
      max = field.max ?? 60;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [12, 16, 21, 30];
    } else if (lowerId.includes('weight') || lowerLabel.includes('weight')) {
      mode = 'range_slider';
      min = field.min ?? 1;
      max = field.max ?? 120;
      step = field.step ?? 0.5;
      if (milestones.length === 0) milestones = [10, 30, 60, 90];
    } else if (lowerId.includes('height') || lowerLabel.includes('height')) {
      mode = 'range_slider';
      min = field.min ?? 40;
      max = field.max ?? 200;
      step = field.step ?? 1;
      if (milestones.length === 0) milestones = [75, 110, 145, 175];
    }
  } else if (mode === 'multi_chips') {
    mode = 'checkbox_group';
  }

  const fullWidth =
    mode === 'complaints_list' ||
    mode === 'investigations_list' ||
    mode === 'textarea' ||
    mode === 'radio_cards' ||
    (mode === 'checkbox_group' && (field.options?.length ?? 0) > 4);

  return { mode, min, max, step, milestones, fullWidth };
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
  onProceedToExport,
}) => {
  const isReadOnly = record.isSyntheticSample;
  const fieldBuffer = useDebouncedFieldBuffer(250);
  const [titleDraft, setTitleDraft] = useState<string>(record.title);
  const [textDrafts, setTextDrafts] = useState<Record<string, string>>({});
  const [detailNoteDrafts, setDetailNoteDrafts] = useState<Record<string, string>>({});
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});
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
  const [showContextPanel, setShowContextPanel] = useState(false);
  const [densityMode, setDensityMode] = useState<'simple' | 'detailed'>('simple');
  const [patientBasicsExpanded, setPatientBasicsExpanded] = useState(true);
  const [expandedOptionalBySection, setExpandedOptionalBySection] = useState<
    Record<string, boolean>
  >({});
  const [dragComplaintIdx, setDragComplaintIdx] = useState<number | null>(null);
  const feedbackDeIdScan = useMemo(() => scanForLikelyIdentifiers(feedbackText), [feedbackText]);

  useEffect(() => {
    setTitleDraft(record.title);
    setTextDrafts({});
    setDetailNoteDrafts({});
    setOpenNoteIds({});
    setComplaintDrafts({});
    setInvestigationDrafts({});
    setExpandedOptionalBySection({});
  }, [record.id]);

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

  const sectionPhases = useMemo(() => {
    const order: PhaseKey[] = ['history', 'examination', 'workup'];
    const map = new Map<PhaseKey, typeof sortedSections>();
    for (const sec of sortedSections) {
      const p = inferSectionPhase(sec);
      const list = map.get(p) ?? [];
      list.push(sec);
      map.set(p, list);
    }
    return order
      .filter((k) => (map.get(k)?.length ?? 0) > 0)
      .map((k) => ({ key: k, label: PHASE_LABELS[k], sections: map.get(k)! }));
  }, [sortedSections]);

  const currentSection =
    sortedSections.find((s) => s.id === activeSectionId) ?? sortedSections[0];
  const currentPhaseKey = inferSectionPhase(currentSection);

  const sectionFields = useMemo(
    () =>
      template.fields
        .filter((f) => f.sectionId === currentSection.id && isFieldConditionMet(f, record.facts))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [template.fields, currentSection.id, record.facts],
  );

  const { primaryFields, optionalHiddenFields } = useMemo(() => {
    if (densityMode === 'detailed') {
      return { primaryFields: sectionFields, optionalHiddenFields: [] as TemplateField[] };
    }
    const primary: TemplateField[] = [];
    const hidden: TemplateField[] = [];
    for (const f of sectionFields) {
      if (isFieldVisibleInSimple(f, record.facts[f.id])) {
        primary.push(f);
      } else {
        hidden.push(f);
      }
    }
    // Guarantee every step shows at least its core fields even if all are optional text
    if (primary.length === 0 && hidden.length > 0) {
      return { primaryFields: hidden, optionalHiddenFields: [] as TemplateField[] };
    }
    return { primaryFields: primary, optionalHiddenFields: hidden };
  }, [densityMode, sectionFields, record.facts]);

  const optionalExpanded = Boolean(expandedOptionalBySection[currentSection.id]);
  const visibleSectionFields =
    densityMode === 'detailed' || optionalExpanded
      ? sectionFields
      : primaryFields;

  const currentSectionIdx = sortedSections.findIndex((s) => s.id === currentSection.id);

  const renderFieldControl = (field: TemplateField) => {
    const existingFact = record.facts[field.id];
    const currentState: FactState = existingFact?.factState ?? 'not_entered';
    const spec = resolveEffectiveFieldSpec(field);
    const importance = getEffectiveImportance(field);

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
        nextValue =
          nextState === 'present' ? 'Present' : nextState === 'negative' ? 'Negative' : null;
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

    const canShowNoteBtn =
      field.inputType === 'fact_sign' &&
      field.allowDetailNote &&
      (currentState === 'present' ||
        currentState === 'negative' ||
        currentState === 'needs_review' ||
        currentState === 'conflicting');

    const noteVisible =
      canShowNoteBtn &&
      (openNoteIds[field.id] || Boolean(detailNoteDrafts[field.id] ?? existingFact?.detailNote));

    const isRequiredField = importance === 'essential' || importance === 'conditional';
    const isGoodToHaveField = !isRequiredField && importance === 'recommended';

    return (
      <div
        key={field.id}
        id={`field-${field.id}`}
        data-testid={`field-card-${field.id}`}
        className={`rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3 flex flex-col gap-2 transition-colors ${
          currentState === 'present'
            ? 'border-[#0F6B66]/45 dark:border-[#5EEAD4]/40'
            : currentState === 'negative'
              ? 'border-[#23856D]/40 dark:border-[#6EE7B7]/35'
              : currentState === 'needs_review'
                ? 'border-[#C98A2B]/45'
                : currentState === 'conflicting'
                  ? 'border-[#B64A42]/45'
                  : ''
        } ${spec.fullWidth ? 'md:col-span-2' : 'md:col-span-1'}`}
      >
        {/* Clean, human-readable field header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <label
                htmlFor={`input-${field.id}`}
                className="font-headline text-[13px] font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug"
              >
                {field.label}
              </label>
              {isRequiredField && (
                <span className="text-[#C53030] dark:text-[#FCA5A5] font-bold text-xs" aria-hidden="true">
                  *
                </span>
              )}
              {field.unit &&
                spec.mode !== 'range_slider' &&
                spec.mode !== 'bp_pair' &&
                spec.mode !== 'number' && (
                <span className="font-mono-code text-[10px] text-[#526571] dark:text-[#A3B4BE]">
                  ({field.unit})
                </span>
              )}
            </div>
            {field.helpText && densityMode === 'detailed' && (
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug mt-0.5 line-clamp-2">
                {field.helpText}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canShowNoteBtn && (
              <button
                type="button"
                onClick={() =>
                  setOpenNoteIds((prev) => ({ ...prev, [field.id]: !noteVisible }))
                }
                aria-label={`Add detail note for ${field.label}`}
                className="px-1.5 py-0.5 rounded-md border border-[#DFE7E7] dark:border-[#263B46] text-[10px] font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0F6B66] inline-flex items-center gap-1 cursor-pointer"
              >
                <PenLine className="w-2.5 h-2.5" aria-hidden="true" />
                <span>Note</span>
              </button>
            )}
            {isRequiredField ? (
              <span className="px-1.5 py-0.5 rounded-md bg-[#FDECEC] dark:bg-[#4F1E1E] text-[#B42318] dark:text-[#FCA5A5] border border-[#F5C2C0] dark:border-[#7A2F2F] text-[10px] font-semibold whitespace-nowrap">
                * Required
              </span>
            ) : isGoodToHaveField ? (
              <span className="px-1.5 py-0.5 rounded-md bg-[#FFF6E5] dark:bg-[#453110] text-[#8A5A00] dark:text-[#FCD38D] border border-[#F2D399] dark:border-[#6B4A14] text-[10px] font-medium whitespace-nowrap">
                Good to have
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-md bg-[#F2F5F6] dark:bg-[#192830] text-[#526571] dark:text-[#98ACB7] border border-[#DFE7E7] dark:border-[#263B46] text-[10px] font-medium whitespace-nowrap">
                {field.sensitive ? 'Optional · Private' : 'Optional'}
              </span>
            )}
          </div>
        </div>

        {/* ---------- Input Control by Type ---------- */}

        {/* Range Slider (Pulse, Temp, SpO2, Weight, Height, Pain) */}
        {spec.mode === 'range_slider' && (
          <CompactRangeInput
            id={`input-${field.id}`}
            testId={`range-${field.id}`}
            label={field.label}
            value={
              typeof existingFact?.value === 'number' && Number.isFinite(existingFact.value)
                ? existingFact.value
                : typeof existingFact?.value === 'string' &&
                    existingFact.value.trim() !== '' &&
                    Number.isFinite(Number(existingFact.value))
                  ? Number(existingFact.value)
                  : null
            }
            min={spec.min}
            max={spec.max}
            step={spec.step}
            unit={field.unit}
            milestones={spec.milestones}
            disabled={isReadOnly}
            onChange={(nextNum) => {
              if (isReadOnly) return;
              onUpdateFact(field.id, {
                factState: nextNum === null ? 'not_entered' : 'present',
                value: nextNum,
                unit: field.unit,
              });
            }}
          />
        )}

        {/* Dual Systolic / Diastolic Blood Pressure */}
        {spec.mode === 'bp_pair' && (
          <BloodPressureInput
            id={`input-${field.id}`}
            testId={`bp-${field.id}`}
            label={field.label}
            value={typeof existingFact?.value === 'string' ? existingFact.value : ''}
            disabled={isReadOnly}
            onChange={(combined) => {
              if (isReadOnly) return;
              onUpdateFact(field.id, {
                factState: combined ? 'present' : 'not_entered',
                value: combined,
                unit: field.unit ?? 'mmHg',
              });
            }}
          />
        )}

        {/* Complaints list (compact rows) */}
        {spec.mode === 'complaints_list' && (() => {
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
            onUpdateFact(field.id, { factState: nextState, value: nextItems });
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
            <div className="flex flex-col gap-1.5">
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
                  className={`grid grid-cols-1 sm:grid-cols-[auto_1fr_132px_auto] gap-1.5 items-center rounded-lg ${
                    dragComplaintIdx === idx ? 'opacity-60' : ''
                  }`}
                >
                  {!isReadOnly && items.length > 1 ? (
                    <div className="flex items-center gap-0.5">
                      <span
                        aria-hidden="true"
                        title="Drag to reorder"
                        className="hidden sm:inline-flex w-6 h-8 items-center justify-center text-[#526571] dark:text-[#A3B4BE] cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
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
                        className="w-7 h-8 inline-flex items-center justify-center rounded-md border border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" aria-hidden="true" />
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
                        className="w-7 h-8 inline-flex items-center justify-center rounded-md border border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={entry.complaint}
                    aria-label={`Complaint ${idx + 1}`}
                    placeholder="Symptom (e.g., Shortness of breath)"
                    onChange={(e) =>
                      saveItemsDebounced(
                        items.map((c) =>
                          c.id === entry.id ? { ...c, complaint: e.target.value } : c,
                        ),
                      )
                    }
                    onBlur={() => fieldBuffer.flushKey(`list:${field.id}`)}
                    className={`h-9 px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65 ${
                      !isReadOnly && items.length > 1 ? '' : 'sm:col-span-2'
                    }`}
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={entry.duration}
                    aria-label={`Duration ${idx + 1}`}
                    placeholder="Duration (3 days)"
                    onChange={(e) =>
                      saveItemsDebounced(
                        items.map((c) =>
                          c.id === entry.id ? { ...c, duration: e.target.value } : c,
                        ),
                      )
                    }
                    onBlur={() => fieldBuffer.flushKey(`list:${field.id}`)}
                    className="h-9 px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm font-mono-code text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove complaint ${idx + 1}`}
                      onClick={() => saveItemsImmediate(items.filter((c) => c.id !== entry.id))}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526571] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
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
                  className="self-start h-8 px-3 rounded-lg border border-dashed border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add complaint</span>
                </button>
              )}
            </div>
          );
        })()}

        {/* Investigations list (compact rows) */}
        {spec.mode === 'investigations_list' && (() => {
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
            onUpdateFact(field.id, { factState: nextState, value: nextItems });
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
            <div className="flex flex-col gap-1.5">
              {items.map((inv, idx) => (
                <div
                  key={inv.id}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_82px_34px] gap-1.5 items-center"
                >
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.testName}
                    aria-label={`Test name ${idx + 1}`}
                    placeholder="Test (e.g., Hb)"
                    onChange={(e) =>
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, testName: e.target.value } : row,
                        ),
                      )
                    }
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="h-9 px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.resultText}
                    aria-label={`Test result ${idx + 1}`}
                    placeholder="Entered value / report"
                    onChange={(e) =>
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, resultText: e.target.value } : row,
                        ),
                      )
                    }
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="h-9 px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm font-mono-code text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={inv.unit ?? ''}
                    aria-label={`Unit ${idx + 1}`}
                    placeholder="Unit"
                    onChange={(e) =>
                      saveItemsDebounced(
                        items.map((row) =>
                          row.id === inv.id ? { ...row, unit: e.target.value || undefined } : row,
                        ),
                      )
                    }
                    onBlur={() => fieldBuffer.flushKey(`inv:${field.id}`)}
                    className="h-9 px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      aria-label={`Remove investigation ${idx + 1}`}
                      onClick={() => saveItemsImmediate(items.filter((row) => row.id !== inv.id))}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526571] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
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
                  className="self-start h-8 px-3 rounded-lg border border-dashed border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add investigation</span>
                </button>
              )}
            </div>
          );
        })()}

        {/* Plain Text */}
        {spec.mode === 'text' && (
          <input
            id={`input-${field.id}`}
            type="text"
            disabled={isReadOnly}
            value={
              textDrafts[field.id] !== undefined
                ? textDrafts[field.id]
                : typeof existingFact?.value === 'string' || typeof existingFact?.value === 'number'
                  ? String(existingFact.value)
                  : ''
            }
            placeholder={field.placeholder ?? 'Blank = Not entered'}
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
            className="h-9 w-full px-3 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/75 focus:outline-none focus:border-[#0F6B66] dark:focus:border-[#5EEAD4] disabled:opacity-65"
          />
        )}

        {/* Compact Numeric Stepper (Starts blank; never pre-fills normal values!) */}
        {spec.mode === 'number' && (() => {
          const rawStr =
            textDrafts[field.id] !== undefined
              ? textDrafts[field.id]
              : typeof existingFact?.value === 'number' && Number.isFinite(existingFact.value)
                ? String(existingFact.value)
                : typeof existingFact?.value === 'string'
                  ? existingFact.value
                  : '';
          const parsedNum = rawStr.trim() !== '' && Number.isFinite(Number(rawStr)) ? Number(rawStr) : null;
          const stepVal = field.step ?? 1;
          const minVal = field.min ?? 0;
          const maxVal = field.max ?? 9999;

          const commitNumber = (next: number | null) => {
            if (isReadOnly) return;
            if (next === null) {
              setTextDrafts((prev) => ({ ...prev, [field.id]: '' }));
              onUpdateFact(field.id, { factState: 'not_entered', value: null, unit: field.unit });
              return;
            }
            const clamped = Math.min(maxVal, Math.max(minVal, Math.round(next * 100) / 100));
            setTextDrafts((prev) => ({ ...prev, [field.id]: String(clamped) }));
            onUpdateFact(field.id, { factState: 'present', value: clamped, unit: field.unit });
          };

          return (
            <div className="flex items-center gap-1.5" data-testid={`number-${field.id}`}>
              <button
                type="button"
                disabled={isReadOnly || (parsedNum !== null && parsedNum <= minVal)}
                aria-label={`Decrease ${field.label}`}
                onClick={() => commitNumber(parsedNum !== null ? parsedNum - stepVal : minVal)}
                className="cq-press w-9 h-9 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0F6B66] disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <input
                id={`input-${field.id}`}
                type="number"
                inputMode="decimal"
                min={minVal}
                max={maxVal}
                step={stepVal}
                disabled={isReadOnly}
                value={rawStr}
                placeholder="—"
                onChange={(e) => {
                  if (isReadOnly) return;
                  const val = e.target.value;
                  setTextDrafts((prev) => ({ ...prev, [field.id]: val }));
                  fieldBuffer.schedule(`text:${field.id}`, () => {
                    const clean = val.trim();
                    const n = Number(clean);
                    if (!clean || !Number.isFinite(n)) {
                      onUpdateFact(field.id, { factState: 'not_entered', value: null, unit: field.unit });
                    } else {
                      onUpdateFact(field.id, { factState: 'present', value: n, unit: field.unit });
                    }
                  });
                }}
                onBlur={() => fieldBuffer.flushKey(`text:${field.id}`)}
                className="h-9 w-20 px-2 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code font-bold text-center tabular-nums text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66] disabled:opacity-65"
              />
              <button
                type="button"
                disabled={isReadOnly || (parsedNum !== null && parsedNum >= maxVal)}
                aria-label={`Increase ${field.label}`}
                onClick={() => commitNumber(parsedNum !== null ? parsedNum + stepVal : stepVal)}
                className="cq-press w-9 h-9 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0F6B66] disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {field.unit && (
                <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] pl-0.5">
                  {field.unit}
                </span>
              )}
              {parsedNum !== null && !isReadOnly && (
                <button
                  type="button"
                  onClick={() => commitNumber(null)}
                  className="ml-auto text-[10px] font-semibold text-[#526571] hover:text-[#B64A42] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          );
        })()}

        {/* Textarea with compact Simple mode & neutral cue chips in Detailed mode */}
        {spec.mode === 'textarea' && (() => {
          const val =
            textDrafts[field.id] !== undefined
              ? textDrafts[field.id]
              : typeof existingFact?.value === 'string'
                ? existingFact.value
                : '';
          const showCues =
            !isReadOnly &&
            densityMode === 'detailed' &&
            field.quickPresets &&
            field.quickPresets.length > 0;
          return (
            <div className="space-y-1.5">
              {showCues && (
                <div className="flex items-center gap-1 flex-wrap" aria-label="Insert section heading">
                  <span className="text-[10px] font-medium text-[#7B8D98] dark:text-[#6E8591] mr-0.5">
                    Cues:
                  </span>
                  {field.quickPresets!.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        const sep = val.trim() ? '\n' : '';
                        const next = `${val}${sep}${preset}: `;
                        setTextDrafts((prev) => ({ ...prev, [field.id]: next }));
                        onUpdateFact(field.id, {
                          factState: resolveTextFactState(currentState, next),
                          value: next,
                        });
                      }}
                      className="px-1.5 py-0.5 rounded-md border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[10px] font-medium text-[#526571] dark:text-[#A3B4BE] hover:border-[#0F6B66] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                id={`input-${field.id}`}
                rows={densityMode === 'simple' ? 1 : 3}
                disabled={isReadOnly}
                value={val}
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
                className={`w-full p-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/75 focus:outline-none focus:border-[#0F6B66] dark:focus:border-[#5EEAD4] disabled:opacity-65 resize-y ${
                  densityMode === 'simple' ? 'min-h-[42px]' : 'min-h-[76px]'
                }`}
              />
            </div>
          );
        })()}

        {/* Radio Inline (Real Radio Dot Pills) */}
        {spec.mode === 'radio_inline' && (
          <RadioInlineGroup
            label={field.label}
            value={existingFact?.factState === 'present' ? String(existingFact.value ?? '') : ''}
            options={field.options ?? []}
            disabled={isReadOnly}
            onChange={(nextVal) => {
              if (isReadOnly) return;
              onUpdateFact(field.id, { factState: 'present', value: nextVal });
            }}
          />
        )}

        {/* Segmented Pills */}
        {spec.mode === 'segmented' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={field.label}>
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
                    onUpdateFact(field.id, { factState: 'present', value: opt.value });
                  }}
                  className={`cq-press h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-55`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Laterality (Compact 4-pill switcher) */}
        {spec.mode === 'laterality' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1" role="group" aria-label={field.label}>
            {[
              { value: 'Left', label: 'L' },
              { value: 'Right', label: 'R' },
              { value: 'Bilateral', label: 'B/L' },
              { value: 'Not applicable', label: 'N/A' },
            ].map((opt) => {
              const isNA = opt.value === 'Not applicable';
              const selected = isNA
                ? currentState === 'not_applicable'
                : currentState === 'present' && String(existingFact?.value ?? '') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.value}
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
                  className={`cq-press h-8 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-55`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Radio Cards (2-column compact visual radio cards with dot indicator) */}
        {spec.mode === 'radio_cards' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" role="radiogroup" aria-label={field.label}>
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
                    onUpdateFact(field.id, { factState: 'present', value: opt.value });
                  }}
                  className={`cq-press p-2.5 rounded-lg border text-left flex items-start gap-2 transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] dark:border-[#72C8C0]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                  } disabled:opacity-55`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected
                        ? 'border-[#0F6B66] dark:border-[#5EEAD4]'
                        : 'border-[#9FB0BA] dark:border-[#4F6875]'
                    }`}
                  >
                    {selected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B66] dark:bg-[#5EEAD4]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-headline text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                      {opt.label}
                    </div>
                    {opt.helpText && (
                      <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE] leading-tight mt-0.5">
                        {opt.helpText}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Checkbox Group (Multi-select visual checkboxes) */}
        {spec.mode === 'checkbox_group' && (
          <CheckboxGroup
            label={field.label}
            selectedTokens={
              typeof existingFact?.value === 'string' && existingFact.value.trim()
                ? existingFact.value.split(',').map((s) => s.trim())
                : []
            }
            options={field.options ?? []}
            columns={(field.options?.length ?? 0) >= 6 ? 3 : 2}
            disabled={isReadOnly}
            onChange={(nextLabels) => {
              if (isReadOnly) return;
              onUpdateFact(field.id, {
                factState: nextLabels.length > 0 ? 'present' : 'not_entered',
                value: nextLabels.length > 0 ? nextLabels.join(', ') : null,
              });
            }}
          />
        )}

        {/* Region select (Compact anatomical chip grid) */}
        {spec.mode === 'region_select' && (
          <div className="flex flex-wrap gap-1" role="group" aria-label={field.label}>
            {(field.options ?? []).map((opt) => {
              const selected =
                existingFact?.factState === 'present' &&
                (String(existingFact.value ?? '') === opt.value ||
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
                    onUpdateFact(field.id, { factState: 'present', value: opt.label });
                  }}
                  className={`cq-press h-7 px-2 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                  } disabled:opacity-55`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Styled Portaled SelectDropdown */}
        {spec.mode === 'select' && (
          <SelectDropdown
            testId={`select-${field.id}`}
            ariaLabel={field.label}
            size="sm"
            minWidthClass="w-full"
            className="w-full"
            value={
              existingFact?.factState === 'present' && typeof existingFact.value === 'string'
                ? existingFact.value
                : ''
            }
            placeholder="Choose option…"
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

        {/* Compact Date Picker */}
        {spec.mode === 'date' && (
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
            className="h-9 w-full px-3 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
          />
        )}

        {/* Compact Duration (number + unit pills inline) */}
        {spec.mode === 'duration' && (() => {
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
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                id={`input-${field.id}`}
                type="number"
                min="0"
                step="1"
                disabled={isReadOnly}
                value={numPart}
                placeholder="0"
                onChange={(e) => !isReadOnly && commitDuration(e.target.value, unitPart)}
                className="h-8 w-16 px-2 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code font-bold text-center text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
              />
              <div className="flex flex-wrap gap-1">
                {units.map((u) => (
                  <button
                    key={u}
                    type="button"
                    disabled={isReadOnly}
                    aria-pressed={unitPart === u}
                    onClick={() => !isReadOnly && commitDuration(numPart, u)}
                    className={`h-7 px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      unitPart === u
                        ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66]'
                        : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Clean inline state control (zero floating popovers overlapping options) */}
        <FactStateSelector
          compact
          mode={spec.mode === 'fact_sign' ? 'sign' : 'minimal'}
          fieldLabel={field.label}
          value={currentState}
          applicableStates={field.applicableFactStates}
          primaryStates={field.primaryFactStates}
          onChange={handleStateOnlyChange}
          disabled={isReadOnly}
        />

        {/* Expandable detail note for fact_sign */}
        {noteVisible && (
          <input
            type="text"
            disabled={isReadOnly}
            value={detailNoteDrafts[field.id] ?? existingFact?.detailNote ?? ''}
            aria-label={`${field.label} detail note`}
            placeholder="Optional detail (site, grade, pitting…)"
            onChange={(e) => handleDetailNoteChange(e.target.value)}
            onBlur={() => fieldBuffer.flushKey(`note:${field.id}`)}
            className="h-8 w-full px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-65"
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Read-Only / Quick-to-Long Notice */}
      {isReadOnly && (
        <div
          role="region"
          aria-label="Read-only synthetic sample notice"
          className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/60 border border-[#A86B16]/40 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B4208] dark:text-[#FFF4DF]"
        >
          <span>
            <strong>SYNTHETIC SAMPLE (read-only)</strong> — clone to edit states &amp; sliders.
          </span>
          <button
            type="button"
            onClick={onCloneSyntheticSample}
            data-testid="workspace-clone-sample-btn"
            className="h-8 px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit local copy</span>
          </button>
        </div>
      )}

      {!isReadOnly && record.caseType === 'quick' && (
        <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/40 border border-[#0F6B66]/25 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#084E4A] dark:text-[#D2F2EE]">
          <span>
            <strong>90s Quick Note</strong> — expand anytime without losing entries.
          </span>
          <button
            type="button"
            onClick={onConvertQuickToLong}
            data-testid="convert-to-long-case-btn"
            className="h-8 px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Expand to Long Case</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Sleek single-line Case Label + Simple/Detailed Mode Switcher */}
      <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-1.5 flex items-center gap-2">
        <ShieldAlert
          className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#5EEAD4] shrink-0"
          aria-hidden="true"
        />
        <label htmlFor="case-title-input" className="sr-only">
          Non-identifying Case Label (No patient names or UHID)
        </label>
        <input
          id="case-title-input"
          type="text"
          maxLength={200}
          disabled={isReadOnly}
          value={titleDraft}
          placeholder="Case label (de-identified — e.g., Exertional dyspnoea ward practice)"
          onChange={(e) => {
            const nextTitle = e.target.value.slice(0, 200);
            setTitleDraft(nextTitle);
            fieldBuffer.schedule('__title__', () => onUpdateTitle(nextTitle));
          }}
          onBlur={() => fieldBuffer.flushKey('__title__')}
          className="h-8 flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-medium text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#7B8D98] dark:placeholder:text-[#6E8591] focus:outline-none disabled:opacity-70"
        />
        <div
          role="group"
          aria-label="Form view mode"
          className="inline-flex items-center p-0.5 rounded-lg bg-[#EEF3F4] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] shrink-0"
        >
          <button
            type="button"
            data-testid="capture-mode-simple"
            aria-pressed={densityMode === 'simple'}
            onClick={() => setDensityMode('simple')}
            className={`h-6 px-2 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
              densityMode === 'simple'
                ? 'bg-white dark:bg-[#182A33] text-[#084E4A] dark:text-[#D2F2EE] shadow-xs'
                : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]'
            }`}
          >
            Simple
          </button>
          <button
            type="button"
            data-testid="capture-mode-detailed"
            aria-pressed={densityMode === 'detailed'}
            onClick={() => setDensityMode('detailed')}
            className={`h-6 px-2 rounded-md text-[10px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer ${
              densityMode === 'detailed'
                ? 'bg-white dark:bg-[#182A33] text-[#084E4A] dark:text-[#D2F2EE] shadow-xs'
                : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]'
            }`}
          >
            <SlidersHorizontal className="w-2.5 h-2.5 hidden sm:inline" aria-hidden="true" />
            <span>Detailed</span>
          </button>
        </div>
        <span className="hidden md:inline-block font-mono-code text-[10px] font-semibold text-[#526571] dark:text-[#A3B4BE] whitespace-nowrap shrink-0 pl-1">
          {completeness.resolvedFields}/{completeness.totalFields}
        </span>
      </div>

      {/* Compressed Phase Switcher (turns 6–8 steps into 3 calm phases) */}
      {sectionPhases.length > 1 && (
        <div
          role="group"
          aria-label="Case phases"
          className="flex items-center gap-1.5 overflow-x-auto cq-scroller-x pb-0.5"
        >
          {sectionPhases.map((phase, pIdx) => {
            const isActivePhase = phase.key === currentPhaseKey;
            const phaseResolved = phase.sections.reduce((acc, s) => {
              const st = completeness.sections.find((x) => x.section.id === s.id);
              return acc + (st?.resolvedFields ?? 0);
            }, 0);
            const phaseTotal = phase.sections.reduce((acc, s) => {
              const st = completeness.sections.find((x) => x.section.id === s.id);
              return acc + (st?.totalFields ?? 0);
            }, 0);
            return (
              <button
                key={phase.key}
                type="button"
                data-testid={`phase-tab-${phase.key}`}
                aria-pressed={isActivePhase}
                onClick={() => handleSelectSectionSafe(phase.sections[0].id)}
                className={`cq-press h-8 px-3 rounded-lg border text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  isActivePhase
                    ? 'cq-tab-active'
                    : 'bg-white/90 dark:bg-[#112028]/90 text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
                }`}
              >
                <span className="font-mono-code text-[10px] opacity-80">{pIdx + 1}</span>
                <span>{phase.label}</span>
                <span className="font-mono-code text-[10px] opacity-80 tabular-nums">
                  {phaseResolved}/{phaseTotal}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Horizontal Step Strip (Mobile + when rail collapsed; hidden if phase has only 1 step) */}
      {(() => {
        const stripSections =
          sectionPhases.length > 1
            ? sectionPhases.find((p) => p.key === currentPhaseKey)?.sections ?? sortedSections
            : sortedSections;
        if (sectionPhases.length > 1 && stripSections.length <= 1) return null;
        return (
          <div
            role="tablist"
            aria-label="Clinical capture sections"
            className={`flex items-center gap-1 overflow-x-auto cq-scroller-x pb-0.5 ${
              showSectionRail ? 'lg:hidden' : ''
            }`}
          >
            {stripSections.map((sec) => {
              const idx = sortedSections.findIndex((s) => s.id === sec.id);
              const secStats = completeness.sections.find((s) => s.section.id === sec.id);
              const isActive = sec.id === currentSection.id;
              const done =
                (secStats?.totalFields ?? 0) > 0 &&
                (secStats?.resolvedFields ?? 0) >= (secStats?.totalFields ?? 0);
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectSectionSafe(sec.id)}
                  className={`cq-press h-7 px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition-all inline-flex items-center gap-1 cursor-pointer ${
                    isActive
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/65 text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/45'
                      : 'bg-white/90 dark:bg-[#112028]/90 text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46]'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full text-[9px] font-mono-code font-bold inline-flex items-center justify-center ${
                      isActive || done
                        ? 'bg-[#0F6B66]/15 dark:bg-[#5EEAD4]/20 text-[#084E4A] dark:text-[#D2F2EE]'
                        : 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{sec.shortTitle}</span>
                  <span className="font-mono-code text-[9px] opacity-80">
                    {secStats?.resolvedFields ?? 0}/{secStats?.totalFields ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* Main Responsive Grid */}
      <div
        className={`grid grid-cols-1 gap-4 items-start ${
          showSectionRail && showContextPanel
            ? 'lg:grid-cols-[192px_minmax(0,1.618fr)] xl:grid-cols-[192px_minmax(0,1.618fr)_230px]'
            : showSectionRail
              ? 'lg:grid-cols-[192px_minmax(0,1.618fr)]'
              : showContextPanel
                ? 'xl:grid-cols-[minmax(0,1.618fr)_230px]'
                : ''
        }`}
      >
        {/* Ultra-compact Left Section Navigator grouped by Phase */}
        {showSectionRail && (
          <nav
            aria-label="Case sections"
            className="hidden lg:flex flex-col gap-2 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-2 sticky top-28"
          >
            {sectionPhases.map((phase) => (
              <div key={phase.key} className="flex flex-col gap-0.5">
                <div className="px-2 pt-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7B8D98] dark:text-[#6E8591]">
                  {phase.label}
                </div>
                {phase.sections.map((sec) => {
                  const idx = sortedSections.findIndex((s) => s.id === sec.id);
                  const secStats = completeness.sections.find((s) => s.section.id === sec.id);
                  const isActive = sec.id === currentSection.id;
                  const resolved = secStats?.resolvedFields ?? 0;
                  const total = secStats?.totalFields ?? 0;
                  const pct = total > 0 ? Math.round((resolved / total) * 100) : 0;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => handleSelectSectionSafe(sec.id)}
                      className={`px-2 py-1.5 rounded-lg text-left text-xs font-semibold transition-colors flex flex-col gap-1 cursor-pointer ${
                        isActive
                          ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE]'
                          : 'text-[#526571] dark:text-[#A3B4BE] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span className="truncate">
                          {idx + 1}. {sec.shortTitle}
                        </span>
                        <span className="font-mono-code text-[10px] tabular-nums shrink-0 opacity-85">
                          {resolved}/{total}
                        </span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-[#DFE7E7]/80 dark:bg-[#263B46]/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F6B66] dark:bg-[#5EEAD4] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        )}

        {/* Center Clinical Form Column */}
        <div className="flex flex-col gap-2.5 min-w-0">
          {/* Compact Section Header Bar */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {currentSection.title}
                </h2>
                <span className="font-mono-code text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]">
                  {currentSectionIdx + 1}/{sortedSections.length}
                </span>
              </div>
              {densityMode === 'detailed' && (
                <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug mt-0.5">
                  {currentSection.description}
                </p>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowSectionRail((p) => !p)}
                title={showSectionRail ? 'Hide steps sidebar' : 'Show steps sidebar'}
                aria-label={showSectionRail ? 'Hide steps sidebar' : 'Show steps sidebar'}
                className="w-8 h-8 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] inline-flex items-center justify-center cursor-pointer"
              >
                <PanelLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setShowContextPanel((p) => !p)}
                title={showContextPanel ? 'Hide safety notes' : 'Show safety notes'}
                aria-label={showContextPanel ? 'Hide safety notes' : 'Show safety notes'}
                className={`hidden xl:inline-flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer ${
                  showContextPanel
                    ? 'border-[#0F6B66] bg-[#E6F3F1] dark:bg-[#084E4A]/50 text-[#0F6B66] dark:text-[#5EEAD4]'
                    : 'border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]'
                }`}
              >
                <PanelRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {currentSection.isUserWrittenOnly && (
            <div className="rounded-lg bg-[#EAF2F9] dark:bg-[#1E4768]/40 border border-[#356F9D]/25 px-3 py-1.5 flex items-center gap-2 text-[11px] text-[#1E4768] dark:text-[#D6EBFA]">
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>User-written only — zero auto-generated diagnoses or prescriptions.</span>
            </div>
          )}
          {currentSection.isSensitive && (
            <div className="rounded-lg bg-[#FFF4DF]/80 dark:bg-[#5C3804]/40 border border-[#A86B16]/30 px-3 py-1.5 flex items-center gap-2 text-[11px] text-[#6B4208] dark:text-[#FFF4DF]">
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sensitive section — optional. Keep all patient identifiers out.</span>
            </div>
          )}

          {/* Patient Basics Card (visible on Step 1 by default, collapsible anytime) */}
          {currentSectionIdx === 0 && (
            <section
              aria-label="Patient basic details"
              data-testid="patient-basics-card"
              className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={patientBasicsExpanded}
                onClick={() => setPatientBasicsExpanded((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left bg-[#F7F9F8]/80 dark:bg-[#0E1B22] hover:bg-[#EEF3F4]/70 dark:hover:bg-[#14252E] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="font-headline text-[13px] font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Patient Details
                  </span>
                  <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    (Initials recommended for privacy)
                  </span>
                </div>
                {patientBasicsExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#526571] shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#526571] shrink-0" aria-hidden="true" />
                )}
              </button>

              {patientBasicsExpanded && (
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                  {([
                    {
                      id: PATIENT_BASIC_FIELD_IDS.name,
                      label: 'Name / Initials',
                      badge: 'Optional',
                      badgeCls: 'bg-[#F2F5F6] dark:bg-[#192830] text-[#526571] dark:text-[#98ACB7] border-[#DFE7E7] dark:border-[#263B46]',
                      placeholder: 'e.g., R.K. (or full name for logbook)',
                      type: 'text',
                    },
                    {
                      id: PATIENT_BASIC_FIELD_IDS.age,
                      label: 'Age',
                      badge: 'Good to have',
                      badgeCls: 'bg-[#FFF6E5] dark:bg-[#453110] text-[#8A5A00] dark:text-[#FCD38D] border-[#F2D399] dark:border-[#6B4A14]',
                      placeholder: 'e.g., 45 yrs / 6 mo',
                      type: 'text',
                    },
                    {
                      id: PATIENT_BASIC_FIELD_IDS.sex,
                      label: 'Sex',
                      badge: 'Good to have',
                      badgeCls: 'bg-[#FFF6E5] dark:bg-[#453110] text-[#8A5A00] dark:text-[#FCD38D] border-[#F2D399] dark:border-[#6B4A14]',
                      type: 'sex_select',
                    },
                    {
                      id: PATIENT_BASIC_FIELD_IDS.occupation,
                      label: 'Occupation',
                      badge: 'Optional',
                      badgeCls: 'bg-[#F2F5F6] dark:bg-[#192830] text-[#526571] dark:text-[#98ACB7] border-[#DFE7E7] dark:border-[#263B46]',
                      placeholder: 'e.g., Teacher, Farmer, Student',
                      type: 'text',
                    },
                    {
                      id: PATIENT_BASIC_FIELD_IDS.residence,
                      label: 'City / Residence',
                      badge: 'Optional',
                      badgeCls: 'bg-[#F2F5F6] dark:bg-[#192830] text-[#526571] dark:text-[#98ACB7] border-[#DFE7E7] dark:border-[#263B46]',
                      placeholder: 'e.g., Pune / Rural district',
                      type: 'text',
                    },
                    {
                      id: PATIENT_BASIC_FIELD_IDS.informant,
                      label: 'Informant & Reliability',
                      badge: 'Good to have',
                      badgeCls: 'bg-[#FFF6E5] dark:bg-[#453110] text-[#8A5A00] dark:text-[#FCD38D] border-[#F2D399] dark:border-[#6B4A14]',
                      placeholder: 'e.g., Self (Reliable)',
                      type: 'text',
                    },
                  ] as const).map((item) => {
                    const existing = record.facts[item.id];
                    const curVal =
                      textDrafts[item.id] !== undefined
                        ? textDrafts[item.id]
                        : typeof existing?.value === 'string'
                          ? existing.value
                          : '';
                    return (
                      <div key={item.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <label
                            htmlFor={`basic-${item.id}`}
                            className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
                          >
                            {item.label}
                          </label>
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold ${item.badgeCls}`}>
                            {item.badge}
                          </span>
                        </div>
                        {item.type === 'sex_select' ? (
                          <select
                            id={`basic-${item.id}`}
                            disabled={isReadOnly}
                            value={curVal}
                            onChange={(e) => {
                              const next = e.target.value;
                              setTextDrafts((prev) => ({ ...prev, [item.id]: next }));
                              onUpdateFact(item.id, {
                                factState: next ? 'present' : 'not_entered',
                                value: next || null,
                              });
                            }}
                            className="h-9 w-full px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66] disabled:opacity-65"
                          >
                            <option value="">Select…</option>
                            <option value="Female">Female</option>
                            <option value="Male">Male</option>
                            <option value="Other">Other</option>
                          </select>
                        ) : (
                          <input
                            id={`basic-${item.id}`}
                            type="text"
                            disabled={isReadOnly}
                            value={curVal}
                            placeholder={item.placeholder}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setTextDrafts((prev) => ({ ...prev, [item.id]: raw }));
                              fieldBuffer.schedule(`text:${item.id}`, () => {
                                onUpdateFact(item.id, {
                                  factState: raw.trim() ? 'present' : 'not_entered',
                                  value: raw.trim() ? raw.trim() : null,
                                });
                              });
                            }}
                            onBlur={() => fieldBuffer.flushKey(`text:${item.id}`)}
                            className="h-9 w-full px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]/65 focus:outline-none focus:border-[#0F6B66] disabled:opacity-65"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Compact 2-Column Smart Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-start">
            {visibleSectionFields.map(renderFieldControl)}
          </div>

          {/* Progressive Disclosure Expander for Secondary / Optional Fields in Simple Mode */}
          {densityMode === 'simple' && optionalHiddenFields.length > 0 && (
            <button
              type="button"
              data-testid="toggle-optional-fields-btn"
              aria-expanded={optionalExpanded}
              onClick={() =>
                setExpandedOptionalBySection((prev) => ({
                  ...prev,
                  [currentSection.id]: !optionalExpanded,
                }))
              }
              className="w-full h-9 px-3 rounded-xl border border-dashed border-[#CBD8DA] dark:border-[#263B46] bg-white/70 dark:bg-[#112028]/70 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:border-[#0F6B66] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>
                {optionalExpanded
                  ? `Hide ${optionalHiddenFields.length} optional ${optionalHiddenFields.length === 1 ? 'field' : 'fields'}`
                  : `+ ${optionalHiddenFields.length} more optional ${optionalHiddenFields.length === 1 ? 'field' : 'fields'} (notes & extra signs)`}
              </span>
              {optionalExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}

          {/* Sleek Prev / Next Step Bar — final step proceeds straight to Output & Export */}
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={currentSectionIdx <= 0}
              onClick={() => handleSelectSectionSafe(sortedSections[currentSectionIdx - 1].id)}
              className="cq-press h-10 px-3.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
              Step {currentSectionIdx + 1} of {sortedSections.length}
            </span>
            {currentSectionIdx < sortedSections.length - 1 ? (
              <button
                type="button"
                data-testid="capture-next-step-btn"
                onClick={() => handleSelectSectionSafe(sortedSections[currentSectionIdx + 1].id)}
                className="cq-press h-10 px-4 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#0B534F]"
              >
                <span>Next step</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="capture-proceed-output-btn"
                onClick={() => {
                  fieldBuffer.flushAll();
                  onProceedToExport?.();
                }}
                className="cq-press h-10 px-4 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#0B534F] shadow-sm"
              >
                <span>Choose Summary &amp; Export</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Compact Section Feedback Strip */}
          {onSubmitSectionFeedback && (
            <div className="rounded-xl bg-[#EEF3F4]/70 dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  Note on <strong>{currentSection.shortTitle}</strong> template (saved locally)
                </span>
                <button
                  type="button"
                  data-testid="toggle-section-feedback-btn"
                  onClick={() => {
                    setFeedbackOpen((prev) => !prev);
                    setFeedbackSaved(false);
                  }}
                  className="h-7 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <MessageSquarePlus className="w-3 h-3" aria-hidden="true" />
                  <span>{feedbackOpen ? 'Hide' : 'Feedback'}</span>
                </button>
              </div>

              {feedbackSaved && (
                <p
                  role="status"
                  data-testid="section-feedback-saved-msg"
                  className="text-[11px] font-semibold text-[#2E7D5B] dark:text-[#6EE7B7]"
                >
                  Template note saved locally for future clinician review.
                </p>
              )}

              {feedbackOpen && (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="section-feedback-category"
                      className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]"
                    >
                      Category
                    </label>
                    <SelectDropdown<SectionFeedback['category']>
                      id="section-feedback-category"
                      testId="section-feedback-category"
                      ariaLabel="Template feedback category"
                      size="sm"
                      minWidthClass="min-w-[200px]"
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
                    placeholder="Suggest a missing field or clearer hint (no patient info)"
                    className="w-full p-2 rounded-lg bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF]"
                  />
                  {feedbackDeIdScan.hasLikelyIdentifiers && (
                    <p
                      role="alert"
                      className="text-[11px] font-semibold text-[#B64A42] dark:text-[#F2B8B5]"
                    >
                      Possible identifier detected ({feedbackDeIdScan.warnings[0]?.label}). Remove
                      patient-identifying text first.
                    </p>
                  )}
                  <div className="flex justify-end">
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
                      className="h-8 px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Save note
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Optional Toggleable Guidance Sidebar */}
        {showContextPanel && (
          <aside
            aria-label="Clinical capture guidance"
            className="hidden xl:flex flex-col gap-2.5 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3 sticky top-28 text-[11px]"
          >
            <h3 className="font-headline text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Safety Guardrails
            </h3>
            <p className="text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Blank fields always remain <strong>Not entered</strong> — never auto-filled as normal.
            </p>
            <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[#526571] dark:text-[#A3B4BE]">Resolved</span>
                <span className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {completeness.resolvedFields}/{completeness.totalFields}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#526571] dark:text-[#A3B4BE]">Open items</span>
                <span className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {completeness.unresolvedItems.length}
                </span>
              </div>
            </div>
            <p className="text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              No patient names, phone numbers, UHID, or ABHA IDs.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
};
