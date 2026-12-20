import type {
  CaseFact,
  FactState,
  FieldImportance,
  TemplateDefinition,
  TemplateField,
  TemplateSection,
} from '@casequill/schemas';
import { FACT_STATE_META } from './factStates.ts';

export type GapStateKey =
  | 'not_entered'
  | 'not_asked'
  | 'not_examined'
  | 'not_available'
  | 'not_applicable'
  | 'needs_review'
  | 'conflicting';

export type SectionStatus =
  | 'complete'
  | 'partially_complete'
  | 'needs_attention'
  | 'not_started'
  | 'not_applicable';

export interface CompletenessItem {
  fieldId: string;
  label: string;
  sectionId: string;
  sectionTitle: string;
  requirement: TemplateField['requirement'];
  importance: FieldImportance;
  factState: FactState;
}

export interface SectionCompleteness {
  section: TemplateSection;
  totalFields: number;
  resolvedFields: number;
  unresolvedFields: number;
  skippedConditionalFields: number;
  essentialMissingCount: number;
  isComplete: boolean;
  status: SectionStatus;
  summaryText: string;
}

export interface ExportClassification {
  blockers: CompletenessItem[];
  importantToReview: CompletenessItem[];
  optionalMissing: CompletenessItem[];
  explicitlyUnavailable: CompletenessItem[];
  hasBlockers: boolean;
  hasImportantWarnings: boolean;
  verdictMessage: string;
}

export interface CompletenessReport {
  totalSections: number;
  completedSections: number;
  partiallyCompletedSections: number;
  percentComplete: number;
  totalFields: number;
  resolvedFields: number;
  skippedConditionalFields: number;
  unresolvedItems: CompletenessItem[];
  groupedByState: Record<GapStateKey, CompletenessItem[]>;
  sections: SectionCompleteness[];
  exportClassification: ExportClassification;
}

function getEffectiveState(fact: CaseFact | undefined): FactState {
  if (!fact) {
    return 'not_entered';
  }
  return fact.factState;
}

export function getEffectiveImportance(field: TemplateField): FieldImportance {
  if (field.importance) return field.importance;
  if (field.requirement === 'required') return 'essential';
  if (field.requirement === 'conditional') return 'conditional';
  return 'optional';
}

/**
 * Deterministic, documented conditional visibility check.
 * Never infers diagnoses or clinical meaning — only evaluates explicit user input.
 */
export function isFieldConditionMet(
  field: TemplateField,
  facts: Record<string, CaseFact>,
): boolean {
  const rule = field.conditionalRule;
  if (!rule) return true;

  const targetFact = facts[rule.fieldId];
  const targetState = getEffectiveState(targetFact);

  if (rule.isState && rule.isState.length > 0) {
    if (!rule.isState.includes(targetState)) {
      return false;
    }
  }

  if (rule.equals !== undefined) {
    if (!targetFact || targetFact.factState !== 'present') {
      return false;
    }
    const rawValue = targetFact.value;
    const expectedList = Array.isArray(rule.equals) ? rule.equals : [rule.equals];
    if (typeof rawValue === 'string') {
      const tokens = rawValue.split(',').map((s) => s.trim());
      if (!expectedList.some((exp) => rawValue === exp || tokens.includes(exp))) {
        return false;
      }
    } else if (rawValue === null || !expectedList.includes(String(rawValue))) {
      return false;
    }
  }

  return true;
}

export function evaluateCompleteness(
  template: TemplateDefinition,
  facts: Record<string, CaseFact>,
): CompletenessReport {
  const groupedByState: Record<GapStateKey, CompletenessItem[]> = {
    not_entered: [],
    not_asked: [],
    not_examined: [],
    not_available: [],
    not_applicable: [],
    needs_review: [],
    conflicting: [],
  };

  const sectionMap = new Map<string, TemplateSection>();
  for (const section of template.sections) {
    sectionMap.set(section.id, section);
  }

  const unresolvedItems: CompletenessItem[] = [];
  const blockers: CompletenessItem[] = [];
  const importantToReview: CompletenessItem[] = [];
  const optionalMissing: CompletenessItem[] = [];
  const explicitlyUnavailable: CompletenessItem[] = [];

  let resolvedFieldsTotal = 0;
  let skippedConditionalFields = 0;

  const sortedFields = [...template.fields].sort((a, b) => a.displayOrder - b.displayOrder);
  const applicableFields: TemplateField[] = [];

  for (const field of sortedFields) {
    if (!isFieldConditionMet(field, facts)) {
      skippedConditionalFields += 1;
      continue;
    }
    applicableFields.push(field);

    const fact = facts[field.id];
    const state = getEffectiveState(fact);
    const meta = FACT_STATE_META[state];
    const section = sectionMap.get(field.sectionId);
    const importance = getEffectiveImportance(field);

    const item: CompletenessItem = {
      fieldId: field.id,
      label: field.label,
      sectionId: field.sectionId,
      sectionTitle: section?.shortTitle ?? field.sectionId,
      requirement: field.requirement,
      importance,
      factState: state,
    };

    if (state !== 'present' && state !== 'negative') {
      groupedByState[state].push(item);
    }

    if (meta.isResolved) {
      resolvedFieldsTotal += 1;
      if (state === 'not_applicable') {
        explicitlyUnavailable.push(item);
      }
    } else {
      unresolvedItems.push(item);

      if (state === 'conflicting' || state === 'needs_review') {
        importantToReview.push(item);
      } else if (
        state === 'not_asked' ||
        state === 'not_examined' ||
        state === 'not_available'
      ) {
        explicitlyUnavailable.push(item);
        if (importance === 'essential') {
          importantToReview.push(item);
        }
      } else if (state === 'not_entered') {
        if (importance === 'essential') {
          blockers.push(item);
        } else if (importance === 'recommended' || importance === 'conditional') {
          importantToReview.push(item);
        } else {
          optionalMissing.push(item);
        }
      }
    }
  }

  const sections: SectionCompleteness[] = [...template.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const allSectionFields = sortedFields.filter((f) => f.sectionId === section.id);
      const sectionFields = allSectionFields.filter((f) => isFieldConditionMet(f, facts));
      const skippedInSection = allSectionFields.length - sectionFields.length;

      let resolved = 0;
      let unresolved = 0;
      let notExaminedCount = 0;
      let notEnteredCount = 0;
      let essentialMissingCount = 0;
      let attentionFlagCount = 0;
      let allNotApplicable = sectionFields.length > 0;

      for (const field of sectionFields) {
        const state = getEffectiveState(facts[field.id]);
        if (state !== 'not_applicable') allNotApplicable = false;

        if (FACT_STATE_META[state].isResolved) {
          resolved += 1;
        } else {
          unresolved += 1;
          if (state === 'not_examined') notExaminedCount += 1;
          if (state === 'not_entered') notEnteredCount += 1;
          if (state === 'conflicting' || state === 'needs_review') attentionFlagCount += 1;
          if (getEffectiveImportance(field) === 'essential') essentialMissingCount += 1;
        }
      }

      const isComplete = sectionFields.length > 0 && unresolved === 0;
      let status: SectionStatus;
      if (sectionFields.length === 0 || allNotApplicable) {
        status = 'not_applicable';
      } else if (isComplete) {
        status = 'complete';
      } else if (attentionFlagCount > 0 || (essentialMissingCount > 0 && resolved > 0)) {
        status = 'needs_attention';
      } else if (resolved === 0) {
        status = 'not_started';
      } else {
        status = 'partially_complete';
      }

      let summaryText = `${resolved} of ${sectionFields.length} entered`;
      if (status === 'not_applicable') {
        summaryText = 'Not applicable';
      } else if (isComplete) {
        summaryText = 'All items recorded';
      } else if (attentionFlagCount > 0) {
        summaryText = `${attentionFlagCount} item${attentionFlagCount === 1 ? '' : 's'} need review`;
      } else if (notExaminedCount > 0) {
        summaryText = `${notExaminedCount} item${notExaminedCount === 1 ? '' : 's'} marked Not examined`;
      } else if (resolved === 0) {
        summaryText = 'Not entered yet';
      } else if (notEnteredCount > 0) {
        summaryText = `${unresolved} item${unresolved === 1 ? '' : 's'} open for review`;
      }

      return {
        section,
        totalFields: sectionFields.length,
        resolvedFields: resolved,
        unresolvedFields: unresolved,
        skippedConditionalFields: skippedInSection,
        essentialMissingCount,
        isComplete,
        status,
        summaryText,
      };
    });

  const completedSections = sections.filter((s) => s.isComplete).length;
  const partiallyCompletedSections = sections.filter(
    (s) => s.status === 'partially_complete' || s.status === 'needs_attention',
  ).length;
  const totalFields = applicableFields.length;
  const percentComplete =
    totalFields === 0 ? 0 : Math.round((resolvedFieldsTotal / totalFields) * 100);

  const hasBlockers = blockers.length > 0;
  const hasImportantWarnings = importantToReview.length > 0;
  const verdictMessage =
    hasBlockers || hasImportantWarnings
      ? 'Some important information is still missing. Review it before exporting.'
      : 'Your case is ready for review.';

  return {
    totalSections: sections.length,
    completedSections,
    partiallyCompletedSections,
    percentComplete,
    totalFields,
    resolvedFields: resolvedFieldsTotal,
    skippedConditionalFields,
    unresolvedItems,
    groupedByState,
    sections,
    exportClassification: {
      blockers,
      importantToReview,
      optionalMissing,
      explicitlyUnavailable,
      hasBlockers,
      hasImportantWarnings,
      verdictMessage,
    },
  };
}
