import {
  LocalCaseRecordSchema,
  TemplateDefinitionSchema,
  type DepartmentCatalogueEntry,
  type LocalCaseRecord,
  type TemplateDefinition,
} from '@casequill/schemas';
import medicineLongCaseRaw from './medicine/long-case.v1.json';
import medicineShortCaseRaw from './medicine/short-case.v1.json';
import medicineQuickNoteRaw from './medicine/quick-note.v1.json';
import syntheticCasesRaw from './medicine/synthetic-cases.json';
import {
  ADDITIONAL_DEPARTMENT_TEMPLATES,
  DEPARTMENTS_CATALOGUE,
} from './departments.ts';

export * from './departments.ts';

export const MEDICINE_LONG_CASE_V1: TemplateDefinition =
  TemplateDefinitionSchema.parse(medicineLongCaseRaw);

export const MEDICINE_SHORT_CASE_V1: TemplateDefinition =
  TemplateDefinitionSchema.parse(medicineShortCaseRaw);

export const MEDICINE_QUICK_NOTE_V1: TemplateDefinition =
  TemplateDefinitionSchema.parse(medicineQuickNoteRaw);

export const ALL_TEMPLATES: readonly TemplateDefinition[] = [
  MEDICINE_LONG_CASE_V1,
  MEDICINE_SHORT_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  ...ADDITIONAL_DEPARTMENT_TEMPLATES,
];

export const AVAILABLE_DEPARTMENTS: readonly DepartmentCatalogueEntry[] =
  DEPARTMENTS_CATALOGUE.filter((d) => d.status === 'available');

export const PLANNED_DEPARTMENTS: readonly DepartmentCatalogueEntry[] =
  DEPARTMENTS_CATALOGUE.filter((d) => d.status === 'planned');

export const SYNTHETIC_CASES: readonly LocalCaseRecord[] = syntheticCasesRaw.map((item) =>
  LocalCaseRecordSchema.parse(item),
);

export const PRIMARY_SYNTHETIC_CASE: LocalCaseRecord = SYNTHETIC_CASES[0];
export const SYNTHETIC_SHORT_CASE: LocalCaseRecord = SYNTHETIC_CASES[1];

export function getTemplateById(templateId: string): TemplateDefinition {
  const found = ALL_TEMPLATES.find((t) => t.templateId === templateId);
  return found ?? MEDICINE_LONG_CASE_V1;
}

export function getTemplatesByDepartment(departmentSlug: string): TemplateDefinition[] {
  return ALL_TEMPLATES.filter((t) => t.departmentSlug === departmentSlug);
}

export function getDepartmentBySlug(slug: string): DepartmentCatalogueEntry | undefined {
  return DEPARTMENTS_CATALOGUE.find((d) => d.slug === slug);
}
