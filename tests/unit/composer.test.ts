import { describe, expect, it } from 'vitest';
import {
  composeCaseSheet,
  composeCueCard,
  composeISBAR,
  composePresentationSlides,
  formatCaseSheetPlainText,
  formatISBARPlainText,
  formatWhatsAppText,
} from '@casequill/composer';
import { MEDICINE_LONG_CASE_V1, PRIMARY_SYNTHETIC_CASE } from '@casequill/templates';
import type { LocalCaseRecord } from '@casequill/schemas';

function makeEmptyLongCase(): LocalCaseRecord {
  const now = '2026-12-15T12:00:00.000Z';
  return {
    id: 'test-empty-1',
    caseRef: 'CQ-EMPT-M',
    title: 'Synthetic empty practice case',
    templateId: MEDICINE_LONG_CASE_V1.templateId,
    templateVersion: MEDICINE_LONG_CASE_V1.version,
    caseType: 'long',
    status: 'draft',
    saveState: 'saved_on_phone',
    isSyntheticSample: false,
    derivedFromSampleId: null,
    localRevision: 1,
    serverVersion: 0,
    facts: {},
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: now,
    updatedAt: now,
  };
}

describe('@casequill/composer — deterministic clinical outputs (Zero AI)', () => {
  it('renders every blank field as Not entered in Case Sheet and never assumes normal', () => {
    const emptyCase = makeEmptyLongCase();
    const sheet = composeCaseSheet(emptyCase, MEDICINE_LONG_CASE_V1);

    expect(sheet.caseRef).toBe('CQ-EMPT-M');
    expect(sheet.reviewNotice).toBe('Draft template — clinical review pending');
    for (const section of sheet.sections) {
      for (const line of section.lines) {
        expect(line.factState).toBe('not_entered');
        expect(line.renderedText).toBe('Not entered');
        expect(line.isGap).toBe(true);
      }
    }
  });

  it('preserves explicit negatives and explicit gaps on the synthetic Medicine Long Case', () => {
    const sheet = composeCaseSheet(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    const allLines = sheet.sections.flatMap((s) => s.lines);
    const cyanosis = allLines.find((l) => l.fieldId === 'exam.sign_cyanosis');
    const icterus = allLines.find((l) => l.fieldId === 'exam.sign_icterus');

    expect(sheet.isSyntheticSample).toBe(true);
    expect(cyanosis?.factState).toBe('not_examined');
    expect(cyanosis?.renderedText).toBe('Not examined');
    expect(icterus?.factState).toBe('negative');
    expect(icterus?.renderedText).toContain('Negative');
  });

  it('outputs strictly "Not entered" for missing Assessment and Request in ISBAR', () => {
    const emptyCase = makeEmptyLongCase();
    const isbar = composeISBAR(emptyCase, MEDICINE_LONG_CASE_V1, 'Medicine Intern');

    expect(isbar.safetyBanner).toBe('User-prepared handover draft — verify before use');
    expect(isbar.identify.text).toContain('CQ-EMPT-M');
    expect(isbar.identify.text).toContain('Medicine Intern');
    expect(isbar.situation.state).toBe('not_entered');
    expect(isbar.situation.text).toBe('Not entered');
    expect(isbar.assessment.state).toBe('not_entered');
    expect(isbar.assessment.text).toBe('Not entered');
    expect(isbar.request.state).toBe('not_entered');
    expect(isbar.request.text).toBe('Not entered');

    const text = formatISBARPlainText(emptyCase, MEDICINE_LONG_CASE_V1);
    expect(text).toContain('A — Assessment: Not entered');
    expect(text).toContain('R — Request / Recommendation: Not entered');
  });

  it('builds 30-second Viva Cue Card strictly from entered findings without guessing gaps', () => {
    const cue = composeCueCard(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    expect(cue.chiefComplaints.length).toBeGreaterThan(0);
    expect(cue.vitals.length).toBeGreaterThan(0);
    expect(cue.positiveFindings.length).toBeGreaterThan(0);
    expect(cue.pertinentNegatives.length).toBeGreaterThan(0);
    // Cyanosis is not_examined so it must NOT appear in positives or negatives
    expect(cue.positiveFindings.join(' ')).not.toContain('Cyanosis');
    expect(cue.pertinentNegatives.join(' ')).not.toContain('Cyanosis');
  });

  it('produces deterministic plain text, presentation slides, and WhatsApp formatted exports', () => {
    const slides = composePresentationSlides(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    expect(slides.length).toBe(MEDICINE_LONG_CASE_V1.sections.length);
    expect(slides[0].stepNumber).toBe(1);

    const plain = formatCaseSheetPlainText(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    expect(plain).toContain('SYNTHETIC — NOT A REAL PATIENT');
    expect(plain).toContain('Draft template — clinical review pending');
    expect(plain).toContain('CQ-SYN1-M');

    const wa = formatWhatsAppText(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    expect(wa).toContain('*SYNTHETIC — NOT A REAL PATIENT*');
    expect(wa).toContain('*CaseQuill Note — CQ-SYN1-M*');
  });
});
