import { getFactStateLabel } from '@casequill/domain';
import type {
  CaseFact,
  ComplaintEntry,
  FactState,
  InvestigationEntry,
  LocalCaseRecord,
  TemplateDefinition,
  TemplateField,
} from '@casequill/schemas';

export interface ComposedFieldLine {
  fieldId: string;
  label: string;
  factState: FactState;
  renderedText: string;
  isGap: boolean;
}

export interface ComposedSection {
  sectionId: string;
  title: string;
  lines: ComposedFieldLine[];
}

export interface ComposedCaseSheet {
  caseRef: string;
  title: string;
  departmentName: string;
  templateName: string;
  templateVersion: number;
  reviewNotice: string;
  isSyntheticSample: boolean;
  composedAt: string;
  disclaimer: string;
  sections: ComposedSection[];
}

export interface ComposedISBAR {
  caseRef: string;
  safetyBanner: string;
  identify: { state: 'entered'; text: string };
  situation: { state: 'entered' | 'not_entered'; text: string };
  background: { state: 'entered' | 'not_entered'; text: string };
  assessment: { state: 'entered' | 'not_entered'; text: string };
  request: { state: 'entered' | 'not_entered'; text: string };
}

export interface ComposedCueCard {
  caseRef: string;
  title: string;
  chiefComplaints: string[];
  vitals: Array<{ label: string; value: string }>;
  positiveFindings: string[];
  pertinentNegatives: string[];
  footerNotice: string;
}

export interface PresentationSlide {
  sectionId: string;
  stepNumber: number;
  totalSteps: number;
  heading: string;
  bodyLines: string[];
}

function isComplaintList(val: unknown): val is ComplaintEntry[] {
  return (
    Array.isArray(val) &&
    val.every((item) => typeof item === 'object' && item !== null && 'complaint' in item)
  );
}

function isInvestigationList(val: unknown): val is InvestigationEntry[] {
  return (
    Array.isArray(val) &&
    val.every((item) => typeof item === 'object' && item !== null && 'testName' in item)
  );
}

export function formatFactLine(field: TemplateField, fact: CaseFact | undefined): ComposedFieldLine {
  const state: FactState = fact?.factState ?? 'not_entered';
  const stateLabel = getFactStateLabel(state);

  if (!fact || state === 'not_entered') {
    return {
      fieldId: field.id,
      label: field.label,
      factState: 'not_entered',
      renderedText: 'Not entered',
      isGap: true,
    };
  }

  if (
    state === 'not_asked' ||
    state === 'not_examined' ||
    state === 'not_available' ||
    state === 'not_applicable'
  ) {
    const suffix = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : '';
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${stateLabel}${suffix}`,
      isGap: state !== 'not_applicable',
    };
  }

  if (state === 'negative') {
    if (typeof fact.value === 'string' && fact.value.trim() && fact.value.trim().toLowerCase() !== 'negative') {
      return {
        fieldId: field.id,
        label: field.label,
        factState: 'negative',
        renderedText: `Negative — ${fact.value.trim()}`,
        isGap: false,
      };
    }
    const detail = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : '';
    return {
      fieldId: field.id,
      label: field.label,
      factState: 'negative',
      renderedText: `Negative${detail}`,
      isGap: false,
    };
  }

  // present, needs_review, conflicting
  const prefix = state === 'needs_review' ? '[Needs review] ' : state === 'conflicting' ? '[Conflicting] ' : '';

  if (field.inputType === 'complaints_list' && isComplaintList(fact.value)) {
    const validComplaints = fact.value.filter((c) => c.complaint.trim().length > 0);
    if (validComplaints.length === 0) {
      return {
        fieldId: field.id,
        label: field.label,
        factState: 'not_entered',
        renderedText: 'Not entered',
        isGap: true,
      };
    }
    const formatted = validComplaints
      .map(
        (c, idx) =>
          `${idx + 1}. ${c.complaint.trim()}${c.duration.trim() ? ` — ${c.duration.trim()}` : ''}`,
      )
      .join('; ');
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${formatted}`,
      isGap: state !== 'present',
    };
  }

  if (field.inputType === 'investigations_list' && isInvestigationList(fact.value)) {
    const validInvestigations = fact.value.filter(
      (inv) => inv.testName.trim().length > 0 || inv.resultText.trim().length > 0,
    );
    if (validInvestigations.length === 0) {
      return {
        fieldId: field.id,
        label: field.label,
        factState: 'not_entered',
        renderedText: 'Not entered',
        isGap: true,
      };
    }
    const formatted = validInvestigations
      .map(
        (inv) =>
          `${inv.testName.trim() || 'Test'}: ${inv.resultText.trim() || 'Not entered'}${inv.unit?.trim() ? ` ${inv.unit.trim()}` : ''}${inv.enteredDate?.trim() ? ` (${inv.enteredDate.trim()})` : ''}`,
      )
      .join('; ');
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${formatted}`,
      isGap: state !== 'present',
    };
  }

  if (field.inputType === 'fact_sign') {
    const detail = fact.detailNote?.trim() ? ` — ${fact.detailNote.trim()}` : '';
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${stateLabel}${detail}`,
      isGap: state !== 'present',
    };
  }

  const rawValue =
    fact.value === null || fact.value === undefined ? '' : String(fact.value).trim();

  if (!rawValue) {
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: state === 'present' ? 'Not entered' : stateLabel,
      isGap: true,
    };
  }

  const unitSuffix = field.unit && !rawValue.includes(field.unit) ? ` ${field.unit}` : '';
  return {
    fieldId: field.id,
    label: field.label,
    factState: state,
    renderedText: `${prefix}${rawValue}${unitSuffix}`,
    isGap: state !== 'present',
  };
}

export function composeCaseSheet(
  record: LocalCaseRecord,
  template: TemplateDefinition,
): ComposedCaseSheet {
  const sortedSections = [...template.sections].sort((a, b) => a.order - b.order);
  const sortedFields = [...template.fields].sort((a, b) => a.displayOrder - b.displayOrder);

  const sections: ComposedSection[] = sortedSections.map((section) => {
    const sectionFields = sortedFields.filter((f) => f.sectionId === section.id);
    return {
      sectionId: section.id,
      title: section.title,
      lines: sectionFields.map((field) => formatFactLine(field, record.facts[field.id])),
    };
  });

  return {
    caseRef: record.caseRef,
    title: record.title.trim() || `Untitled ${template.name}`,
    departmentName: template.departmentName,
    templateName: template.name,
    templateVersion: template.version,
    reviewNotice: template.reviewNotice,
    isSyntheticSample: record.isSyntheticSample,
    composedAt: record.updatedAt,
    disclaimer: 'User-prepared learning/documentation note — verify before use',
    sections,
  };
}

/**
 * Deterministic source-only ISBAR composer (PRD Section 4.5).
 * Never invents Assessment, Recommendation/Request, diagnosis, or urgency.
 */
export function composeISBAR(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  presenterLabel?: string,
): ComposedISBAR {
  const identifyParts = [`Case ref ${record.caseRef}`, `${template.departmentName} (${template.name})`];
  if (presenterLabel?.trim()) {
    identifyParts.push(`Prepared by ${presenterLabel.trim()}`);
  }
  if (record.isSyntheticSample) {
    identifyParts.push('SYNTHETIC — NOT A REAL PATIENT');
  }

  const situationParts: string[] = [];
  const complaintsFact = record.facts['history.presenting_complaints'];
  if (complaintsFact?.factState === 'present' && isComplaintList(complaintsFact.value) && complaintsFact.value.length > 0) {
    situationParts.push(
      complaintsFact.value
        .map((c) => `${c.complaint}${c.duration.trim() ? ` (${c.duration.trim()})` : ''}`)
        .join(', '),
    );
  }
  const vitalsSummary: string[] = [];
  for (const vitalId of ['exam.vital_pulse', 'exam.vital_bp', 'exam.vital_spo2', 'exam.vital_temp']) {
    const field = template.fields.find((f) => f.id === vitalId);
    const fact = record.facts[vitalId];
    if (field && fact?.factState === 'present' && fact.value !== null && String(fact.value).trim()) {
      vitalsSummary.push(`${field.label} ${fact.value}${field.unit ? ` ${field.unit}` : ''}`);
    }
  }
  if (vitalsSummary.length > 0) {
    situationParts.push(`Vitals entered: ${vitalsSummary.join(', ')}.`);
  }
  const hpiFact = record.facts['history.hpi_course'];
  if (hpiFact?.factState === 'present' && typeof hpiFact.value === 'string' && hpiFact.value.trim()) {
    situationParts.push(hpiFact.value.trim());
  }

  const backgroundParts: string[] = [];
  for (const bgId of [
    'history.past_history',
    'history.personal_family_history',
    'history.medication_history',
    'history.allergy_history',
  ]) {
    const fact = record.facts[bgId];
    if (!fact) continue;
    if (
      (fact.factState === 'present' || fact.factState === 'negative') &&
      typeof fact.value === 'string' &&
      fact.value.trim()
    ) {
      backgroundParts.push(fact.value.trim());
    }
  }

  const assessmentFact = record.facts['assessment.user_assessment'];
  const assessmentText =
    assessmentFact?.factState === 'present' &&
    typeof assessmentFact.value === 'string' &&
    assessmentFact.value.trim()
      ? assessmentFact.value.trim()
      : '';

  const requestFact = record.facts['assessment.user_request_plan'];
  const requestText =
    requestFact?.factState === 'present' &&
    typeof requestFact.value === 'string' &&
    requestFact.value.trim()
      ? requestFact.value.trim()
      : '';

  return {
    caseRef: record.caseRef,
    safetyBanner: 'User-prepared handover draft — verify before use',
    identify: {
      state: 'entered',
      text: identifyParts.join(' • '),
    },
    situation: situationParts.length > 0
      ? { state: 'entered', text: situationParts.join(' ') }
      : { state: 'not_entered', text: 'Not entered' },
    background: backgroundParts.length > 0
      ? { state: 'entered', text: backgroundParts.join(' ') }
      : { state: 'not_entered', text: 'Not entered' },
    assessment: assessmentText
      ? { state: 'entered', text: assessmentText }
      : { state: 'not_entered', text: 'Not entered' },
    request: requestText
      ? { state: 'entered', text: requestText }
      : { state: 'not_entered', text: 'Not entered' },
  };
}

/**
 * Deterministic 30-second viva cue card (PRD Section 4.6).
 * Shows ONLY entered chief complaints, positive findings, pertinent negatives, and vitals.
 */
export function composeCueCard(
  record: LocalCaseRecord,
  template: TemplateDefinition,
): ComposedCueCard {
  const chiefComplaints: string[] = [];
  const complaintsFact = record.facts['history.presenting_complaints'];
  if (complaintsFact?.factState === 'present' && isComplaintList(complaintsFact.value)) {
    for (const c of complaintsFact.value) {
      chiefComplaints.push(`${c.complaint}${c.duration.trim() ? ` (${c.duration.trim()})` : ''}`);
    }
  }

  const vitals: Array<{ label: string; value: string }> = [];
  for (const field of template.fields) {
    if (!field.outputMappings.includes('cue_vitals')) continue;
    const fact = record.facts[field.id];
    if (fact?.factState === 'present' && fact.value !== null && String(fact.value).trim()) {
      vitals.push({
        label: field.label,
        value: `${fact.value}${field.unit ? ` ${field.unit}` : ''}`,
      });
    }
  }

  const positiveFindings: string[] = [];
  const pertinentNegatives: string[] = [];

  for (const field of template.fields) {
    const fact = record.facts[field.id];
    if (!fact) continue;

    if (field.outputMappings.includes('cue_positives') && fact.factState === 'present') {
      if (field.inputType === 'fact_sign') {
        const detail = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : '';
        positiveFindings.push(`${field.label}: Present${detail}`);
      } else if (typeof fact.value === 'string' && fact.value.trim()) {
        positiveFindings.push(`${field.label}: ${fact.value.trim()}`);
      }
    }

    if (field.outputMappings.includes('cue_negatives') && fact.factState === 'negative') {
      pertinentNegatives.push(`${field.label}: Negative`);
    }
  }

  return {
    caseRef: record.caseRef,
    title: record.title.trim() || template.name,
    chiefComplaints,
    vitals,
    positiveFindings,
    pertinentNegatives,
    footerNotice: 'Shows only fields you entered. No examiner answers or diagnoses are generated.',
  };
}

export function composePresentationSlides(
  record: LocalCaseRecord,
  template: TemplateDefinition,
): PresentationSlide[] {
  const sheet = composeCaseSheet(record, template);
  return sheet.sections.map((section, idx) => ({
    sectionId: section.sectionId,
    stepNumber: idx + 1,
    totalSteps: sheet.sections.length,
    heading: section.title,
    bodyLines: section.lines.map((line) => `${line.label}: ${line.renderedText}`),
  }));
}

export function formatCaseSheetPlainText(
  record: LocalCaseRecord,
  template: TemplateDefinition,
): string {
  const sheet = composeCaseSheet(record, template);
  const lines: string[] = [];

  if (sheet.isSyntheticSample) {
    lines.push('SYNTHETIC — NOT A REAL PATIENT');
  }
  lines.push(`${sheet.departmentName} — ${sheet.templateName} (v${sheet.templateVersion})`);
  lines.push(`Template status: ${sheet.reviewNotice}`);
  lines.push(`Case Reference: ${sheet.caseRef}`);
  lines.push(`Title: ${sheet.title}`);
  lines.push('');

  for (const section of sheet.sections) {
    lines.push(section.title.toUpperCase());
    for (const line of section.lines) {
      lines.push(`- ${line.label}: ${line.renderedText}`);
    }
    lines.push('');
  }

  lines.push(`Notice: ${sheet.disclaimer}`);
  return lines.join('\n');
}

export function formatISBARPlainText(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  presenterLabel?: string,
): string {
  const isbar = composeISBAR(record, template, presenterLabel);
  return [
    record.isSyntheticSample ? 'SYNTHETIC — NOT A REAL PATIENT' : '',
    `ISBAR HANDOVER (${isbar.caseRef})`,
    `${isbar.safetyBanner}`,
    '',
    `I — Identify: ${isbar.identify.text}`,
    `S — Situation: ${isbar.situation.text}`,
    `B — Background: ${isbar.background.text}`,
    `A — Assessment: ${isbar.assessment.text}`,
    `R — Request / Recommendation: ${isbar.request.text}`,
  ]
    .filter((line, idx) => !(idx === 0 && line === ''))
    .join('\n');
}

export function formatWhatsAppText(
  record: LocalCaseRecord,
  template: TemplateDefinition,
): string {
  const sheet = composeCaseSheet(record, template);
  const lines: string[] = [];

  if (sheet.isSyntheticSample) {
    lines.push('*SYNTHETIC — NOT A REAL PATIENT*');
  }
  lines.push(`*CaseQuill Note — ${sheet.caseRef}*`);
  lines.push(`_${sheet.departmentName} • ${sheet.templateName} (v${sheet.templateVersion})_`);
  lines.push(`*${sheet.title}*`);
  lines.push('');

  for (const section of sheet.sections) {
    lines.push(`*${section.title}*`);
    for (const line of section.lines) {
      lines.push(`• ${line.label}: ${line.renderedText}`);
    }
    lines.push('');
  }

  lines.push(`_${sheet.disclaimer}_`);
  return lines.join('\n');
}
