import type {
  CaseFact,
  FactState,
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

export interface CompletenessItem {
  fieldId: string;
  label: string;
  sectionId: string;
  sectionTitle: string;
  requirement: TemplateField['requirement'];
  factState: FactState;
}

export interface SectionCompleteness {
  section: TemplateSection;
  totalFields: number;
  resolvedFields: number;
  unresolvedFields: number;
  isComplete: boolean;
  summaryText: string;
}

export interface CompletenessReport {
  totalSections: number;
  completedSections: number;
  percentComplete: number;
  totalFields: number;
  resolvedFields: number;
  unresolvedItems: CompletenessItem[];
  groupedByState: Record<GapStateKey, CompletenessItem[]>;
  sections: SectionCompleteness[];
}

function getEffectiveState(fact: CaseFact | undefined): FactState {
  if (!fact) {
    return 'not_entered';
  }
  return fact.factState;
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
  let resolvedFieldsTotal = 0;

  const sortedFields = [...template.fields].sort((a, b) => a.displayOrder - b.displayOrder);

  for (const field of sortedFields) {
    const fact = facts[field.id];
    const state = getEffectiveState(fact);
    const meta = FACT_STATE_META[state];
    const section = sectionMap.get(field.sectionId);

    const item: CompletenessItem = {
      fieldId: field.id,
      label: field.label,
      sectionId: field.sectionId,
      sectionTitle: section?.shortTitle ?? field.sectionId,
      requirement: field.requirement,
      factState: state,
    };

    if (state !== 'present' && state !== 'negative') {
      groupedByState[state].push(item);
    }

    if (meta.isResolved) {
      resolvedFieldsTotal += 1;
    } else {
      unresolvedItems.push(item);
    }
  }

  const sections: SectionCompleteness[] = [...template.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const sectionFields = sortedFields.filter((f) => f.sectionId === section.id);
      let resolved = 0;
      let unresolved = 0;
      let notExaminedCount = 0;
      let notEnteredCount = 0;

      for (const field of sectionFields) {
        const state = getEffectiveState(facts[field.id]);
        if (FACT_STATE_META[state].isResolved) {
          resolved += 1;
        } else {
          unresolved += 1;
          if (state === 'not_examined') notExaminedCount += 1;
          if (state === 'not_entered') notEnteredCount += 1;
        }
      }

      const isComplete = sectionFields.length > 0 && unresolved === 0;
      let summaryText = `${resolved} of ${sectionFields.length} entered`;
      if (isComplete) {
        summaryText = 'All items recorded';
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
        isComplete,
        summaryText,
      };
    });

  const completedSections = sections.filter((s) => s.isComplete).length;
  const totalFields = sortedFields.length;
  const percentComplete =
    totalFields === 0 ? 0 : Math.round((resolvedFieldsTotal / totalFields) * 100);

  return {
    totalSections: sections.length,
    completedSections,
    percentComplete,
    totalFields,
    resolvedFields: resolvedFieldsTotal,
    unresolvedItems,
    groupedByState,
    sections,
  };
}
