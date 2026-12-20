import {
  getEffectiveImportance,
  getFactStateLabel,
  isFieldConditionMet,
} from '@casequill/domain';
import type {
  CaseFact,
  ComplaintEntry,
  FactState,
  InvestigationEntry,
  LocalCaseRecord,
  ReportProfileId,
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

// ============================================================================
// Multi-Profile Deterministic Report Generation & Real File Exporters
// ============================================================================

export interface ReportProfileDefinition {
  id: ReportProfileId;
  label: string;
  description: string;
}

export const REPORT_PROFILES: readonly ReportProfileDefinition[] = [
  {
    id: 'full_case_sheet',
    label: 'Full Departmental Case Sheet',
    description: 'Complete structured case record using the active departmental template.',
  },
  {
    id: 'concise_summary',
    label: 'Concise Case Summary',
    description: 'Entered findings plus essential missing items only (hides blank optional fields).',
  },
  {
    id: 'history_only',
    label: 'History-Only Report',
    description: 'Presenting complaints, HPI, past, personal, and departmental history sections.',
  },
  {
    id: 'examination_only',
    label: 'Examination-Only Report',
    description: 'General, regional, systemic, MSE, or focused examination findings only.',
  },
  {
    id: 'investigations_only',
    label: 'Investigations Documentation',
    description: 'Manually entered lab and imaging text summaries only.',
  },
  {
    id: 'isbar_handover',
    label: 'Structured Handover / ISBAR',
    description: 'Source-only I-S-B-A-R layout. Never invents assessments or recommendations.',
  },
  {
    id: 'blank_template',
    label: 'Blank Departmental Template',
    description: 'Printable empty departmental form for bedside note-taking.',
  },
];

export interface ReportRenderOptions {
  profileId?: ReportProfileId;
  includeEmptyOptional?: boolean;
  includeFactStateLabels?: boolean;
  includeHeaderFooter?: boolean;
  pageSize?: 'A4' | 'Letter';
}

export function getAvailableReportProfiles(template: TemplateDefinition): ReportProfileDefinition[] {
  const allowed = template.supportedReportProfiles;
  if (!allowed || allowed.length === 0) {
    return [...REPORT_PROFILES];
  }
  return REPORT_PROFILES.filter((p) => allowed.includes(p.id));
}

function inferSectionCategory(section: TemplateDefinition['sections'][number]): string {
  if (section.category) return section.category;
  const id = section.id.toLowerCase();
  if (id.includes('invest')) return 'investigations';
  if (id.includes('exam') || id.includes('mse')) return 'examination';
  if (id.includes('assess') || id.includes('summary') || id.includes('plan')) return 'summary';
  return 'history';
}

export function composeCaseSheetWithOptions(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): ComposedCaseSheet {
  const profileId = options.profileId ?? 'full_case_sheet';
  const includeEmptyOptional = options.includeEmptyOptional ?? (profileId === 'full_case_sheet' || profileId === 'blank_template');
  const includeFactStateLabels = options.includeFactStateLabels ?? true;

  const sortedSections = [...template.sections].sort((a, b) => a.order - b.order);
  const sortedFields = [...template.fields].sort((a, b) => a.displayOrder - b.displayOrder);

  const filteredSections = sortedSections.filter((section) => {
    const cat = inferSectionCategory(section);
    if (profileId === 'history_only') return cat === 'history';
    if (profileId === 'examination_only') return cat === 'examination';
    if (profileId === 'investigations_only') return cat === 'investigations';
    return true;
  });

  const sections: ComposedSection[] = [];

  for (const section of filteredSections) {
    const sectionFields = sortedFields.filter((f) => {
      if (f.sectionId !== section.id) return false;
      if (profileId !== 'blank_template' && !isFieldConditionMet(f, record.facts)) return false;
      return true;
    });

    const lines: ComposedFieldLine[] = [];
    for (const field of sectionFields) {
      if (profileId === 'blank_template') {
        lines.push({
          fieldId: field.id,
          label: field.label,
          factState: 'not_entered',
          renderedText: '____________________________',
          isGap: false,
        });
        continue;
      }

      const fact = record.facts[field.id];
      const line = formatFactLine(field, fact);
      const importance = getEffectiveImportance(field);

      if (
        profileId === 'concise_summary' &&
        line.factState === 'not_entered' &&
        importance !== 'essential'
      ) {
        continue;
      }
      if (!includeEmptyOptional && line.factState === 'not_entered' && importance === 'optional') {
        continue;
      }
      if (!includeFactStateLabels && (line.factState === 'not_entered' || line.factState === 'not_applicable')) {
        lines.push({
          ...line,
          renderedText: line.factState === 'not_entered' ? '—' : 'N/A',
        });
        continue;
      }
      lines.push(line);
    }

    if (lines.length > 0 || profileId === 'blank_template') {
      sections.push({
        sectionId: section.id,
        title: section.title,
        lines,
      });
    }
  }

  const profileMeta = REPORT_PROFILES.find((p) => p.id === profileId);

  return {
    caseRef: record.caseRef,
    title:
      profileId === 'blank_template'
        ? `Blank ${template.name}`
        : record.title.trim() || `Untitled ${template.name}`,
    departmentName: template.departmentName,
    templateName:
      profileMeta && profileId !== 'full_case_sheet'
        ? `${template.name} — ${profileMeta.label}`
        : template.name,
    templateVersion: template.version,
    reviewNotice: template.reviewNotice,
    isSyntheticSample: record.isSyntheticSample,
    composedAt: record.updatedAt,
    disclaimer: 'User-prepared learning/documentation note — verify before use',
    sections,
  };
}

export function formatReportPlainText(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): string {
  if (options.profileId === 'isbar_handover') {
    return formatISBARPlainText(record, template);
  }
  const sheet = composeCaseSheetWithOptions(record, template, options);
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
  if (options.includeHeaderFooter !== false) {
    lines.push(`Notice: ${sheet.disclaimer}`);
  }
  return lines.join('\n');
}

export function formatCaseSheetMarkdown(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): string {
  if (options.profileId === 'isbar_handover') {
    const isbar = composeISBAR(record, template);
    return [
      record.isSyntheticSample ? '> **SYNTHETIC — NOT A REAL PATIENT**\n' : '',
      `# ISBAR Handover — ${isbar.caseRef}`,
      `> ${isbar.safetyBanner}`,
      '',
      `- **I — Identify:** ${isbar.identify.text}`,
      `- **S — Situation:** ${isbar.situation.text}`,
      `- **B — Background:** ${isbar.background.text}`,
      `- **A — Assessment:** ${isbar.assessment.text}`,
      `- **R — Request / Recommendation:** ${isbar.request.text}`,
    ]
      .filter((l, i) => !(i === 0 && l === ''))
      .join('\n');
  }

  const sheet = composeCaseSheetWithOptions(record, template, options);
  const out: string[] = [];
  if (sheet.isSyntheticSample) {
    out.push('> **SYNTHETIC — NOT A REAL PATIENT**', '');
  }
  out.push(`# ${sheet.title}`);
  out.push(`**${sheet.departmentName}** · ${sheet.templateName} (v${sheet.templateVersion}) · \`${sheet.caseRef}\``);
  out.push(`_${sheet.reviewNotice}_`);
  out.push('');

  for (const section of sheet.sections) {
    out.push(`## ${section.title}`);
    out.push('');
    for (const line of section.lines) {
      out.push(`- **${line.label}:** ${line.renderedText}`);
    }
    out.push('');
  }

  if (options.includeHeaderFooter !== false) {
    out.push('---', `_${sheet.disclaimer}_`);
  }
  return out.join('\n');
}

export function formatCaseSheetJson(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): string {
  const sheet = composeCaseSheetWithOptions(record, template, options);
  return JSON.stringify(
    {
      schema: 'casequill.report_export.v1',
      profileId: options.profileId ?? 'full_case_sheet',
      exportedAt: new Date().toISOString(),
      caseRef: sheet.caseRef,
      departmentSlug: template.departmentSlug,
      departmentName: sheet.departmentName,
      templateId: template.templateId,
      templateName: sheet.templateName,
      templateVersion: sheet.templateVersion,
      reviewStatus: template.reviewStatus,
      reviewNotice: sheet.reviewNotice,
      isSyntheticSample: sheet.isSyntheticSample,
      title: sheet.title,
      disclaimer: sheet.disclaimer,
      sections: sheet.sections,
    },
    null,
    2,
  );
}

function escapeCsvCell(value: string): string {
  const needsFormulaGuard = /^[=+\-@]/.test(value);
  const guarded = needsFormulaGuard ? `'${value}` : value;
  const escaped = guarded.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function formatCaseSheetCsv(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): string {
  const sheet = composeCaseSheetWithOptions(record, template, options);
  const rows: string[] = [
    ['Case Ref', 'Department', 'Template', 'Section', 'Field ID', 'Field Label', 'Fact State', 'Value'].map(escapeCsvCell).join(','),
  ];

  for (const section of sheet.sections) {
    for (const line of section.lines) {
      rows.push(
        [
          sheet.caseRef,
          sheet.departmentName,
          sheet.templateName,
          section.title,
          line.fieldId,
          line.label,
          line.factState,
          line.renderedText,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }
  return rows.join('\r\n');
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatCaseSheetPrintHtml(
  record: LocalCaseRecord,
  template: TemplateDefinition,
  options: ReportRenderOptions = {},
): string {
  const pageSize = options.pageSize ?? 'A4';
  const sheet = composeCaseSheetWithOptions(record, template, options);
  const sectionHtml = sheet.sections
    .map(
      (sec) => `
      <section class="cq-sec">
        <h2>${escapeHtml(sec.title)}</h2>
        <table>
          <tbody>
            ${sec.lines
              .map(
                (line) => `
              <tr>
                <th>${escapeHtml(line.label)}</th>
                <td class="${line.isGap ? 'gap' : ''}">${escapeHtml(line.renderedText)}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </section>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(sheet.caseRef)} — ${escapeHtml(sheet.title)}</title>
<style>
  @page { size: ${pageSize}; margin: 14mm 15mm; }
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #172B36; line-height: 1.45; margin: 0; padding: 24px; max-width: 820px; margin-inline: auto; }
  header { border-bottom: 2px solid #0F6B66; padding-bottom: 12px; margin-bottom: 18px; }
  .meta { font-size: 12px; font-weight: 600; color: #0F6B66; text-transform: uppercase; letter-spacing: 0.04em; display: flex; justify-content: space-between; gap: 12px; }
  h1 { font-size: 22px; margin: 6px 0 4px; }
  .notice { font-size: 12px; color: #6B4208; margin: 0; }
  .synthetic { display: inline-block; margin-top: 6px; padding: 2px 8px; border-radius: 4px; background: #FFF4DF; color: #6B4208; font-size: 11px; font-weight: 700; }
  .cq-sec { margin-bottom: 18px; break-inside: avoid; }
  h2 { font-size: 13px; color: #0F6B66; text-transform: uppercase; letter-spacing: 0.03em; border-bottom: 1px solid #DFE7E7; padding-bottom: 4px; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #EDF2F2; }
  th { width: 34%; color: #364B57; font-weight: 600; }
  td.gap { color: #526571; font-style: italic; }
  footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #DFE7E7; font-size: 11px; color: #526571; }
  @media print { body { padding: 0; max-width: none; } }
</style>
</head>
<body>
  <header>
    <div class="meta">
      <span>${escapeHtml(sheet.departmentName)} • ${escapeHtml(sheet.templateName)} (v${sheet.templateVersion})</span>
      <span>${escapeHtml(sheet.caseRef)}</span>
    </div>
    ${sheet.isSyntheticSample ? '<div class="synthetic">SYNTHETIC — NOT A REAL PATIENT</div>' : ''}
    <h1>${escapeHtml(sheet.title)}</h1>
    <p class="notice">${escapeHtml(sheet.reviewNotice)}</p>
  </header>
  ${sectionHtml}
  ${options.includeHeaderFooter !== false ? `<footer>${escapeHtml(sheet.disclaimer)}</footer>` : ''}
</body>
</html>`;
}

export function buildSafeExportFilename(
  caseRef: string,
  profileId: ReportProfileId,
  extension: 'txt' | 'md' | 'json' | 'csv' | 'html',
  dateIso: string = new Date().toISOString().slice(0, 10),
): string {
  const safeRef = caseRef.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24) || 'case';
  const safeProfile = profileId.replace(/[^a-z0-9_]/g, '').slice(0, 28) || 'report';
  const safeDate = dateIso.replace(/[^0-9-]/g, '').slice(0, 10) || 'export';
  return `${safeRef}_${safeProfile}_${safeDate}.${extension}`;
}
