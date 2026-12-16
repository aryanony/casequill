import { describe, expect, it } from 'vitest';
import {
  CaseFactSchema,
  FACT_STATES,
  LocalCaseRecordSchema,
  type CaseFact,
  type FactState,
  type LocalCaseRecord,
} from '@casequill/schemas';
import {
  evaluateCompleteness,
  generateCaseRef,
  getFactStateLabel,
  scanForLikelyIdentifiers,
} from '@casequill/domain';
import {
  MEDICINE_LONG_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  MEDICINE_SHORT_CASE_V1,
  PRIMARY_SYNTHETIC_CASE,
  SYNTHETIC_SHORT_CASE,
} from '@casequill/templates';
import {
  composeCaseSheet,
  composeCueCard,
  composeISBAR,
  formatCaseSheetPlainText,
} from '@casequill/composer';

function makeEmptyCase(caseType: 'long' | 'short' | 'quick'): LocalCaseRecord {
  const tpl =
    caseType === 'quick'
      ? MEDICINE_QUICK_NOTE_V1
      : caseType === 'short'
        ? MEDICINE_SHORT_CASE_V1
        : MEDICINE_LONG_CASE_V1;
  return {
    id: `test-${caseType}-1`,
    caseRef: generateCaseRef(caseType),
    templateId: tpl.templateId,
    templateVersion: tpl.version,
    caseType,
    title: '',
    status: 'draft',
    saveState: 'saved_on_phone',
    isSyntheticSample: false,
    derivedFromSampleId: null,
    localRevision: 1,
    serverVersion: 0,
    facts: {},
    acknowledgedMissingInfo: false,
    openedCaseSheet: false,
    exportedOrCopied: false,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  };
}

describe('Clinical Safety & Data Integrity Edge Cases (Stage 3)', () => {
  it('CS-001: preserves all 9 explicit fact states distinctly and never turns blank into negative or normal', () => {
    expect(FACT_STATES).toHaveLength(9);
    const labels = new Set(FACT_STATES.map((s) => getFactStateLabel(s)));
    expect(labels.size).toBe(9);

    const record = makeEmptyCase('long');
    const sheet = composeCaseSheet(record, MEDICINE_LONG_CASE_V1);
    const plain = formatCaseSheetPlainText(record, MEDICINE_LONG_CASE_V1);

    for (const sec of sheet.sections) {
      for (const line of sec.lines) {
        expect(line.factState).toBe('not_entered');
        expect(line.renderedText).toBe('Not entered');
        expect(line.renderedText.toLowerCase()).not.toContain('normal');
        expect(line.renderedText.toLowerCase()).not.toContain('negative');
      }
    }

    expect(plain).not.toMatch(/\b(normal|wnl|unremarkable|ruled out)\b/i);
  });

  it('CS-002: Medicine Short Case v1 template & synthetic sample CQ-SYN2-S carry draft + synthetic notices', () => {
    expect(MEDICINE_SHORT_CASE_V1.templateId).toBe('medicine.short_case');
    expect(MEDICINE_SHORT_CASE_V1.reviewStatus).toBe('draft');
    expect(MEDICINE_SHORT_CASE_V1.reviewNotice).toBe('Draft template — clinical review pending');

    const parsedSample = LocalCaseRecordSchema.parse(SYNTHETIC_SHORT_CASE);
    expect(parsedSample.caseRef).toBe('CQ-SYN2-S');
    expect(parsedSample.isSyntheticSample).toBe(true);

    const sheet = composeCaseSheet(parsedSample, MEDICINE_SHORT_CASE_V1);
    expect(sheet.isSyntheticSample).toBe(true);
    expect(sheet.reviewNotice).toBe('Draft template — clinical review pending');

    const plain = formatCaseSheetPlainText(parsedSample, MEDICINE_SHORT_CASE_V1);
    expect(plain).toContain('SYNTHETIC — NOT A REAL PATIENT');
    expect(plain).toContain('Draft template — clinical review pending');

    const cue = composeCueCard(parsedSample, MEDICINE_SHORT_CASE_V1);
    expect(cue.caseRef).toBe('CQ-SYN2-S');
    expect(cue.footerNotice).toContain('No examiner answers or diagnoses are generated');
  });

  it('CS-003 (DEF-003 regression): blank draft complaint and investigation repeater rows validate cleanly and render Not entered', () => {
    const draftComplaintFact: CaseFact = CaseFactSchema.parse({
      fieldId: 'history.presenting_complaints',
      factState: 'not_entered',
      value: [{ id: 'cmp-draft-1', complaint: '', duration: '' }],
      source: 'user_manual',
      updatedAt: '2026-12-16T00:00:00.000Z',
    });

    const draftInvestigationFact: CaseFact = CaseFactSchema.parse({
      fieldId: 'investigations.entries',
      factState: 'not_entered',
      value: [{ id: 'inv-draft-1', testName: '', resultText: '' }],
      source: 'user_manual',
      updatedAt: '2026-12-16T00:00:00.000Z',
    });

    const record = makeEmptyCase('long');
    record.facts = {
      'history.presenting_complaints': draftComplaintFact,
      'investigations.entries': draftInvestigationFact,
    };

    const sheet = composeCaseSheet(record, MEDICINE_LONG_CASE_V1);
    const ccLine = sheet.sections
      .flatMap((s) => s.lines)
      .find((i) => i.fieldId === 'history.presenting_complaints');
    const invLine = sheet.sections
      .flatMap((s) => s.lines)
      .find((i) => i.fieldId === 'investigations.entries');

    expect(ccLine?.renderedText).toBe('Not entered');
    expect(invLine?.renderedText).toBe('Not entered');
  });

  it('CS-004: never fabricates diagnoses, differentials, prescriptions, dosages, triage, or stability scores', () => {
    const emptyLong = makeEmptyCase('long');
    const emptyShort = makeEmptyCase('short');
    const emptyQuick = makeEmptyCase('quick');

    for (const [rec, tpl] of [
      [emptyLong, MEDICINE_LONG_CASE_V1],
      [emptyShort, MEDICINE_SHORT_CASE_V1],
      [emptyQuick, MEDICINE_QUICK_NOTE_V1],
    ] as const) {
      const sheetText = formatCaseSheetPlainText(rec, tpl);
      const isbar = composeISBAR(rec, tpl);
      const cue = composeCueCard(rec, tpl);

      expect(isbar.assessment.state).toBe('not_entered');
      expect(isbar.request.state).toBe('not_entered');
      expect(isbar.assessment.text).toBe('Not entered');
      expect(isbar.request.text).toBe('Not entered');

      const combined = `${sheetText}\n${JSON.stringify(isbar)}\n${JSON.stringify(cue)}`;
      expect(combined).not.toMatch(
        /\b(mg\/kg|tab\.|inj\.|stat dose|prescribe|triage score|stability score)\b/i,
      );
    }
  });

  it('CS-005: handles all 9 fact states simultaneously, Unicode/Devanagari notes, and conflicting/needs_review flags', () => {
    const record = makeEmptyCase('long');
    const sampleStates: FactState[] = [...FACT_STATES];
    const targetFields = MEDICINE_LONG_CASE_V1.fields.slice(0, sampleStates.length);

    sampleStates.forEach((state, idx) => {
      const field = targetFields[idx];
      record.facts[field.id] = {
        fieldId: field.id,
        factState: state,
        value:
          state === 'present'
            ? 'Dyspnoea (साँस फूलना) Grade III — synthetic note'
            : state === 'conflicting'
              ? 'Conflicting ward sheet dates'
              : null,
        detailNote: state === 'needs_review' ? 'Verify unit with bedside chart' : undefined,
        source: 'user_manual',
        updatedAt: '2026-12-16T00:00:00.000Z',
      };
    });

    const completeness = evaluateCompleteness(MEDICINE_LONG_CASE_V1, record.facts);
    expect(completeness.groupedByState.conflicting.length).toBeGreaterThanOrEqual(1);
    expect(completeness.groupedByState.needs_review.length).toBeGreaterThanOrEqual(1);
    expect(completeness.unresolvedItems.length).toBeGreaterThan(0);

    const sheet = composeCaseSheet(record, MEDICINE_LONG_CASE_V1);
    const renderedStates = new Set(
      sheet.sections.flatMap((s) => s.lines).map((i) => i.factState),
    );
    for (const s of sampleStates) {
      expect(renderedStates.has(s)).toBe(true);
    }
  });

  it('CS-006: enforces 200-char max title bound in LocalCaseRecordSchema', () => {
    const valid = makeEmptyCase('long');
    valid.title = 'A'.repeat(200);
    expect(() => LocalCaseRecordSchema.parse(valid)).not.toThrow();

    const tooLong = makeEmptyCase('long');
    tooLong.title = 'A'.repeat(201);
    expect(() => LocalCaseRecordSchema.parse(tooLong)).toThrow();
  });

  it('CS-007: De-ID scanner warns on synthetic phone, ABHA, UHID, email, and name prefixes without mutating input', () => {
    const input =
      'Patient Name: Test Example, Phone +91 98765 43210, ABHA 12-3456-7890-1234, UHID: 882910, test@example.com';
    const snapshot = `${input}`;
    const scan = scanForLikelyIdentifiers(input);

    expect(input).toBe(snapshot);
    expect(scan.hasLikelyIdentifiers).toBe(true);
    expect(scan.warnings.length).toBeGreaterThanOrEqual(4);

    const cleanText = formatCaseSheetPlainText(PRIMARY_SYNTHETIC_CASE, MEDICINE_LONG_CASE_V1);
    const cleanScan = scanForLikelyIdentifiers(cleanText);
    expect(cleanScan.hasLikelyIdentifiers).toBe(false);
  });

  it('CS-008: generateCaseRef avoids collisions and matches CQ-XXXX-[MSQ] format', () => {
    const refs = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const longRef = generateCaseRef('long', refs);
      expect(longRef).toMatch(/^CQ-[A-Z0-9]{3,6}-M$/);
      expect(refs.has(longRef)).toBe(false);
      refs.add(longRef);

      const shortRef = generateCaseRef('short', refs);
      expect(shortRef).toMatch(/^CQ-[A-Z0-9]{3,6}-S$/);
      expect(refs.has(shortRef)).toBe(false);
      refs.add(shortRef);

      const quickRef = generateCaseRef('quick', refs);
      expect(quickRef).toMatch(/^CQ-[A-Z0-9]{3,6}-Q$/);
      expect(refs.has(quickRef)).toBe(false);
      refs.add(quickRef);
    }
  });
});
