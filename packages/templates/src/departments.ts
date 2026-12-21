import {
  DepartmentCatalogueEntrySchema,
  TemplateDefinitionSchema,
  type DepartmentCatalogueEntry,
  type FactState,
  type FieldImportance,
  type FieldInputType,
  type FieldOption,
  type FieldRequirement,
  type OutputMapping,
  type ReportProfileId,
  type TemplateDefinition,
  type TemplateField,
  type TemplateSection,
} from '@casequill/schemas';

const ALL_TEXT_STATES: FactState[] = [
  'present',
  'negative',
  'not_entered',
  'not_asked',
  'not_available',
  'not_applicable',
  'needs_review',
  'conflicting',
];

const SIGN_STATES: FactState[] = [
  'present',
  'negative',
  'not_examined',
  'not_entered',
  'not_available',
  'not_applicable',
  'needs_review',
  'conflicting',
];

const VITAL_STATES: FactState[] = [
  'present',
  'not_entered',
  'not_examined',
  'not_available',
  'needs_review',
  'conflicting',
];

const SELECT_STATES: FactState[] = [
  'present',
  'not_entered',
  'not_asked',
  'not_available',
  'not_applicable',
  'needs_review',
  'conflicting',
];

const USER_ONLY_STATES: FactState[] = [
  'present',
  'not_entered',
  'needs_review',
  'conflicting',
];

const FULL_PROFILES: ReportProfileId[] = [
  'full_case_sheet',
  'concise_summary',
  'history_only',
  'examination_only',
  'investigations_only',
  'isbar_handover',
  'blank_template',
];

const FOCUSED_PROFILES: ReportProfileId[] = [
  'full_case_sheet',
  'concise_summary',
  'history_only',
  'examination_only',
  'blank_template',
];

function mkSection(
  id: string,
  order: number,
  title: string,
  shortTitle: string,
  description: string,
  category: TemplateSection['category'],
  extra?: Pick<TemplateSection, 'isUserWrittenOnly' | 'isSensitive'>,
): TemplateSection {
  return {
    id,
    order,
    title: `${order}. ${title}`,
    shortTitle,
    description,
    category,
    ...extra,
  };
}

function mkField(
  id: string,
  label: string,
  sectionId: string,
  inputType: FieldInputType,
  displayOrder: number,
  opts?: {
    helpText?: string;
    placeholder?: string;
    requirement?: FieldRequirement;
    importance?: FieldImportance;
    unit?: string;
    durationUnits?: string[];
    min?: number;
    max?: number;
    step?: number;
    milestones?: number[];
    quickPresets?: string[];
    options?: FieldOption[];
    conditionalRule?: TemplateField['conditionalRule'];
    sensitive?: boolean;
    outputMappings?: OutputMapping[];
    allowDetailNote?: boolean;
    applicableFactStates?: FactState[];
    primaryFactStates?: FactState[];
  },
): TemplateField {
  const requirement = opts?.requirement ?? 'optional';
  const importance =
    opts?.importance ??
    (requirement === 'required'
      ? 'essential'
      : requirement === 'conditional'
        ? 'conditional'
        : 'optional');
  const defaultStates =
    inputType === 'fact_sign'
      ? SIGN_STATES
      : inputType === 'number' || inputType === 'range_slider' || inputType === 'bp_pair'
        ? VITAL_STATES
        : inputType === 'segmented' ||
            inputType === 'radio_inline' ||
            inputType === 'radio_cards' ||
            inputType === 'checkbox_group' ||
            inputType === 'multi_chips' ||
            inputType === 'select' ||
            inputType === 'laterality' ||
            inputType === 'region_select' ||
            inputType === 'date' ||
            inputType === 'duration'
          ? SELECT_STATES
          : inputType === 'complaints_list'
            ? ['present', 'not_entered', 'not_asked', 'not_available', 'needs_review', 'conflicting']
            : inputType === 'investigations_list'
              ? ['present', 'not_entered', 'not_available', 'not_applicable', 'needs_review', 'conflicting']
              : ALL_TEXT_STATES;

  const states = opts?.applicableFactStates ?? (defaultStates as FactState[]);
  const primaryFactStates =
    opts?.primaryFactStates ??
    (inputType === 'fact_sign'
      ? ['present', 'negative', 'not_examined', 'not_entered']
      : states.slice(0, Math.min(4, states.length)));

  return {
    id,
    label,
    sectionId,
    inputType,
    requirement,
    importance,
    displayOrder,
    applicableFactStates: states,
    primaryFactStates,
    outputMappings: opts?.outputMappings ?? ['case_sheet', 'presentation'],
    sharingSensitivity: opts?.sensitive ? 'caution_identifier' : 'standard',
    ...(opts?.helpText ? { helpText: opts.helpText } : {}),
    ...(opts?.placeholder ? { placeholder: opts.placeholder } : {}),
    ...(opts?.unit ? { unit: opts.unit } : {}),
    ...(opts?.durationUnits ? { durationUnits: opts.durationUnits } : {}),
    ...(opts?.min !== undefined ? { min: opts.min } : {}),
    ...(opts?.max !== undefined ? { max: opts.max } : {}),
    ...(opts?.step !== undefined ? { step: opts.step } : {}),
    ...(opts?.milestones ? { milestones: opts.milestones } : {}),
    ...(opts?.quickPresets ? { quickPresets: opts.quickPresets } : {}),
    ...(opts?.options ? { options: opts.options } : {}),
    ...(opts?.conditionalRule ? { conditionalRule: opts.conditionalRule } : {}),
    ...(opts?.sensitive ? { sensitive: true } : {}),
    ...(opts?.allowDetailNote ? { allowDetailNote: true } : {}),
  };
}

function buildTemplate(def: Omit<TemplateDefinition, 'version' | 'reviewStatus' | 'reviewNotice' | 'authorRole' | 'reviewerRole' | 'reviewDate'>): TemplateDefinition {
  return TemplateDefinitionSchema.parse({
    ...def,
    version: 1,
    reviewStatus: 'review_pending',
    reviewNotice: 'Draft template — clinical review pending',
    authorRole: 'CaseQuill seed template (clinician review & approval required)',
    reviewerRole: null,
    reviewDate: null,
  });
}

// ----------------------------------------------------------------------------
// 1. GENERAL SURGERY
// ----------------------------------------------------------------------------
export const SURGERY_LONG_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'surgery.long_case',
  departmentSlug: 'general-surgery',
  departmentName: 'General Surgery',
  slug: 'surgery-long-case',
  name: 'Surgery Long Case',
  description: 'Structured surgical history, local/regional examination, investigations, and user-written summary.',
  caseType: 'long',
  extendedCaseType: 'long',
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaints', 'Complaints', 'Chief surgical complaints and duration in chronological order.', 'history'),
    mkSection('hpi', 2, 'History of presenting illness', 'HPI', 'Onset, progression, swelling/pain features, and reported associated symptoms.', 'history'),
    mkSection('past_med_surg', 3, 'Past medical & surgical history', 'Past history', 'Prior operations, hospitalisations, medications, and allergies reported.', 'history'),
    mkSection('general_exam', 4, 'General examination & vitals', 'General exam', 'Record only findings you actually measured or examined.', 'examination'),
    mkSection('local_exam', 5, 'Local / regional surgical examination', 'Local exam', 'Site, side, inspection, palpation, and regional findings entered by you.', 'examination'),
    mkSection('systemic_exam', 6, 'Systemic examination', 'Systemic exam', 'Relevant systemic findings documented by you.', 'examination'),
    mkSection('investigations', 7, 'Investigations (text summary)', 'Investigations', 'Manual text entries only. No image uploads or automatic interpretation.', 'investigations'),
    mkSection('assessment_plan', 8, 'Your summary & case presentation notes', 'Your summary', 'Written strictly by you. CaseQuill never proposes diagnoses or procedures.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaints & duration', 'presenting_complaints', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      helpText: 'Use study codes only — never enter patient names or hospital IDs.',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_complaints', 'presentation'],
    }),
    mkField('history.onset_pattern', 'Onset pattern', 'hpi', 'radio_inline', 2, {
      importance: 'recommended',
      options: [
        { value: 'sudden', label: 'Sudden' },
        { value: 'gradual', label: 'Gradual' },
        { value: 'recurrent', label: 'Recurrent' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('history.associated_sx', 'Associated symptoms', 'hpi', 'checkbox_group', 3, {
      importance: 'recommended',
      options: [
        { value: 'pain', label: 'Pain' },
        { value: 'fever', label: 'Fever' },
        { value: 'vomiting', label: 'Vomiting' },
        { value: 'swelling_growth', label: 'Swelling growth' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'weight_change', label: 'Weight change' },
      ],
    }),
    mkField('history.hpi_course', 'History of presenting illness (entered by you)', 'hpi', 'textarea', 4, {
      requirement: 'required',
      importance: 'essential',
      quickPresets: ['Onset', 'Site', 'Progression', 'Aggravating', 'Relieving'],
      placeholder: 'Onset, site, progression, aggravating/relieving factors...',
      outputMappings: ['case_sheet', 'isbar_situation', 'presentation'],
    }),
    mkField('history.surgical_red_flag_type', 'Primary surgical presentation category', 'hpi', 'radio_cards', 5, {
      importance: 'recommended',
      options: [
        { value: 'swelling', label: 'Swelling / Lump', helpText: 'Unlocks swelling-specific history note' },
        { value: 'pain', label: 'Pain / Acute abdomen', helpText: 'Unlocks pain progression details' },
        { value: 'ulcer_wound', label: 'Ulcer / Wound / Sinus', helpText: 'Unlocks discharge & margin history' },
        { value: 'other', label: 'Other surgical concern' },
      ],
    }),
    mkField('history.swelling_details', 'Swelling progression details', 'hpi', 'textarea', 6, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Rate of growth, changes with posture/cough, pain history...',
      conditionalRule: { fieldId: 'history.surgical_red_flag_type', equals: 'swelling' },
    }),
    mkField('history.ulcer_details', 'Ulcer / wound discharge & duration details', 'hpi', 'textarea', 7, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Onset, discharge reported, trauma or pressure history...',
      conditionalRule: { fieldId: 'history.surgical_red_flag_type', equals: 'ulcer_wound' },
    }),
    mkField('history.past_history', 'Previous medical & surgical history', 'past_med_surg', 'textarea', 8, {
      requirement: 'required',
      importance: 'essential',
      placeholder: 'Previous surgeries, anaesthesia events if known, chronic illness...',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_med_surg', 'textarea', 9, {
      requirement: 'required',
      importance: 'essential',
      placeholder: 'Current medicines and reported drug allergies...',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('exam.vital_pulse', 'Pulse', 'general_exam', 'range_slider', 10, {
      unit: '/min',
      min: 30,
      max: 200,
      step: 1,
      milestones: [60, 80, 100, 130],
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_bp', 'Blood pressure (BP)', 'general_exam', 'bp_pair', 11, {
      unit: 'mmHg',
      importance: 'recommended',
      placeholder: 'e.g., 120/80',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_temp', 'Temperature', 'general_exam', 'range_slider', 12, {
      unit: '°F',
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      importance: 'optional',
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.pain_score', 'Pain score (reported)', 'general_exam', 'range_slider', 13, {
      unit: '/10',
      min: 0,
      max: 10,
      step: 1,
      milestones: [0, 3, 6, 9],
      importance: 'recommended',
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.sign_pallor', 'Pallor', 'general_exam', 'fact_sign', 14, { allowDetailNote: true, outputMappings: ['case_sheet', 'cue_positives', 'cue_negatives', 'presentation'] }),
    mkField('exam.local_laterality', 'Laterality / side', 'local_exam', 'laterality', 15, { importance: 'recommended' }),
    mkField('exam.local_region', 'Anatomical region', 'local_exam', 'select', 16, {
      importance: 'recommended',
      options: [
        { value: 'head_neck', label: 'Head & Neck' },
        { value: 'breast_chest', label: 'Breast / Chest wall' },
        { value: 'abdomen', label: 'Abdomen' },
        { value: 'inguinal_hernia', label: 'Inguinal / Groin' },
        { value: 'upper_limb', label: 'Upper limb' },
        { value: 'lower_limb', label: 'Lower limb' },
        { value: 'perianal', label: 'Perianal / Perineal' },
        { value: 'other', label: 'Other site' },
      ],
    }),
    mkField('exam.local_size_cm', 'Approx. size (optional)', 'local_exam', 'number', 17, {
      unit: 'cm',
      min: 0,
      max: 100,
      step: 0.5,
      importance: 'optional',
    }),
    mkField('exam.local_consistency', 'Consistency (if palpated)', 'local_exam', 'select', 18, {
      importance: 'optional',
      options: [
        { value: 'soft', label: 'Soft' },
        { value: 'firm', label: 'Firm' },
        { value: 'hard', label: 'Hard' },
        { value: 'cystic', label: 'Cystic' },
        { value: 'variable', label: 'Variable' },
        { value: 'not_assessed', label: 'Not assessed' },
      ],
    }),
    mkField('exam.local_signs', 'Local signs checked', 'local_exam', 'checkbox_group', 19, {
      importance: 'recommended',
      options: [
        { value: 'swelling', label: 'Swelling' },
        { value: 'tenderness', label: 'Tenderness' },
        { value: 'redness', label: 'Redness' },
        { value: 'warmth', label: 'Warmth' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'scar', label: 'Scar' },
      ],
    }),
    mkField('exam.local_inspection', 'Local inspection findings', 'local_exam', 'textarea', 20, {
      placeholder: 'Size, shape, skin changes, scars, visible pulsations if examined...',
      quickPresets: ['Size/shape', 'Skin changes', 'Scars', 'Visible pulsation'],
      importance: 'optional',
    }),
    mkField('exam.local_palpation', 'Local palpation findings', 'local_exam', 'textarea', 21, {
      placeholder: 'Temperature, tenderness, consistency, margins, mobility if examined...',
      quickPresets: ['Temp', 'Tenderness', 'Consistency', 'Margins', 'Mobility'],
      importance: 'optional',
    }),
    mkField('exam.system_other', 'Relevant systemic examination', 'systemic_exam', 'textarea', 22, {
      placeholder: 'Abdomen / respiratory / CVS / lymph node findings as examined...',
      quickPresets: ['Abdomen', 'CVS', 'Respiratory', 'Lymph nodes'],
    }),
    mkField('investigations.entries', 'Manual investigations & imaging summary', 'investigations', 'investigations_list', 23),
    mkField('assessment.user_assessment', 'Your clinical summary (written by you)', 'assessment_plan', 'textarea', 24, {
      applicableFactStates: USER_ONLY_STATES,
      helpText: 'CaseQuill never auto-generates surgical diagnoses or operative plans.',
      outputMappings: ['case_sheet', 'isbar_assessment', 'presentation'],
    }),
    mkField('assessment.user_request_plan', 'Your presentation / discussion points', 'assessment_plan', 'textarea', 25, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ['case_sheet', 'isbar_request', 'presentation'],
    }),
  ],
});

export const SURGERY_SHORT_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'surgery.short_case',
  departmentSlug: 'general-surgery',
  departmentName: 'General Surgery',
  slug: 'surgery-short-case',
  name: 'Surgery Short Case',
  description: 'Focused surgical bedside examination and presentation sheet for ward rounds.',
  caseType: 'short',
  extendedCaseType: 'short',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaint & side', 'Complaint', 'Main surgical problem and site.', 'history'),
    mkSection('local_exam', 2, 'Focused local examination', 'Local exam', 'Inspection, palpation, and regional findings examined.', 'examination'),
    mkSection('assessment_plan', 3, 'Your short-case summary', 'Summary', 'Strictly user-written viva notes.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaint & duration', 'presenting_complaints', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('exam.local_laterality', 'Laterality / side', 'presenting_complaints', 'laterality', 2, { importance: 'recommended' }),
    mkField('exam.local_region', 'Region', 'presenting_complaints', 'select', 3, {
      importance: 'recommended',
      options: [
        { value: 'head_neck', label: 'Head & Neck' },
        { value: 'breast_chest', label: 'Breast / Chest' },
        { value: 'abdomen', label: 'Abdomen' },
        { value: 'groin', label: 'Inguinal / Groin' },
        { value: 'limb', label: 'Upper / Lower limb' },
        { value: 'other', label: 'Other site' },
      ],
    }),
    mkField('exam.local_size_cm', 'Approx. size', 'local_exam', 'number', 4, { unit: 'cm', min: 0, max: 100, step: 0.5, importance: 'recommended' }),
    mkField('exam.local_consistency', 'Consistency', 'local_exam', 'radio_inline', 5, {
      importance: 'recommended',
      options: [
        { value: 'soft', label: 'Soft' },
        { value: 'firm', label: 'Firm' },
        { value: 'hard', label: 'Hard' },
        { value: 'cystic', label: 'Cystic' },
      ],
    }),
    mkField('exam.local_signs', 'Local signs checked', 'local_exam', 'checkbox_group', 6, {
      importance: 'recommended',
      options: [
        { value: 'swelling', label: 'Swelling' },
        { value: 'tenderness', label: 'Tenderness' },
        { value: 'redness', label: 'Redness' },
        { value: 'discharge', label: 'Discharge' },
      ],
    }),
    mkField('exam.local_inspection', 'Inspection findings', 'local_exam', 'textarea', 7, { importance: 'optional', quickPresets: ['Site', 'Shape', 'Skin', 'Scar'] }),
    mkField('exam.local_palpation', 'Palpation & special test findings', 'local_exam', 'textarea', 8, { importance: 'optional', quickPresets: ['Temp', 'Tenderness', 'Margins', 'Mobility'] }),
    mkField('assessment.user_assessment', 'Your impression / viva note (written by you)', 'assessment_plan', 'textarea', 9, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ['case_sheet', 'isbar_assessment', 'presentation'],
    }),
  ],
});

// ----------------------------------------------------------------------------
// 2. OBSTETRICS & GYNAECOLOGY (Sensitive fields optional!)
// ----------------------------------------------------------------------------
export const OBGYN_OBSTETRIC_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'obgyn.obstetric_case',
  departmentSlug: 'obstetrics-gynaecology',
  departmentName: 'Obstetrics & Gynaecology',
  slug: 'obgyn-obstetric-case',
  name: 'Obstetric Case',
  description: 'Structured obstetric, antenatal, menstrual, and examination notes. Sensitive details are optional.',
  caseType: 'long',
  extendedCaseType: 'long',
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaints', 'Complaints', 'Main obstetric complaints and duration.', 'history'),
    mkSection('menstrual_obstetric', 2, 'Menstrual & obstetric history (sensitive — optional)', 'Obstetric hx', 'Optional sensitive documentation. Enter only de-identified educational details.', 'history', { isSensitive: true }),
    mkSection('antenatal', 3, 'Current pregnancy & antenatal history', 'Antenatal', 'Reported antenatal visits, symptoms, and recorded dates.', 'history', { isSensitive: true }),
    mkSection('past_med_history', 4, 'Past, medication & allergy history', 'Past history', 'Prior medical/surgical history and reported allergies.', 'history'),
    mkSection('obstetric_exam', 5, 'General & obstetric examination', 'Obstetric exam', 'Only findings actually examined and measured by you.', 'examination'),
    mkSection('investigations', 6, 'Investigations (text summary)', 'Investigations', 'Manual text entries only. No scan uploads.', 'investigations'),
    mkSection('assessment_plan', 7, 'Your case summary', 'Your summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaints & duration', 'presenting_complaints', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_complaints', 'presentation'],
    }),
    mkField('obgyn.trimester', 'Trimester (optional)', 'menstrual_obstetric', 'segmented', 2, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: '1st', label: '1st' },
        { value: '2nd', label: '2nd' },
        { value: '3rd', label: '3rd' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('obgyn.gestational_weeks', 'Gestational age (optional)', 'menstrual_obstetric', 'range_slider', 3, {
      sensitive: true,
      importance: 'optional',
      unit: 'wks',
      min: 4,
      max: 42,
      step: 1,
      milestones: [12, 24, 32, 38],
    }),
    mkField('obgyn.cycle_regularity', 'Prior cycle regularity (optional)', 'menstrual_obstetric', 'radio_inline', 4, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'regular', label: 'Regular' },
        { value: 'irregular', label: 'Irregular' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('obgyn.parity_summary', 'Recorded obstetric index (e.g., G/P summary)', 'menstrual_obstetric', 'text', 5, {
      sensitive: true,
      importance: 'optional',
      placeholder: 'Enter only if recorded and appropriate (optional)',
    }),
    mkField('obgyn.lmp_date', 'Reported LMP date', 'menstrual_obstetric', 'date', 6, {
      sensitive: true,
      importance: 'optional',
      helpText: 'Optional; avoid pairing with identifying dates or names.',
    }),
    mkField('obgyn.menstrual_history', 'Menstrual history notes', 'menstrual_obstetric', 'textarea', 7, {
      sensitive: true,
      importance: 'optional',
      placeholder: 'Cycle regularity/duration as reported (optional)...',
    }),
    mkField('obgyn.previous_obstetric_hx', 'Previous obstetric history notes', 'menstrual_obstetric', 'textarea', 8, {
      sensitive: true,
      importance: 'optional',
    }),
    mkField('obgyn.anc_visits', 'Reported ANC visits (optional)', 'antenatal', 'number', 9, {
      sensitive: true,
      importance: 'optional',
      unit: 'visits',
      min: 0,
      max: 30,
      step: 1,
    }),
    mkField('obgyn.reported_symptoms', 'Reported antenatal symptoms (optional)', 'antenatal', 'checkbox_group', 10, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'nausea', label: 'Nausea' },
        { value: 'pain', label: 'Pain' },
        { value: 'bleeding', label: 'Bleeding' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'oedema', label: 'Oedema' },
        { value: 'headache', label: 'Headache' },
      ],
    }),
    mkField('obgyn.antenatal_notes', 'Antenatal visits & reported pregnancy history', 'antenatal', 'textarea', 11, {
      sensitive: true,
      importance: 'optional',
    }),
    mkField('history.past_history', 'Relevant medical & surgical history', 'past_med_history', 'textarea', 12, {
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_med_history', 'textarea', 13, {
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('exam.vital_bp', 'Blood pressure (BP)', 'obstetric_exam', 'bp_pair', 14, { unit: 'mmHg', importance: 'recommended', outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'] }),
    mkField('exam.vital_pulse', 'Pulse', 'obstetric_exam', 'range_slider', 15, {
      unit: '/min',
      min: 40,
      max: 180,
      step: 1,
      milestones: [60, 80, 100, 120],
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_temp', 'Temperature', 'obstetric_exam', 'range_slider', 16, {
      unit: '°F',
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      importance: 'optional',
    }),
    mkField('obgyn.fundal_height_cm', 'Fundal height (optional)', 'obstetric_exam', 'number', 17, {
      sensitive: true,
      importance: 'optional',
      unit: 'cm',
      min: 0,
      max: 50,
      step: 1,
    }),
    mkField('exam.sign_pallor', 'Pallor', 'obstetric_exam', 'fact_sign', 18, { allowDetailNote: true }),
    mkField('exam.sign_pedal_oedema', 'Pedal oedema', 'obstetric_exam', 'fact_sign', 19, { allowDetailNote: true }),
    mkField('obgyn.abdominal_exam', 'Obstetric / abdominal examination findings', 'obstetric_exam', 'textarea', 20, {
      placeholder: 'Record only measurements/findings you actually performed...',
      quickPresets: ['Inspection', 'Height', 'Lie/Presentation', 'Auscultation'],
    }),
    mkField('investigations.entries', 'Manual investigations summary', 'investigations', 'investigations_list', 21),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 22, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ['case_sheet', 'isbar_assessment', 'presentation'],
    }),
  ],
});

export const OBGYN_GYNAE_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'obgyn.gynaecology_case',
  departmentSlug: 'obstetrics-gynaecology',
  departmentName: 'Obstetrics & Gynaecology',
  slug: 'obgyn-gynaecology-case',
  name: 'Gynaecology Case',
  description: 'Focused gynaecological history and examination record with optional sensitive sections.',
  caseType: 'short',
  extendedCaseType: 'short',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaints', 'Complaints', 'Chief gynaecological complaints and duration.', 'history'),
    mkSection('menstrual_hx', 2, 'Menstrual & gynaecological history (sensitive — optional)', 'Gynae hx', 'Sensitive fields are strictly optional.', 'history', { isSensitive: true }),
    mkSection('exam', 3, 'Examination findings', 'Exam', 'Only findings actually examined by you.', 'examination'),
    mkSection('assessment_plan', 4, 'Your summary', 'Summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaints & duration', 'presenting_complaints', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('obgyn.reported_symptoms', 'Associated symptoms (optional)', 'presenting_complaints', 'checkbox_group', 2, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'pelvic_pain', label: 'Pelvic pain' },
        { value: 'bleeding', label: 'Abnormal bleeding' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'mass', label: 'Mass / swelling' },
        { value: 'urinary', label: 'Urinary sx' },
      ],
    }),
    mkField('obgyn.cycle_regularity', 'Cycle regularity (optional)', 'menstrual_hx', 'radio_inline', 3, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'regular', label: 'Regular' },
        { value: 'irregular', label: 'Irregular' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('obgyn.bleeding_pattern', 'Flow pattern (optional)', 'menstrual_hx', 'select', 4, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'regular_flow', label: 'Regular flow' },
        { value: 'heavy_flow', label: 'Heavy flow' },
        { value: 'light_flow', label: 'Light flow' },
        { value: 'intermenstrual', label: 'Intermenstrual' },
        { value: 'postmenopausal', label: 'Postmenopausal' },
        { value: 'not_reported', label: 'Not reported' },
      ],
    }),
    mkField('obgyn.menstrual_history', 'Menstrual history', 'menstrual_hx', 'textarea', 5, { sensitive: true }),
    mkField('obgyn.gynae_history', 'Associated gynaecological history', 'menstrual_hx', 'textarea', 6, { sensitive: true }),
    mkField('exam.vital_pulse', 'Pulse', 'exam', 'range_slider', 7, { unit: '/min', min: 40, max: 180, step: 1, milestones: [60, 80, 100, 120] }),
    mkField('exam.vital_bp', 'Blood pressure (BP)', 'exam', 'bp_pair', 8, { unit: 'mmHg' }),
    mkField('exam.general_findings', 'General examination findings', 'exam', 'textarea', 9),
    mkField('exam.abdominal_pelvic_notes', 'Abdominal / focused exam notes (optional)', 'exam', 'textarea', 10, { sensitive: true }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 11, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

// ----------------------------------------------------------------------------
// 3. PAEDIATRICS
// ----------------------------------------------------------------------------
export const PAEDIATRICS_LONG_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'paediatrics.long_case',
  departmentSlug: 'paediatrics',
  departmentName: 'Paediatrics',
  slug: 'paediatrics-long-case',
  name: 'Paediatric Long Case',
  description: 'Informant, birth/perinatal, developmental, immunisation, nutrition, and user-entered growth notes.',
  caseType: 'long',
  extendedCaseType: 'long',
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaints & informant', 'Complaints', 'De-identified source of history and chief complaints.', 'history'),
    mkSection('hpi', 2, 'History of present illness', 'HPI', 'Onset, duration, and progression reported by informant.', 'history'),
    mkSection('birth_dev', 3, 'Birth, perinatal & developmental history', 'Birth & dev', 'Antenatal/postnatal events and reported milestones.', 'history'),
    mkSection('imm_nutrition', 4, 'Immunisation & nutrition history', 'Imm & nutrition', 'Feeding history and immunisation status as reported.', 'history'),
    mkSection('growth_exam', 5, 'User-entered growth & general exam', 'Growth & exam', 'Record measurements only if measured by you. No automatic percentiles.', 'examination'),
    mkSection('systemic_exam', 6, 'Systemic examination', 'Systemic exam', 'Relevant paediatric systemic exam findings.', 'examination'),
    mkSection('investigations', 7, 'Investigations (text summary)', 'Investigations', 'Manual text entries only.', 'investigations'),
    mkSection('assessment_plan', 8, 'Your summary & learning notes', 'Your summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('paed.informant_role', 'Informant relationship (de-identified)', 'presenting_complaints', 'select', 1, {
      importance: 'recommended',
      options: [
        { value: 'mother', label: 'Mother' },
        { value: 'father', label: 'Father' },
        { value: 'caregiver', label: 'Primary caregiver' },
        { value: 'other', label: 'Other / record' },
      ],
    }),
    mkField('paed.age_duration', 'Age band / duration (no birth dates needed)', 'presenting_complaints', 'duration', 2, {
      importance: 'recommended',
      durationUnits: ['days', 'weeks', 'months', 'years'],
    }),
    mkField('history.presenting_complaints', 'Presenting complaints & duration', 'presenting_complaints', 'complaints_list', 3, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_complaints', 'presentation'],
    }),
    mkField('history.hpi_course', 'History of present illness', 'hpi', 'textarea', 4, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'isbar_situation', 'presentation'],
    }),
    mkField('paed.term_status', 'Term status (as reported)', 'birth_dev', 'radio_inline', 5, {
      importance: 'recommended',
      options: [
        { value: 'term', label: 'Term' },
        { value: 'preterm', label: 'Preterm' },
        { value: 'post_term', label: 'Post-term' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('paed.delivery_mode', 'Delivery mode (as reported)', 'birth_dev', 'select', 6, {
      importance: 'recommended',
      options: [
        { value: 'vaginal', label: 'Vaginal delivery' },
        { value: 'lscs', label: 'LSCS' },
        { value: 'assisted', label: 'Assisted' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('paed.milestone_domains', 'Milestone domains reviewed', 'birth_dev', 'checkbox_group', 7, {
      importance: 'recommended',
      options: [
        { value: 'gross_motor', label: 'Gross motor' },
        { value: 'fine_motor', label: 'Fine motor' },
        { value: 'language', label: 'Language' },
        { value: 'social', label: 'Social' },
      ],
    }),
    mkField('paed.birth_perinatal', 'Birth & perinatal history', 'birth_dev', 'textarea', 8, {
      placeholder: 'Antenatal/birth/NICU history as reported...',
      importance: 'optional',
    }),
    mkField('paed.developmental_hx', 'Developmental milestones (as reported)', 'birth_dev', 'textarea', 9),
    mkField('paed.immunisation_status', 'Immunisation status (as reported)', 'imm_nutrition', 'radio_inline', 10, {
      importance: 'recommended',
      options: [
        { value: 'up_to_date_reported', label: 'Up to date' },
        { value: 'incomplete_reported', label: 'Incomplete' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('paed.feeding_mode', 'Feeding mode (as reported)', 'imm_nutrition', 'segmented', 11, {
      importance: 'recommended',
      options: [
        { value: 'exclusive_bf', label: 'Exclusive BF' },
        { value: 'formula', label: 'Formula' },
        { value: 'complementary', label: 'Complementary' },
        { value: 'family_diet', label: 'Family diet' },
      ],
    }),
    mkField('paed.nutrition_hx', 'Nutrition & feeding history', 'imm_nutrition', 'textarea', 12, {
      quickPresets: ['Exclusive BF', 'Complementary', 'Family diet'],
    }),
    mkField('paed.weight_kg', 'Weight entered by you', 'growth_exam', 'range_slider', 13, {
      unit: 'kg',
      min: 1,
      max: 80,
      step: 0.5,
      milestones: [5, 15, 30, 50],
      importance: 'recommended',
    }),
    mkField('paed.height_cm', 'Height / length entered by you', 'growth_exam', 'range_slider', 14, {
      unit: 'cm',
      min: 40,
      max: 190,
      step: 1,
      milestones: [75, 110, 145, 175],
      importance: 'recommended',
    }),
    mkField('paed.muac_cm', 'MUAC (if measured)', 'growth_exam', 'number', 15, {
      unit: 'cm',
      min: 5,
      max: 35,
      step: 0.1,
      importance: 'optional',
    }),
    mkField('exam.vital_pulse', 'Heart rate / pulse', 'growth_exam', 'range_slider', 16, {
      unit: '/min',
      min: 40,
      max: 210,
      step: 1,
      milestones: [80, 110, 140, 170],
      importance: 'recommended',
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_rr', 'Respiratory rate (RR)', 'growth_exam', 'range_slider', 17, {
      unit: '/min',
      min: 10,
      max: 80,
      step: 1,
      milestones: [20, 30, 40, 60],
      importance: 'recommended',
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_spo2', 'SpO2', 'growth_exam', 'range_slider', 18, {
      unit: '%',
      min: 60,
      max: 100,
      step: 1,
      milestones: [88, 92, 95, 100],
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.vital_temp', 'Temperature', 'growth_exam', 'range_slider', 19, {
      unit: '°F',
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      outputMappings: ['case_sheet', 'cue_vitals', 'presentation'],
    }),
    mkField('exam.systemic_findings', 'Systemic examination findings', 'systemic_exam', 'textarea', 20, {
      quickPresets: ['CVS', 'Respiratory', 'Abdomen', 'CNS'],
    }),
    mkField('investigations.entries', 'Manual investigations summary', 'investigations', 'investigations_list', 21),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 22, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

// ----------------------------------------------------------------------------
// 4. ORTHOPAEDICS
// ----------------------------------------------------------------------------
export const ORTHOPAEDICS_TRAUMA_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'orthopaedics.trauma_case',
  departmentSlug: 'orthopaedics',
  departmentName: 'Orthopaedics',
  slug: 'orthopaedics-trauma-case',
  name: 'Orthopaedic & Trauma Case',
  description: 'Musculoskeletal history, laterality, anatomical region selector, injury mechanism, and neurovascular notes.',
  caseType: 'long',
  extendedCaseType: 'long',
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection('presenting_complaints', 1, 'Presenting complaint & side', 'Complaint', 'Chief musculoskeletal complaint, laterality, and anatomical site.', 'history'),
    mkSection('injury_history', 2, 'Injury mechanism & functional history', 'Injury hx', 'Conditional injury details and prior procedures.', 'history'),
    mkSection('past_history', 3, 'Past & medical history', 'Past history', 'Previous injuries, comorbidities, medicines, and allergies.', 'history'),
    mkSection('msk_exam', 4, 'Regional musculoskeletal exam', 'MSK exam', 'Look, feel, move, and neurovascular checks entered by you.', 'examination'),
    mkSection('investigations', 5, 'Investigations (text summary)', 'Investigations', 'Manual text summaries only. No radiograph uploads or AI reads.', 'investigations'),
    mkSection('assessment_plan', 6, 'Your summary', 'Your summary', 'Strictly user-written impression. No diagnostic interpretation.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaint & duration', 'presenting_complaints', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'isbar_situation', 'cue_complaints', 'presentation'],
    }),
    mkField('ortho.laterality', 'Side / laterality', 'presenting_complaints', 'laterality', 2, {
      requirement: 'required',
      importance: 'essential',
    }),
    mkField('ortho.region', 'Anatomical region', 'presenting_complaints', 'region_select', 3, {
      importance: 'recommended',
      options: [
        { value: 'shoulder_arm', label: 'Shoulder / Arm' },
        { value: 'elbow_forearm', label: 'Elbow / Forearm' },
        { value: 'wrist_hand', label: 'Wrist / Hand' },
        { value: 'spine', label: 'Spine / Back' },
        { value: 'hip_pelvis', label: 'Hip / Pelvis' },
        { value: 'thigh_knee', label: 'Thigh / Knee' },
        { value: 'leg_ankle', label: 'Leg / Ankle' },
        { value: 'foot', label: 'Foot' },
      ],
    }),
    mkField('ortho.trauma_present', 'Injury / trauma involved?', 'injury_history', 'radio_inline', 4, {
      importance: 'recommended',
      options: [
        { value: 'yes', label: 'Yes — trauma/injury' },
        { value: 'no', label: 'No — non-traumatic' },
        { value: 'unknown', label: 'Not known' },
      ],
    }),
    mkField('ortho.open_closed', 'Open vs closed injury', 'injury_history', 'radio_inline', 5, {
      requirement: 'conditional',
      importance: 'conditional',
      conditionalRule: { fieldId: 'ortho.trauma_present', equals: 'yes' },
      options: [
        { value: 'closed', label: 'Closed' },
        { value: 'open', label: 'Open wound' },
        { value: 'uncertain', label: 'Uncertain' },
      ],
    }),
    mkField('ortho.injury_mechanism', 'Mechanism of injury', 'injury_history', 'textarea', 6, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Describe fall/impact/twisting mechanism as reported...',
      conditionalRule: { fieldId: 'ortho.trauma_present', equals: 'yes' },
    }),
    mkField('ortho.pain_score', 'Pain score (reported)', 'injury_history', 'range_slider', 7, {
      unit: '/10',
      min: 0,
      max: 10,
      step: 1,
      milestones: [0, 3, 6, 9],
      importance: 'recommended',
    }),
    mkField('ortho.weight_bearing', 'Weight bearing (as reported)', 'injury_history', 'segmented', 8, {
      importance: 'recommended',
      options: [
        { value: 'full', label: 'Full' },
        { value: 'with_aid', label: 'With aid' },
        { value: 'unable', label: 'Unable' },
        { value: 'not_assessed', label: 'Not assessed' },
      ],
    }),
    mkField('ortho.pain_function', 'Pain & functional limitation notes', 'injury_history', 'textarea', 9),
    mkField('history.past_history', 'Previous injuries, surgeries & medical history', 'past_history', 'textarea', 10, { importance: 'recommended' }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_history', 'textarea', 11, { importance: 'recommended' }),
    mkField('ortho.msk_signs', 'MSK signs checked', 'msk_exam', 'checkbox_group', 12, {
      importance: 'recommended',
      options: [
        { value: 'swelling', label: 'Swelling' },
        { value: 'deformity', label: 'Deformity' },
        { value: 'tenderness', label: 'Tenderness' },
        { value: 'restricted_rom', label: 'Restricted ROM' },
        { value: 'crepitus', label: 'Crepitus' },
        { value: 'ecchymosis', label: 'Ecchymosis' },
      ],
    }),
    mkField('ortho.distal_pulse', 'Distal pulse check', 'msk_exam', 'radio_inline', 13, {
      importance: 'recommended',
      options: [
        { value: 'palpable', label: 'Palpable' },
        { value: 'diminished', label: 'Diminished' },
        { value: 'absent', label: 'Absent' },
        { value: 'not_checked', label: 'Not checked' },
      ],
    }),
    mkField('ortho.look_feel_move', 'Inspection, palpation & range of motion', 'msk_exam', 'textarea', 14, {
      importance: 'optional',
      quickPresets: ['Look', 'Feel', 'Move', 'Deformity', 'Tenderness'],
    }),
    mkField('ortho.neurovascular_check', 'Distal neurovascular status (recorded by you)', 'msk_exam', 'textarea', 15, {
      importance: 'optional',
      quickPresets: ['Pulses', 'Cap refill', 'Sensation', 'Motor'],
      placeholder: 'Pulses, capillary refill, sensation, motor check if examined...',
    }),
    mkField('investigations.entries', 'Manual X-ray / lab text summary', 'investigations', 'investigations_list', 16),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 17, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

// ----------------------------------------------------------------------------
// 5. PSYCHIATRY (Sensitive & privacy-conscious; ZERO auto risk scores!)
// ----------------------------------------------------------------------------
export const PSYCHIATRY_MSE_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'psychiatry.mse_case',
  departmentSlug: 'psychiatry',
  departmentName: 'Psychiatry',
  slug: 'psychiatry-mse-case',
  name: 'Psychiatry & MSE Case',
  description: 'Privacy-conscious history and Mental State Examination template. Zero automated risk scoring or diagnoses.',
  caseType: 'long',
  extendedCaseType: 'long',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('presenting_concerns', 1, 'Presenting concerns', 'Concerns', 'Reported concerns and duration using de-identified notes.', 'history', { isSensitive: true }),
    mkSection('background_history', 2, 'Past, personal & social history (sensitive — optional)', 'Background', 'All sensitive fields are strictly optional. Enter only educational notes.', 'history', { isSensitive: true }),
    mkSection('mse', 3, 'Mental state examination (MSE)', 'MSE', 'Human-observed MSE findings only. Never auto-interpreted.', 'examination', { isSensitive: true }),
    mkSection('safety_summary', 4, 'Human-entered safety & summary notes', 'Your summary', 'Strictly user-written. Zero automatic risk scores, triage, or treatment plans.', 'summary', { isUserWrittenOnly: true, isSensitive: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting concerns & duration', 'presenting_concerns', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      sensitive: true,
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('psych.onset_pattern', 'Onset / course (optional)', 'presenting_concerns', 'select', 2, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'acute', label: 'Acute (<1 wk)' },
        { value: 'subacute', label: 'Subacute' },
        { value: 'gradual', label: 'Gradual' },
        { value: 'episodic', label: 'Episodic' },
        { value: 'chronic', label: 'Chronic' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('history.hpi_course', 'History of presenting concerns', 'presenting_concerns', 'textarea', 3, {
      sensitive: true,
      importance: 'recommended',
    }),
    mkField('psych.sleep_pattern', 'Sleep pattern (reported)', 'background_history', 'radio_inline', 4, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'unchanged', label: 'Unchanged' },
        { value: 'reduced', label: 'Reduced' },
        { value: 'increased', label: 'Increased' },
        { value: 'disturbed', label: 'Disturbed' },
        { value: 'not_asked', label: 'Not asked' },
      ],
    }),
    mkField('psych.appetite_pattern', 'Appetite pattern (reported)', 'background_history', 'radio_inline', 5, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'unchanged', label: 'Unchanged' },
        { value: 'reduced', label: 'Reduced' },
        { value: 'increased', label: 'Increased' },
        { value: 'not_asked', label: 'Not asked' },
      ],
    }),
    mkField('psych.past_history', 'Relevant past & medical history', 'background_history', 'textarea', 6, { sensitive: true }),
    mkField('psych.med_substance_hx', 'Medication & substance-use history (optional)', 'background_history', 'textarea', 7, { sensitive: true }),
    mkField('psych.family_social_hx', 'Family, developmental & social history (optional)', 'background_history', 'textarea', 8, { sensitive: true }),
    mkField('psych.mse_speech_rate', 'Speech rate (observed)', 'mse', 'segmented', 9, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'slow', label: 'Slow' },
        { value: 'regular', label: 'Regular' },
        { value: 'fast', label: 'Fast' },
        { value: 'not_observed', label: 'Not observed' },
      ],
    }),
    mkField('psych.mse_orientation', 'Orientation checked (observed)', 'mse', 'checkbox_group', 10, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'time', label: 'Time' },
        { value: 'place', label: 'Place' },
        { value: 'person', label: 'Person' },
        { value: 'not_assessed', label: 'Not assessed' },
      ],
    }),
    mkField('psych.mse_insight_level', 'Insight (observer-entered)', 'mse', 'select', 11, {
      sensitive: true,
      importance: 'optional',
      options: [
        { value: 'full', label: 'Full' },
        { value: 'partial', label: 'Partial' },
        { value: 'limited', label: 'Limited' },
        { value: 'absent', label: 'Absent' },
        { value: 'not_assessed', label: 'Not assessed' },
      ],
    }),
    mkField('psych.mse_appearance_speech', 'Appearance, behaviour & speech', 'mse', 'textarea', 12, {
      sensitive: true,
      importance: 'optional',
      quickPresets: ['Appearance', 'Behaviour', 'Speech rate', 'Speech tone'],
    }),
    mkField('psych.mse_mood_affect', 'Mood & affect (reported / observed)', 'mse', 'textarea', 13, {
      sensitive: true,
      importance: 'optional',
      quickPresets: ['Mood (reported)', 'Affect (observed)', 'Range', 'Congruence'],
    }),
    mkField('psych.mse_thought_perception', 'Thought & perception notes', 'mse', 'textarea', 14, {
      sensitive: true,
      quickPresets: ['Form', 'Content', 'Perceptual notes'],
    }),
    mkField('psych.mse_cognition_insight', 'Cognition & insight notes', 'mse', 'textarea', 15, {
      sensitive: true,
      quickPresets: ['Orientation', 'Attention', 'Memory', 'Insight'],
    }),
    mkField('psych.human_safety_notes', 'Human-entered safety / supervision note (optional)', 'safety_summary', 'textarea', 16, {
      sensitive: true,
      applicableFactStates: USER_ONLY_STATES,
      helpText: 'Documented solely by you. CaseQuill never computes psychiatric risk scores.',
    }),
    mkField('assessment.user_assessment', 'Your case summary (written by you)', 'safety_summary', 'textarea', 17, {
      sensitive: true,
      applicableFactStates: USER_ONLY_STATES,
    }),
  ],
});

// ----------------------------------------------------------------------------
// 6. ENT
// ----------------------------------------------------------------------------
export const ENT_SHORT_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'ent.short_case',
  departmentSlug: 'ent',
  departmentName: 'ENT (Otorhinolaryngology)',
  slug: 'ent-short-case',
  name: 'ENT Focused Case',
  description: 'Ear, nose, throat history, laterality, and focused examination template.',
  caseType: 'short',
  extendedCaseType: 'short',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('ent_history', 1, 'Ear, nose & throat history', 'ENT hx', 'Presenting complaints, region focus, and relevant history.', 'history'),
    mkSection('ent_exam', 2, 'Focused ENT examination', 'ENT exam', 'Findings actually examined by you.', 'examination'),
    mkSection('assessment_plan', 3, 'Your summary', 'Summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting complaints & duration', 'ent_history', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('ent.primary_area', 'Primary ENT area', 'ent_history', 'checkbox_group', 2, {
      importance: 'recommended',
      options: [
        { value: 'ear', label: 'Ear / Hearing' },
        { value: 'nose', label: 'Nose / Sinuses' },
        { value: 'throat', label: 'Throat / Neck' },
      ],
    }),
    mkField('ent.laterality', 'Side / laterality', 'ent_history', 'laterality', 3, { importance: 'recommended' }),
    mkField('ent.onset_pattern', 'Onset pattern', 'ent_history', 'radio_inline', 4, {
      importance: 'recommended',
      options: [
        { value: 'acute', label: 'Acute' },
        { value: 'subacute', label: 'Subacute' },
        { value: 'chronic', label: 'Chronic' },
        { value: 'recurrent', label: 'Recurrent' },
      ],
    }),
    mkField('ent.symptoms', 'Reported symptoms', 'ent_history', 'checkbox_group', 5, {
      importance: 'recommended',
      options: [
        { value: 'pain', label: 'Pain' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'hearing_change', label: 'Hearing change' },
        { value: 'blockage', label: 'Blockage' },
        { value: 'vertigo', label: 'Vertigo' },
        { value: 'hoarseness', label: 'Hoarseness' },
      ],
    }),
    mkField('ent.exam_method', 'Exam performed', 'ent_exam', 'checkbox_group', 6, {
      importance: 'recommended',
      options: [
        { value: 'otoscopy', label: 'Otoscopy' },
        { value: 'rhinoscopy', label: 'Anterior rhinoscopy' },
        { value: 'throat_insp', label: 'Throat inspection' },
        { value: 'neck_palp', label: 'Neck palpation' },
      ],
    }),
    mkField('ent.ear_notes', 'Ear examination notes', 'ent_exam', 'textarea', 7, {
      placeholder: 'Pinna, canal, tympanic membrane if examined...',
      quickPresets: ['Pinna', 'Canal', 'Tympanic membrane'],
    }),
    mkField('ent.nose_notes', 'Nose & sinus examination notes', 'ent_exam', 'textarea', 8, {
      quickPresets: ['Septum', 'Turbinates', 'Discharge'],
    }),
    mkField('ent.throat_notes', 'Oral cavity, throat & neck notes', 'ent_exam', 'textarea', 9, {
      quickPresets: ['Tonsils', 'Pharynx', 'Neck nodes'],
    }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 10, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

// ----------------------------------------------------------------------------
// 7. OPHTHALMOLOGY
// ----------------------------------------------------------------------------
export const OPHTHALMOLOGY_SHORT_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'ophthalmology.short_case',
  departmentSlug: 'ophthalmology',
  departmentName: 'Ophthalmology',
  slug: 'ophthalmology-short-case',
  name: 'Ophthalmology Focused Case',
  description: 'Presenting eye complaints, laterality, user-entered ocular measurements, and exam summary.',
  caseType: 'short',
  extendedCaseType: 'short',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('eye_history', 1, 'Ophthalmic history', 'Eye hx', 'Presenting eye complaints, laterality, and relevant history.', 'history'),
    mkSection('eye_exam', 2, 'Ocular measurements & examination', 'Eye exam', 'Record measurements only as actually measured by you.', 'examination'),
    mkSection('assessment_plan', 3, 'Your summary', 'Summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Presenting eye complaints & duration', 'eye_history', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('ophth.laterality', 'Eye affected (laterality)', 'eye_history', 'laterality', 2, { importance: 'recommended' }),
    mkField('ophth.symptoms', 'Reported eye symptoms', 'eye_history', 'checkbox_group', 3, {
      importance: 'recommended',
      options: [
        { value: 'blurred_vision', label: 'Blurred vision' },
        { value: 'redness', label: 'Redness' },
        { value: 'pain', label: 'Pain' },
        { value: 'watering', label: 'Watering' },
        { value: 'discharge', label: 'Discharge' },
        { value: 'photophobia', label: 'Photophobia' },
      ],
    }),
    mkField('ophth.va_right', 'Visual acuity — Right eye', 'eye_exam', 'select', 4, {
      importance: 'recommended',
      options: [
        { value: '6/6', label: '6/6' },
        { value: '6/9', label: '6/9' },
        { value: '6/12', label: '6/12' },
        { value: '6/18', label: '6/18' },
        { value: '6/24', label: '6/24' },
        { value: '6/36', label: '6/36' },
        { value: '6/60', label: '6/60' },
        { value: 'CF', label: 'Counting fingers (CF)' },
        { value: 'HM', label: 'Hand movements (HM)' },
        { value: 'PL+', label: 'Perception of light (PL+)' },
        { value: 'NPL', label: 'No PL (NPL)' },
      ],
    }),
    mkField('ophth.va_left', 'Visual acuity — Left eye', 'eye_exam', 'select', 5, {
      importance: 'recommended',
      options: [
        { value: '6/6', label: '6/6' },
        { value: '6/9', label: '6/9' },
        { value: '6/12', label: '6/12' },
        { value: '6/18', label: '6/18' },
        { value: '6/24', label: '6/24' },
        { value: '6/36', label: '6/36' },
        { value: '6/60', label: '6/60' },
        { value: 'CF', label: 'Counting fingers (CF)' },
        { value: 'HM', label: 'Hand movements (HM)' },
        { value: 'PL+', label: 'Perception of light (PL+)' },
        { value: 'NPL', label: 'No PL (NPL)' },
      ],
    }),
    mkField('ophth.pupil_reaction', 'Pupil reaction (if checked)', 'eye_exam', 'select', 6, {
      importance: 'recommended',
      options: [
        { value: 'equal_reactive', label: 'Equal & reactive' },
        { value: 'sluggish', label: 'Sluggish' },
        { value: 'asymmetric', label: 'Asymmetric' },
        { value: 'not_examined', label: 'Not examined' },
      ],
    }),
    mkField('ophth.iop_right', 'IOP — Right eye (optional)', 'eye_exam', 'range_slider', 7, {
      unit: 'mmHg',
      min: 5,
      max: 60,
      step: 1,
      milestones: [12, 16, 21, 30],
    }),
    mkField('ophth.iop_left', 'IOP — Left eye (optional)', 'eye_exam', 'range_slider', 8, {
      unit: 'mmHg',
      min: 5,
      max: 60,
      step: 1,
      milestones: [12, 16, 21, 30],
    }),
    mkField('ophth.anterior_segment', 'Anterior segment / external exam notes', 'eye_exam', 'textarea', 9, {
      quickPresets: ['Lids', 'Conjunctiva', 'Cornea', 'Anterior chamber', 'Lens'],
    }),
    mkField('ophth.posterior_segment', 'Fundus / posterior segment notes', 'eye_exam', 'textarea', 10, {
      quickPresets: ['Optic disc', 'Macula', 'Vessels', 'Not dilated'],
    }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 11, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

// ----------------------------------------------------------------------------
// 8. DERMATOLOGY
// ----------------------------------------------------------------------------
export const DERMATOLOGY_SHORT_CASE_V1: TemplateDefinition = buildTemplate({
  templateId: 'dermatology.short_case',
  departmentSlug: 'dermatology',
  departmentName: 'Dermatology',
  slug: 'dermatology-short-case',
  name: 'Dermatology Skin Case',
  description: 'Skin complaint history, distribution chips, exposure history, and text-only lesion description.',
  caseType: 'short',
  extendedCaseType: 'short',
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection('skin_history', 1, 'Skin history & exposure', 'Skin hx', 'Onset, progression, symptoms, and exposures reported.', 'history'),
    mkSection('skin_exam', 2, 'Distribution & examination findings', 'Skin exam', 'Text description only — never upload patient photographs.', 'examination'),
    mkSection('assessment_plan', 3, 'Your summary', 'Summary', 'Strictly user-written summary.', 'summary', { isUserWrittenOnly: true }),
  ],
  fields: [
    mkField('history.presenting_complaints', 'Skin presenting complaints & duration', 'skin_history', 'complaints_list', 1, {
      requirement: 'required',
      importance: 'essential',
      outputMappings: ['case_sheet', 'cue_complaints', 'presentation'],
    }),
    mkField('derm.course_pattern', 'Course pattern', 'skin_history', 'select', 2, {
      importance: 'recommended',
      options: [
        { value: 'acute', label: 'Acute' },
        { value: 'subacute', label: 'Subacute' },
        { value: 'chronic', label: 'Chronic' },
        { value: 'recurrent', label: 'Recurrent' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('derm.symptom_quality', 'Symptom quality', 'skin_history', 'radio_inline', 3, {
      importance: 'recommended',
      options: [
        { value: 'itchy', label: 'Itchy' },
        { value: 'painful', label: 'Painful' },
        { value: 'both', label: 'Both' },
        { value: 'asymptomatic', label: 'Asymptomatic' },
        { value: 'not_asked', label: 'Not asked' },
      ],
    }),
    mkField('derm.distribution', 'Distribution / body areas', 'skin_exam', 'checkbox_group', 4, {
      importance: 'recommended',
      options: [
        { value: 'face_scalp', label: 'Face / Scalp' },
        { value: 'trunk', label: 'Trunk' },
        { value: 'upper_limbs', label: 'Upper limbs' },
        { value: 'lower_limbs', label: 'Lower limbs' },
        { value: 'flexural', label: 'Flexural folds' },
        { value: 'extensor', label: 'Extensor surfaces' },
        { value: 'palms_soles', label: 'Palms / Soles' },
        { value: 'mucosal', label: 'Mucosal' },
      ],
    }),
    mkField('derm.morphology', 'Lesion morphology', 'skin_exam', 'checkbox_group', 5, {
      importance: 'recommended',
      options: [
        { value: 'macule', label: 'Macule' },
        { value: 'papule', label: 'Papule' },
        { value: 'plaque', label: 'Plaque' },
        { value: 'vesicle', label: 'Vesicle' },
        { value: 'pustule', label: 'Pustule' },
        { value: 'nodule', label: 'Nodule' },
        { value: 'scale', label: 'Scale' },
        { value: 'ulcer', label: 'Ulcer' },
        { value: 'crust', label: 'Crust' },
      ],
    }),
    mkField('derm.lesion_size_cm', 'Largest lesion size (optional)', 'skin_exam', 'number', 6, {
      unit: 'cm',
      min: 0,
      max: 50,
      step: 0.1,
    }),
    mkField('derm.exposure_hx', 'Exposure, drug & family skin history', 'skin_history', 'textarea', 7),
    mkField('derm.lesion_description', 'Morphology & exam description (text only)', 'skin_exam', 'textarea', 8, {
      importance: 'optional',
      quickPresets: ['Site', 'Size', 'Shape', 'Colour', 'Surface', 'Border'],
      helpText: 'Do not upload patient photographs. Describe findings in text only.',
    }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 9, { applicableFactStates: USER_ONLY_STATES }),
  ],
});

export const ADDITIONAL_DEPARTMENT_TEMPLATES: readonly TemplateDefinition[] = [
  SURGERY_LONG_CASE_V1,
  SURGERY_SHORT_CASE_V1,
  OBGYN_OBSTETRIC_CASE_V1,
  OBGYN_GYNAE_CASE_V1,
  PAEDIATRICS_LONG_CASE_V1,
  ORTHOPAEDICS_TRAUMA_CASE_V1,
  PSYCHIATRY_MSE_CASE_V1,
  ENT_SHORT_CASE_V1,
  OPHTHALMOLOGY_SHORT_CASE_V1,
  DERMATOLOGY_SHORT_CASE_V1,
];

export const DEPARTMENTS_CATALOGUE: readonly DepartmentCatalogueEntry[] = [
  {
    slug: 'general-medicine',
    name: 'General Medicine',
    shortLabel: 'Medicine',
    description: 'Long case, short case, and 90-second quick ward note.',
    iconKey: 'stethoscope',
    accentHex: '#0F6B66',
    status: 'available',
    templateIds: ['medicine.long_case', 'medicine.short_case', 'medicine.quick_note'],
  },
  {
    slug: 'general-surgery',
    name: 'General Surgery',
    shortLabel: 'Surgery',
    description: 'Surgical history, swelling/ulcer conditionals, and local exam.',
    iconKey: 'scissors',
    accentHex: '#1E5F74',
    status: 'available',
    templateIds: ['surgery.long_case', 'surgery.short_case'],
  },
  {
    slug: 'obstetrics-gynaecology',
    name: 'Obstetrics & Gynaecology',
    shortLabel: 'OBGYN',
    description: 'Obstetric and gynaecological templates with optional sensitive sections.',
    iconKey: 'heart-pulse',
    accentHex: '#8C3B5D',
    status: 'available',
    sensitivityNote: 'Sensitive menstrual and obstetric fields remain optional.',
    templateIds: ['obgyn.obstetric_case', 'obgyn.gynaecology_case'],
  },
  {
    slug: 'paediatrics',
    name: 'Paediatrics',
    shortLabel: 'Paediatrics',
    description: 'Birth, developmental, immunisation, nutrition, and growth measurements.',
    iconKey: 'baby',
    accentHex: '#2C6E91',
    status: 'available',
    templateIds: ['paediatrics.long_case'],
  },
  {
    slug: 'orthopaedics',
    name: 'Orthopaedics',
    shortLabel: 'Orthopaedics',
    description: 'Trauma mechanism, laterality, region selector, and neurovascular notes.',
    iconKey: 'bone',
    accentHex: '#4A5D6A',
    status: 'available',
    templateIds: ['orthopaedics.trauma_case'],
  },
  {
    slug: 'psychiatry',
    name: 'Psychiatry',
    shortLabel: 'Psychiatry',
    description: 'Privacy-conscious history and MSE with zero automated risk scoring.',
    iconKey: 'brain',
    accentHex: '#4D5A82',
    status: 'available',
    sensitivityNote: 'Sensitive workflow — no automated risk scores, triage, or diagnoses.',
    templateIds: ['psychiatry.mse_case'],
  },
  {
    slug: 'ent',
    name: 'ENT',
    shortLabel: 'ENT',
    description: 'Ear, nose, throat focused history and regional examination.',
    iconKey: 'ear',
    accentHex: '#2F6F6D',
    status: 'available',
    templateIds: ['ent.short_case'],
  },
  {
    slug: 'ophthalmology',
    name: 'Ophthalmology',
    shortLabel: 'Ophthalmology',
    description: 'Presenting eye complaints, laterality, and manual acuity notes.',
    iconKey: 'eye',
    accentHex: '#2A5C7C',
    status: 'available',
    templateIds: ['ophthalmology.short_case'],
  },
  {
    slug: 'dermatology',
    name: 'Dermatology',
    shortLabel: 'Dermatology',
    description: 'Text-only lesion descriptions, distribution chips, and exposure notes.',
    iconKey: 'scan',
    accentHex: '#7A5442',
    status: 'available',
    templateIds: ['dermatology.short_case'],
  },
  // Explicitly planned specialties (NOT published until templates & clinical review are complete)
  { slug: 'cardiology', name: 'Cardiology', shortLabel: 'Cardiology', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'heart-pulse', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'respiratory-medicine', name: 'Respiratory Medicine', shortLabel: 'Respiratory', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'wind', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'neurology', name: 'Neurology', shortLabel: 'Neurology', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'brain', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'emergency-medicine', name: 'Emergency Medicine', shortLabel: 'Emergency', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'activity', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'anaesthesiology', name: 'Anaesthesiology', shortLabel: 'Anaesthesia', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'activity', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'urology', name: 'Urology', shortLabel: 'Urology', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'oncology', name: 'Oncology', shortLabel: 'Oncology', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'nephrology', name: 'Nephrology', shortLabel: 'Nephrology', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'gastroenterology', name: 'Gastroenterology', shortLabel: 'GI', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'endocrinology', name: 'Endocrinology', shortLabel: 'Endocrine', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
  { slug: 'dentistry', name: 'Dentistry', shortLabel: 'Dentistry', description: 'Planned specialty template awaiting clinical authoring.', iconKey: 'clipboard', accentHex: '#64748B', status: 'planned', templateIds: [] },
].map((entry) => DepartmentCatalogueEntrySchema.parse(entry));
