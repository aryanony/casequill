import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  ALL_TEMPLATES,
  AVAILABLE_DEPARTMENTS,
  DEPARTMENTS_CATALOGUE,
  PLANNED_DEPARTMENTS,
  getTemplateById,
} from '../../packages/templates/src/index.ts';
import { evaluateCompleteness, isFieldConditionMet } from '../../packages/domain/src/index.ts';
import {
  buildSafeExportFilename,
  composeCaseSheetWithOptions,
  composeISBAR,
  formatCaseSheetCsv,
  formatCaseSheetJson,
  formatCaseSheetMarkdown,
  formatCaseSheetPrintHtml,
  getAvailableReportProfiles,
} from '../../packages/composer/src/index.ts';
import {
  CaseQuillLocalDB,
  createNewLocalCase,
  ensureTemplateSnapshots,
  getLocalCase,
  updateCaseFact,
} from '../../apps/app/src/lib/dexie-db.ts';
import type { LocalCaseRecord } from '@casequill/schemas';

describe('Core Multi-Department Clinical Documentation Matrix', () => {
  it('publishes exactly 9 implemented departments and keeps upcoming specialties honestly marked planned', () => {
    expect(AVAILABLE_DEPARTMENTS.length).toBe(9);
    expect(PLANNED_DEPARTMENTS.length).toBeGreaterThanOrEqual(8);
    expect(AVAILABLE_DEPARTMENTS.every((d) => d.templateIds.length > 0)).toBe(true);
    expect(PLANNED_DEPARTMENTS.every((d) => d.templateIds.length === 0)).toBe(true);
    expect(DEPARTMENTS_CATALOGUE.length).toBe(AVAILABLE_DEPARTMENTS.length + PLANNED_DEPARTMENTS.length);
  });

  it('validates every department template keeps review_pending status, unique field IDs, and zero preselected normals', () => {
    for (const tpl of ALL_TEMPLATES) {
      expect(['draft', 'review_pending']).toContain(tpl.reviewStatus);
      expect(tpl.reviewerRole).toBeNull();
      const sectionIds = new Set(tpl.sections.map((s) => s.id));
      const fieldIds = new Set<string>();
      for (const field of tpl.fields) {
        expect(sectionIds.has(field.sectionId)).toBe(true);
        expect(fieldIds.has(field.id)).toBe(false);
        fieldIds.add(field.id);
      }

      // Empty record must NEVER mark any field as present/negative or clinically complete
      const emptyReport = evaluateCompleteness(tpl, {});
      expect(emptyReport.resolvedFields).toBe(0);
      expect(emptyReport.percentComplete).toBe(0);
    }
  });

  it('keeps Psychiatry and OBGYN sensitive fields strictly optional with zero automated risk scoring', () => {
    const psych = getTemplateById('psychiatry.mse_case');
    expect(psych.fields.some((f) => f.id.includes('risk_score') || f.id.includes('auto_triage'))).toBe(false);
    expect(psych.sections.every((s) => s.isSensitive)).toBe(true);

    const obgyn = getTemplateById('obgyn.obstetric_case');
    const sensitiveFields = obgyn.fields.filter((f) => f.sensitive);
    expect(sensitiveFields.length).toBeGreaterThan(0);
    expect(sensitiveFields.every((f) => f.requirement === 'optional')).toBe(true);
  });

  it('evaluates deterministic conditional rules in Surgery and Orthopaedics without inferring diagnoses', () => {
    const surgery = getTemplateById('surgery.long_case');
    const swellingField = surgery.fields.find((f) => f.id === 'history.swelling_details')!;
    const ulcerField = surgery.fields.find((f) => f.id === 'history.ulcer_details')!;

    expect(isFieldConditionMet(swellingField, {})).toBe(false);
    expect(
      isFieldConditionMet(swellingField, {
        'history.surgical_red_flag_type': {
          fieldId: 'history.surgical_red_flag_type',
          factState: 'present',
          value: 'swelling',
          source: 'user_manual',
          updatedAt: new Date().toISOString(),
        },
      }),
    ).toBe(true);
    expect(
      isFieldConditionMet(ulcerField, {
        'history.surgical_red_flag_type': {
          fieldId: 'history.surgical_red_flag_type',
          factState: 'present',
          value: 'swelling',
          source: 'user_manual',
          updatedAt: new Date().toISOString(),
        },
      }),
    ).toBe(false);

    const ortho = getTemplateById('orthopaedics.trauma_case');
    const mechField = ortho.fields.find((f) => f.id === 'ortho.injury_mechanism')!;
    const emptyOrtho = evaluateCompleteness(ortho, {});
    expect(emptyOrtho.skippedConditionalFields).toBeGreaterThanOrEqual(1);
    expect(isFieldConditionMet(mechField, {})).toBe(false);
    expect(
      isFieldConditionMet(mechField, {
        'ortho.trauma_present': {
          fieldId: 'ortho.trauma_present',
          factState: 'present',
          value: 'yes',
          source: 'user_manual',
          updatedAt: new Date().toISOString(),
        },
      }),
    ).toBe(true);
  });

  it('persists new departmental cases offline in IndexedDB and exports valid TXT/MD/JSON/CSV/HTML for EVERY template', async () => {
    const testDb = new CaseQuillLocalDB(`cq_dept_matrix_${Date.now()}`);
    await ensureTemplateSnapshots(testDb);

    try {
      for (const tpl of ALL_TEMPLATES) {
        const created = await createNewLocalCase(tpl.caseType, testDb, tpl.templateId);
        expect(created.templateId).toBe(tpl.templateId);

        const updated = await updateCaseFact(
          created.id,
          'history.presenting_complaints',
          {
            factState: 'present',
            value: [{ id: 'c1', complaint: 'Sample <script>complaint</script>', duration: '2 days' }],
          },
          testDb,
        );

        const reloaded: LocalCaseRecord | undefined = await getLocalCase(created.id, testDb);
        expect(reloaded?.templateId).toBe(tpl.templateId);
        expect(reloaded?.localRevision).toBe(2);

        const profiles = getAvailableReportProfiles(tpl);
        expect(profiles.length).toBeGreaterThanOrEqual(4);

        const sheet = composeCaseSheetWithOptions(updated, tpl, { profileId: 'full_case_sheet' });
        expect(sheet.departmentName).toBe(tpl.departmentName);

        const isbar = composeISBAR(updated, tpl);
        expect(isbar.assessment.state).toBe('not_entered');
        expect(isbar.request.state).toBe('not_entered');

        const md = formatCaseSheetMarkdown(updated, tpl, { profileId: 'concise_summary' });
        expect(md).toContain(tpl.departmentName);

        const json = JSON.parse(formatCaseSheetJson(updated, tpl)) as { schema: string; departmentSlug: string };
        expect(json.schema).toBe('casequill.report_export.v1');
        expect(json.departmentSlug).toBe(tpl.departmentSlug);

        const csv = formatCaseSheetCsv(updated, tpl);
        expect(csv).toContain('"Case Ref"');
        expect(csv).toContain(updated.caseRef);

        const html = formatCaseSheetPrintHtml(updated, tpl, { pageSize: 'A4' });
        expect(html).toContain('<!doctype html>');
        expect(html).not.toContain('<script>');
        expect(html).toContain('&lt;script&gt;');

        const filename = buildSafeExportFilename('CQ-1234/M', 'full_case_sheet', 'md', '2026-12-19');
        expect(filename).toBe('CQ-1234M_full_case_sheet_2026-12-19.md');
      }
    } finally {
      await testDb.delete();
    }
  });
});
