import { describe, expect, it } from 'vitest';
import {
  CLINICAL_EXPORT_FORMATS,
  SUMMARY_PARAGRAPH_TYPES,
  buildClinicalExportArtifact,
  computeDaysBetweenInclusive,
  computePostingProgress,
  createPostingHistoryEntry,
  formatPostingDurationLabel,
  getDepartmentPostingSchema,
  isIntakeFieldVisible,
  mapPostingToDefaultTemplateId,
  mapPostingToTemplateDepartmentSlug,
  resolveSummaryParagraphs,
  serializeSpecializedDetails,
  validateRequiredDepartmentFields,
  type ClinicalIntake,
  type ClinicalReportResponse,
} from '../../packages/config/src/index.ts';

const SAMPLE_INTAKE: ClinicalIntake = {
  departmentId: 'general_medicine',
  postingUnit: 'Male Medical Ward',
  complaints: ['Right flank pain', 'Dysuria', 'Fever with chills'],
  duration: '4 days',
  ageSex: '48-year-old female',
  specializedDetails: {
    'Symptom Onset & Course': 'Acute (1–7 days)',
    'Predisposing Comorbidities': 'Diabetes mellitus',
  },
};

const SAMPLE_REPORT: ClinicalReportResponse = {
  singleLineDiagnosis:
    '48-year-old diabetic female with acute right-sided pyelonephritis (rule out complicated obstructive infection)',
  diagnosisBasisLabel: 'Provisional — History-Based Clinical Impression',
  icd11Hint: 'GB51 — Acute pyelonephritis (reference hint)',
  triageDisposition: 'same_day_urgent',
  triageRationale: 'Diabetes mellitus with chills and flank pain warrants prompt in-person evaluation.',
  urgentSafetyBanner: {
    active: true,
    urgency: 'urgent',
    message: 'Assess promptly to exclude obstructed infected kidney or emphysematous pyelonephritis.',
  },
  hopi: '48-year-old female presented with 4 days of right flank pain, dysuria, and subjective fever with chills.',
  caseSummary: '48-year-old diabetic female presenting with acute flank pain, dysuria, and chills suggestive of acute pyelonephritis.',
  differentialMatrix: [
    {
      diagnosis: 'Acute pyelonephritis',
      likelihood: 'high',
      supportingClues: ['Right flank pain', 'Dysuria', 'Chills'],
      againstClues: [],
      keyNextDifferentiator: 'Urinalysis & USG KUB for obstruction',
    },
    {
      diagnosis: 'Ureteric calculus with secondary UTI',
      likelihood: 'moderate',
      supportingClues: ['Unilateral flank pain'],
      againstClues: ['No groin radiation elicited'],
      keyNextDifferentiator: 'NCCT KUB or USG KUB',
    },
  ],
  diagnosticCriteriaCheck: {
    frameworkName: 'IDSA / Uncomplicated vs Complicated UTI Context',
    historyCriteriaMet: ['Flank pain', 'Dysuria', 'Diabetes mellitus risk factor'],
    pendingExamOrLabCriteria: ['Costovertebral angle tenderness', 'Urine culture & sensitivity'],
  },
  managementPrinciples: {
    initialPriorities: ['Prompt in-person clinical assessment and hydration'],
    counsellingPoints: ['Complete prescribed antibiotic course after culture review'],
    redFlagReturnPrecautions: ['Persistent vomiting, confusion, or markedly reduced urine output'],
  },
  clinicalReasoning: {
    whyMostProbable: 'Triad of flank pain, dysuria, and chills in a diabetic strongly points toward acute pyelonephritis.',
    supportingFindings: ['Right flank pain', 'Dysuria', 'Chills', 'Diabetes mellitus'],
    alternativesConsidered: [
      {
        diagnosis: 'Acute appendicitis',
        whyConsidered: 'Right-sided abdominal pain',
        whyLessLikely: 'Dysuria and chills favour urinary tract origin',
      },
    ],
    riskFactorsIdentified: ['Diabetes mellitus'],
    complicationsToConsider: ['Renal abscess', 'Emphysematous pyelonephritis'],
    unelicitedImportantHistory: ['Prior urinary tract infections', 'Recent antibiotic exposure'],
    confirmationNote: 'Physical examination and investigations are required to confirm diagnosis.',
  },
  investigations: {
    essentialInitial: [
      {
        name: 'Urine routine & culture',
        whyIndicated: 'Confirm infection and guide targeted antimicrobial therapy',
        identifiesOrExcludes: 'Pyuria, bacteriuria, causative organism',
      },
    ],
    conditionalAdvanced: [
      {
        name: 'USG KUB / NCCT KUB',
        whyIndicated: 'Exclude obstruction or gas-forming infection in diabetes',
        identifiesOrExcludes: 'Hydronephrosis, renal abscess, stones',
      },
    ],
  },
  vivaQuestions: Array.from({ length: 6 }, (_, i) => ({
    id: `v${i + 1}`,
    category: 'Diagnosis' as const,
    question: `Sample viva question ${i + 1}?`,
    answer: `Concise answer ${i + 1}.`,
    examinerTip: 'Mention diabetes complication risk.',
  })),
};

describe('Active MBBS posting rotation helpers', () => {
  it('computes active day number, remaining days, and completion % cleanly', () => {
    const start = new Date(Date.UTC(2026, 11, 10));
    const snap = computePostingProgress(
      { startDateIso: '2026-12-01', durationDays: 42 },
      start,
    );
    expect(snap.dayNumber).toBe(10);
    expect(snap.totalDays).toBe(42);
    expect(snap.daysRemaining).toBe(32);
    expect(snap.status).toBe('active');
    expect(snap.endDateIso).toBe('2027-01-11');
  });

  it('marks rotation ending_soon and completed accurately', () => {
    const ending = computePostingProgress(
      { startDateIso: '2026-12-01', durationDays: 30 },
      new Date(Date.UTC(2026, 11, 28)),
    );
    expect(ending.status).toBe('ending_soon');
    expect(ending.daysRemaining).toBe(2);

    const done = computePostingProgress(
      { startDateIso: '2026-10-01', durationDays: 30 },
      new Date(Date.UTC(2026, 11, 15)),
    );
    expect(done.status).toBe('completed');
    expect(done.progressPct).toBe(100);
  });

  it('supports Ongoing / Fixed-Department mode with no end date and no 42-day hardcode', () => {
    const ongoing = computePostingProgress(
      { startDateIso: '2026-12-01', timelineMode: 'ongoing' },
      new Date(Date.UTC(2026, 11, 10)),
    );
    expect(ongoing.isOngoing).toBe(true);
    expect(ongoing.dayNumber).toBe(10);
    expect(ongoing.totalDays).toBeUndefined();
    expect(ongoing.endDateIso).toBeUndefined();
    expect(ongoing.status).toBe('ongoing');
    expect(ongoing.shortChipLabel).toBe('D10');
    expect(ongoing.statusLabel).toBe('Day 10 · Ongoing');
  });

  it('computes custom start-to-end date windows and archives posting history entries cleanly', () => {
    expect(computeDaysBetweenInclusive('2026-12-01', '2026-12-21')).toBe(21);
    const snap = computePostingProgress(
      { startDateIso: '2026-12-01', timelineMode: 'dated', endDateIso: '2026-12-21' },
      new Date(Date.UTC(2026, 11, 10)),
    );
    expect(snap.isOngoing).toBe(false);
    expect(snap.totalDays).toBe(21);
    expect(snap.dayNumber).toBe(10);
    expect(snap.daysRemaining).toBe(11);
    expect(snap.shortChipLabel).toBe('D10/21');

    const entry = createPostingHistoryEntry(
      {
        departmentId: 'general_surgery',
        postingUnit: 'Male Surgical Ward',
        startDateIso: '2026-12-01',
        timelineMode: 'ongoing',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      new Date(Date.UTC(2026, 11, 23)),
      '2026-12-23',
    );
    expect(entry.endDateIso).toBe('2026-12-23');
    expect(entry.totalDays).toBe(23);
    expect(entry.departmentId).toBe('general_surgery');
  });

  it('formats durations and maps postings to matching manual template departments', () => {
    expect(formatPostingDurationLabel(42)).toContain('1.5 months');
    expect(formatPostingDurationLabel(30)).toContain('1 month');
    expect(formatPostingDurationLabel(1)).toBe('1 day');
    expect(mapPostingToTemplateDepartmentSlug('obgyn')).toBe('obstetrics-gynaecology');
    expect(mapPostingToTemplateDepartmentSlug('general_surgery')).toBe('general-surgery');
    expect(mapPostingToDefaultTemplateId('general_surgery', 'short')).toBe('surgery.short_case');
  });
});

describe('Smart conditional department intake gating', () => {
  it('hides follow-up pain fields in Surgery until pain is confirmed, and skips hidden required fields', () => {
    const surgery = getDepartmentPostingSchema('general_surgery');
    const painSiteField = surgery.fields.find((f) => f.key === 'pain_quadrant')!;
    const painlessSiteField = surgery.fields.find((f) => f.key === 'lump_or_ulcer_site')!;
    const vomitingTypeField = surgery.fields.find((f) => f.key === 'vomiting_type')!;

    // Not asked yet -> pain & vomiting follow-ups hidden and NOT required
    expect(isIntakeFieldVisible(painSiteField, {})).toBe(false);
    expect(isIntakeFieldVisible(painlessSiteField, {})).toBe(false);
    expect(isIntakeFieldVisible(vomitingTypeField, {})).toBe(false);
    const reqBlank = validateRequiredDepartmentFields(surgery, {});
    expect(reqBlank.requiredCount).toBe(2); // pain_present + bowel_flatus only

    // Pain confirmed -> pain_quadrant & pain_character become visible & required
    const yesValues = { pain_present: 'Yes — pain present', bowel_flatus: 'Passing both stool & flatus' };
    expect(isIntakeFieldVisible(painSiteField, yesValues)).toBe(true);
    expect(isIntakeFieldVisible(painlessSiteField, yesValues)).toBe(false);
    const reqYes = validateRequiredDepartmentFields(surgery, yesValues);
    expect(reqYes.valid).toBe(false);
    expect(reqYes.missingLabels).toContain('Primary Pain Site');

    // Painless confirmed -> painless lump field shows; pain fields stay hidden & unserialized
    const noValues = {
      pain_present: 'No — painless',
      pain_quadrant: 'Right Iliac Fossa (RIF)', // stale hidden value must NOT serialize
      bowel_flatus: 'Passing both stool & flatus',
      lump_or_ulcer_site: 'Inguinal / groin hernia swelling',
    };
    expect(isIntakeFieldVisible(painSiteField, noValues)).toBe(false);
    expect(isIntakeFieldVisible(painlessSiteField, noValues)).toBe(true);
    expect(validateRequiredDepartmentFields(surgery, noValues).valid).toBe(true);
    const serialized = serializeSpecializedDetails(surgery, noValues);
    expect(serialized['Primary Pain Site']).toBeUndefined();
    expect(serialized['Painless Lump / Swelling / Ulcer Site']).toBe('Inguinal / groin hernia swelling');
  });

  it('gates Respiratory sputum and Ophthalmology pain severity accurately', () => {
    const resp = getDepartmentPostingSchema('respiratory_medicine');
    const sputum = resp.fields.find((f) => f.key === 'sputum_type')!;
    expect(isIntakeFieldVisible(sputum, { cough_character: 'Dry / non-productive' })).toBe(false);
    expect(isIntakeFieldVisible(sputum, { cough_character: 'No cough' })).toBe(false);
    expect(isIntakeFieldVisible(sputum, { cough_character: 'Productive (sputum)' })).toBe(true);

    const eye = getDepartmentPostingSchema('ophthalmology');
    const eyePain = eye.fields.find((f) => f.key === 'eye_pain_severity')!;
    expect(isIntakeFieldVisible(eyePain, { pain_classification: 'Painless' })).toBe(false);
    expect(isIntakeFieldVisible(eyePain, { pain_classification: 'Painful' })).toBe(true);
  });
});

describe('Multi-style paragraph summaries & 6-format report exports', () => {
  it('resolves all 5 distinct paragraph summary styles even when report omits summaryParagraphs', () => {
    const resolved = resolveSummaryParagraphs('General Medicine', SAMPLE_INTAKE, SAMPLE_REPORT);
    expect(SUMMARY_PARAGRAPH_TYPES).toHaveLength(5);
    for (const meta of SUMMARY_PARAGRAPH_TYPES) {
      expect(resolved[meta.key].length).toBeGreaterThan(40);
    }
    expect(resolved.isbarHandover).toContain('Situation:');
    expect(resolved.patientFriendly).toContain('cannot confirm a diagnosis');
  });

  it('exports valid downloadable artifacts in all 6 file formats (.txt, .md, .doc, .html, .json, .csv)', () => {
    const summaries = resolveSummaryParagraphs('General Medicine', SAMPLE_INTAKE, SAMPLE_REPORT);
    expect(CLINICAL_EXPORT_FORMATS).toHaveLength(6);

    for (const meta of CLINICAL_EXPORT_FORMATS) {
      const artifact = buildClinicalExportArtifact({
        format: meta.format,
        deptName: 'General Medicine',
        intake: SAMPLE_INTAKE,
        report: SAMPLE_REPORT,
        summaries,
      });
      expect(artifact.filename.endsWith(`.${meta.extension}`)).toBe(true);
      expect(artifact.content.length).toBeGreaterThan(200);
      expect(artifact.content).toContain('Acute pyelonephritis');
    }

    const docArt = buildClinicalExportArtifact({
      format: 'doc',
      deptName: 'General Medicine',
      intake: SAMPLE_INTAKE,
      report: SAMPLE_REPORT,
      summaries,
    });
    expect(docArt.content).toContain('schemas-microsoft-com:office:word');
    expect(docArt.content).toContain('GB51');

    const jsonArt = buildClinicalExportArtifact({
      format: 'json',
      deptName: 'General Medicine',
      intake: SAMPLE_INTAKE,
      report: SAMPLE_REPORT,
      summaries,
    });
    const parsed = JSON.parse(jsonArt.content) as { report: { summaryParagraphs: Record<string, string> } };
    expect(parsed.report.summaryParagraphs.wardPresentation).toBeTruthy();

    const csvArt = buildClinicalExportArtifact({
      format: 'csv',
      deptName: 'General Medicine',
      intake: SAMPLE_INTAKE,
      report: SAMPLE_REPORT,
      summaries,
    });
    expect(csvArt.content).toContain('"Differential Matrix"');
    expect(csvArt.content).toContain('"Summary Paragraph"');
  });
});
