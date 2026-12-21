import { describe, expect, it } from 'vitest';
import {
  CLINICAL_DEPARTMENT_IDS,
  CLINICAL_DEPARTMENTS,
  ClinicalIntakeSchema,
  ClinicalReportResponseSchema,
  QA_CLINICAL_SCENARIOS,
  detectDeterministicRedFlags,
  formatClinicalReportMarkdown,
  getClinicalDepartment,
  questionAsksForProhibitedVitalsOrLabs,
  sanitizeDeIdentifiedInput,
} from '../../packages/config/src/clinical-reasoning.ts';

describe('Clinical Mentor — 13-Department Reasoning Definitions', () => {
  it('defines all 13 independent clinical department pathways', () => {
    expect(CLINICAL_DEPARTMENTS).toHaveLength(13);
    expect(CLINICAL_DEPARTMENT_IDS).toHaveLength(13);

    expect([...CLINICAL_DEPARTMENT_IDS]).toEqual([
      'general_medicine',
      'general_surgery',
      'obgyn',
      'paediatrics',
      'orthopaedics',
      'ent',
      'ophthalmology',
      'dermatology',
      'psychiatry',
      'respiratory_medicine',
      'cardiology',
      'neurology',
      'urology',
    ]);

    for (const dept of CLINICAL_DEPARTMENTS) {
      expect(dept.name.length).toBeGreaterThan(0);
      expect(dept.historyPhases.length).toBeGreaterThanOrEqual(4);
      expect(dept.keyRiskFactors.length).toBeGreaterThanOrEqual(4);
      expect(dept.complicationSignals.length).toBeGreaterThanOrEqual(3);
      expect(dept.vivaDomains.length).toBeGreaterThanOrEqual(4);
      expect(dept.forbiddenRoutinePrompts.length).toBeGreaterThanOrEqual(6);
      expect(dept.systemDirective.length).toBeGreaterThanOrEqual(80);
      expect(dept.exampleScenarios.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('resolves unique directives for ENT vs General Medicine', () => {
    const ent = getClinicalDepartment('ent');
    const med = getClinicalDepartment('general_medicine');
    expect(ent.systemDirective).not.toBe(med.systemDirective);
    expect(ent.systemDirective.toLowerCase()).toContain('ear');
    expect(med.systemDirective.toLowerCase()).toContain('pyelonephritis');
  });

  it('validates all 10 mandatory QA clinical scenarios against ClinicalIntakeSchema', () => {
    expect(QA_CLINICAL_SCENARIOS).toHaveLength(10);
    for (const sc of QA_CLINICAL_SCENARIOS) {
      const parsed = ClinicalIntakeSchema.safeParse(sc.intake);
      expect(parsed.success).toBe(true);
      expect(sc.departmentId).toBe(sc.intake.departmentId);
      expect(getClinicalDepartment(sc.departmentId).id).toBe(sc.departmentId);
    }
  });
});

describe('Clinical Mentor — Safety, Red Flags & History-Only Guards', () => {
  it('triggers emergency red flags on ACS chest pain, stroke/SAH, suicidal risk, ectopic & airway/SJS emergencies', () => {
    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'cardiology',
          complaints: ['Central chest pain', 'Profuse sweating', 'Radiation to left arm'],
        },
        [],
      )?.urgency,
    ).toBe('emergency');

    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'neurology',
          complaints: ['Severe headache', 'Right-sided weakness and slurred speech'],
        },
        [],
      )?.urgency,
    ).toBe('emergency');

    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'psychiatry',
          complaints: ['Low mood'],
          additionalInfo: 'Reports thoughts of self-harm',
        },
        [],
      )?.urgency,
    ).toBe('emergency');

    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'obgyn',
          complaints: ['Missed period', 'Severe unilateral pelvic pain'],
        },
        [],
      )?.urgency,
    ).toBe('emergency');

    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'dermatology',
          complaints: ['Rash', 'Mucosal erosions in mouth'],
        },
        [],
      )?.urgency,
    ).toBe('emergency');
  });

  it('does not trigger false emergency alert for uncomplicated ear pain', () => {
    expect(
      detectDeterministicRedFlags(
        {
          departmentId: 'ent',
          complaints: ['Right ear pain', 'Reduced hearing'],
          duration: '5 days',
        },
        [],
      ),
    ).toBeNull();
  });

  it('flags routine vitals/lab questions while allowing subjective symptoms', () => {
    expect(questionAsksForProhibitedVitalsOrLabs('What is the blood pressure reading?')).toBe(true);
    expect(questionAsksForProhibitedVitalsOrLabs('What is his SpO2 level?')).toBe(true);
    expect(questionAsksForProhibitedVitalsOrLabs('What is the urine routine report?')).toBe(true);
    expect(questionAsksForProhibitedVitalsOrLabs('What is the CT report showing?')).toBe(true);

    expect(
      questionAsksForProhibitedVitalsOrLabs('Did the patient have fever with chills or rigors?'),
    ).toBe(false);
    expect(
      questionAsksForProhibitedVitalsOrLabs('Has urine output noticeably decreased (oliguria)?'),
    ).toBe(false);
    expect(
      questionAsksForProhibitedVitalsOrLabs('Is the breathlessness worse on lying flat?'),
    ).toBe(false);
  });

  it('masks accidental emails, phone numbers, and hospital IDs before AI calls', () => {
    const raw = 'Patient email test@example.com phone +91 9876543210 UHID: HOSP-99421 ABHA: 123456';
    const clean = sanitizeDeIdentifiedInput(raw);
    expect(clean).not.toContain('test@example.com');
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('HOSP-99421');
    expect(clean).not.toContain('123456');
    expect(clean).toContain('[email-removed]');
    expect(clean).toContain('[phone-removed]');
    expect(clean).toContain('[id-removed]');
  });
});

describe('Clinical Mentor — Report Formatting Contract', () => {
  it('validates and formats all 6 numbered sections into copy-ready Markdown', () => {
    const sampleReport = {
      singleLineDiagnosis:
        '48-year-old female with right-sided acute pyelonephritis — possible complicated UTI requiring urgent evaluation.',
      diagnosisBasisLabel: 'Provisional — History-Based Clinical Impression' as const,
      urgentSafetyBanner: null,
      hopi: 'Four days ago the patient developed burning micturition preceded by subjective fever with chills, followed by right flank pain.',
      caseSummary:
        'A 48-year-old female presents with a 4-day history of dysuria, prior fever, and right flank pain suggesting acute pyelonephritis.',
      clinicalReasoning: {
        whyMostProbable:
          'Combination of flank pain, dysuria, and preceding fever strongly points to upper urinary tract infection.',
        supportingFindings: ['Right flank localisation', 'Dysuria', 'Preceding fever'],
        alternativesConsidered: [
          {
            diagnosis: 'Ureteric calculus',
            whyConsidered: 'Unilateral flank pain',
            whyLessLikely: 'Preceding febrile illness and dysuria favour infection unless obstructed stone.',
          },
        ],
        riskFactorsIdentified: ['Prior diabetes mellitus'],
        complicationsToConsider: ['Renal abscess', 'Emphysematous pyelonephritis'],
        unelicitedImportantHistory: ['History of previous UTI episodes'],
        confirmationNote:
          'Provisional impression based on history alone; examination and targeted tests are required.',
      },
      investigations: {
        essentialInitial: [
          {
            name: 'Urine routine & culture/sensitivity',
            whyIndicated: 'Confirms pyuria/bacteriuria and guides targeted antibiotics.',
            identifiesOrExcludes: 'Differentiates infectious UTI from non-infectious flank pain.',
          },
        ],
        conditionalAdvanced: [
          {
            name: 'USG / CECT KUB',
            whyIndicated: 'Rules out obstruction, abscess, or emphysematous change in diabetics.',
            identifiesOrExcludes: 'Identifies hydronephrosis, stones, or gas in renal parenchyma.',
          },
        ],
      },
      vivaQuestions: [
        {
          id: 'v1',
          category: 'Diagnosis' as const,
          question: 'Why does flank pain with fever differentiate pyelonephritis from cystitis?',
          answer: 'Cystitis is confined to the bladder without systemic fever or loin tenderness.',
          examinerTip: 'Always mention renal angle tenderness as an exam step to confirm.',
        },
        {
          id: 'v2',
          category: 'Complications' as const,
          question: 'Which life-threatening complication must be ruled out in diabetic pyelonephritis?',
          answer: 'Emphysematous pyelonephritis and perinephric abscess.',
        },
        {
          id: 'v3',
          category: 'Investigations' as const,
          question: 'What is the investigation of choice for suspected emphysematous pyelonephritis?',
          answer: 'CT KUB to detect gas within the renal parenchyma or collecting system.',
        },
        {
          id: 'v4',
          category: 'Anatomy' as const,
          question: 'Where is the renal angle located?',
          answer: 'Junction of the lower border of the 12th rib and outer border of erector spinae.',
        },
        {
          id: 'v5',
          category: 'Differentials' as const,
          question: 'What surgical mimic can resemble right-sided pyelonephritis?',
          answer: 'Retrocaecal acute appendicitis.',
        },
        {
          id: 'v6',
          category: 'Management Principles' as const,
          question: 'What is the first priority if obstructed infected kidney is suspected?',
          answer: 'Urgent decompression (DJ stent or PCN) alongside empirical antibiotics.',
        },
      ],
    };

    expect(ClinicalReportResponseSchema.safeParse(sampleReport).success).toBe(true);

    const md = formatClinicalReportMarkdown(
      'General Medicine',
      {
        departmentId: 'general_medicine',
        complaints: ['Right-sided abdominal pain', 'Dysuria', 'Fever'],
        duration: '4 days',
      },
      sampleReport,
    );

    expect(md).toContain('## 1. Single-Line Clinical Diagnosis');
    expect(md).toContain('## 2. Complete HOPI');
    expect(md).toContain('## 3. Case Summary');
    expect(md).toContain('## 4. Clinical Reasoning');
    expect(md).toContain('## 5. Prioritised Investigations to Suggest');
    expect(md).toContain('## 6. Case-Specific Viva Questions');
  });
});
