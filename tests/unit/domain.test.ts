import { describe, expect, it } from 'vitest';
import {
  ALL_FACT_STATES,
  FACT_STATE_META,
  SAVE_STATE_LABELS,
  evaluateCompleteness,
  generateCaseRef,
  getFactStateLabel,
  getSaveStateLabel,
  isFinishedCase,
  resolveTextFactState,
  scanForLikelyIdentifiers,
} from '@casequill/domain';
import {
  MEDICINE_LONG_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  PRIMARY_SYNTHETIC_CASE,
} from '@casequill/templates';
import { FACT_STATES, SAVE_STATE_CODES } from '@casequill/schemas';

describe('@casequill/domain — clinical fact states & save-state vocabulary', () => {
  it('supports all 9 explicit clinical fact states defined in PRD Section 8', () => {
    expect(ALL_FACT_STATES).toHaveLength(9);
    expect(ALL_FACT_STATES).toEqual(FACT_STATES);
    for (const state of FACT_STATES) {
      expect(FACT_STATE_META[state].label.length).toBeGreaterThan(0);
      expect(getFactStateLabel(state)).toBe(FACT_STATE_META[state].label);
    }
  });

  it('never turns blank text into negative or normal', () => {
    expect(resolveTextFactState('present', '')).toBe('not_entered');
    expect(resolveTextFactState('present', '   ')).toBe('not_entered');
    expect(resolveTextFactState('negative', '')).toBe('not_entered');
    expect(resolveTextFactState('not_asked', '')).toBe('not_asked');
    expect(resolveTextFactState('not_examined', '')).toBe('not_examined');
    expect(resolveTextFactState('not_entered', 'Dry cough for 5 days')).toBe('present');
    expect(resolveTextFactState('conflicting', 'Conflicting dates')).toBe('conflicting');
  });

  it('enforces exact PRD save-state labels and never uses ambiguous "Saved"', () => {
    expect(SAVE_STATE_CODES).toHaveLength(6);
    for (const code of SAVE_STATE_CODES) {
      const label = getSaveStateLabel(code);
      expect(label).not.toBe('Saved');
      expect(SAVE_STATE_LABELS[code]).toBe(label);
    }
    expect(getSaveStateLabel('saved_on_phone')).toBe('Saved on this phone');
    expect(getSaveStateLabel('conflict_saved_as_copy')).toBe('Conflict saved as a copy');
  });

  it('generates non-identifying case references matching CQ-XXXX-[MSQ]', () => {
    expect(generateCaseRef('long')).toMatch(/^CQ-[A-Z0-9]{4}-M$/);
    expect(generateCaseRef('short')).toMatch(/^CQ-[A-Z0-9]{4}-S$/);
    expect(generateCaseRef('quick')).toMatch(/^CQ-[A-Z0-9]{4}-Q$/);
  });
});

describe('@casequill/domain — neutral completeness & WFC rule', () => {
  it('treats an empty case as 0% resolved with zero assumed normal findings', () => {
    const report = evaluateCompleteness(MEDICINE_LONG_CASE_V1, {});
    expect(report.resolvedFields).toBe(0);
    expect(report.unresolvedItems.length).toBe(MEDICINE_LONG_CASE_V1.fields.length);
    expect(report.groupedByState.not_entered.length).toBe(MEDICINE_LONG_CASE_V1.fields.length);
  });

  it('groups unresolved items neutrally on the primary synthetic Medicine Long Case', () => {
    const report = evaluateCompleteness(MEDICINE_LONG_CASE_V1, PRIMARY_SYNTHETIC_CASE.facts);
    expect(report.totalFields).toBe(MEDICINE_LONG_CASE_V1.fields.length);
    expect(report.resolvedFields).toBeGreaterThan(0);
    // Synthetic fixture intentionally leaves specific items open (e.g., cyanosis not_examined)
    expect(report.unresolvedItems.length).toBeGreaterThan(0);
    expect(report.groupedByState.not_examined.some((i) => i.fieldId === 'exam.sign_cyanosis')).toBe(
      true,
    );
  });

  it('requires openedCaseSheet + acknowledgedMissingInfo + (ready or exported) for PRD Section 28 WFC rule', () => {
    const missingAck = {
      ...PRIMARY_SYNTHETIC_CASE,
      isSyntheticSample: false,
      status: 'ready' as const,
      openedCaseSheet: true,
      acknowledgedMissingInfo: false,
    };
    expect(isFinishedCase(missingAck)).toBe(false);

    const validFinished = {
      ...PRIMARY_SYNTHETIC_CASE,
      isSyntheticSample: false,
      status: 'ready' as const,
      openedCaseSheet: true,
      acknowledgedMissingInfo: true,
    };
    expect(isFinishedCase(validFinished)).toBe(true);
  });
});

describe('@casequill/domain — local De-Identification pattern scanner', () => {
  it('flags synthetic 10-digit Indian mobile numbers, ABHA patterns, emails, UHID, and name cues without mutating text', () => {
    const sampleText =
      'Patient Name: Ramesh Kumar, phone +91 9876543210, UHID 1234567, ABHA 12-3456-7890-1234, email test@example.com';
    const result = scanForLikelyIdentifiers(sampleText);

    expect(result.hasLikelyIdentifiers).toBe(true);
    const categories = new Set(result.warnings.map((w) => w.category));
    expect(categories.has('phone_number')).toBe(true);
    expect(categories.has('abha_id')).toBe(true);
    expect(categories.has('email_address')).toBe(true);
    expect(categories.has('hospital_id')).toBe(true);
    expect(categories.has('explicit_name_cue')).toBe(true);
    expect(result.limitationNotice).toContain('cannot guarantee detection');
  });

  it('does not flag clean synthetic clinical measurements', () => {
    const cleanText =
      'Case ref CQ-SYN1-M. Exertional dyspnoea for 3 weeks. Pulse 96/min, BP 146/88 mmHg, SpO2 95%.';
    const result = scanForLikelyIdentifiers(cleanText);
    expect(result.hasLikelyIdentifiers).toBe(false);
    expect(result.warnings).toHaveLength(0);
  });

  it('labels bundled templates as draft pending clinician review', () => {
    expect(MEDICINE_LONG_CASE_V1.reviewNotice).toBe('Draft template — clinical review pending');
    expect(MEDICINE_QUICK_NOTE_V1.reviewNotice).toBe('Draft template — clinical review pending');
  });
});
