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
      : inputType === 'number'
        ? VITAL_STATES
        : inputType === 'segmented' ||
            inputType === 'radio_cards' ||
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
    mkField('history.hpi_course', 'History of presenting illness (entered by you)', 'hpi', 'textarea', 2, {
      requirement: 'required',
      importance: 'essential',
      placeholder: 'Onset, site, progression, aggravating/relieving factors...',
      outputMappings: ['case_sheet', 'isbar_situation', 'presentation'],
    }),
    mkField('history.surgical_red_flag_type', 'Primary surgical presentation category', 'hpi', 'radio_cards', 3, {
      importance: 'recommended',
      options: [
        { value: 'swelling', label: 'Swelling / Lump', helpText: 'Unlocks swelling-specific history note' },
        { value: 'pain', label: 'Pain / Acute abdomen', helpText: 'Unlocks pain progression details' },
        { value: 'ulcer_wound', label: 'Ulcer / Wound / Sinus', helpText: 'Unlocks discharge & margin history' },
        { value: 'other', label: 'Other surgical concern' },
      ],
    }),
    mkField('history.swelling_details', 'Swelling progression details', 'hpi', 'textarea', 4, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Rate of growth, changes with posture/cough, pain history...',
      conditionalRule: { fieldId: 'history.surgical_red_flag_type', equals: 'swelling' },
    }),
    mkField('history.ulcer_details', 'Ulcer / wound discharge & duration details', 'hpi', 'textarea', 5, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Onset, discharge reported, trauma or pressure history...',
      conditionalRule: { fieldId: 'history.surgical_red_flag_type', equals: 'ulcer_wound' },
    }),
    mkField('history.past_history', 'Previous medical & surgical history', 'past_med_surg', 'textarea', 6, {
      requirement: 'required',
      importance: 'essential',
      placeholder: 'Previous surgeries, anaesthesia events if known, chronic illness...',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_med_surg', 'textarea', 7, {
      requirement: 'required',
      importance: 'essential',
      placeholder: 'Current medicines and reported drug allergies...',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('exam.vital_pulse', 'Pulse', 'general_exam', 'number', 8, { unit: '/min', importance: 'recommended', outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'] }),
    mkField('exam.vital_bp', 'Blood pressure (BP)', 'general_exam', 'text', 9, { unit: 'mmHg', importance: 'recommended', placeholder: 'e.g., 120/80', outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'] }),
    mkField('exam.sign_pallor', 'Pallor', 'general_exam', 'fact_sign', 10, { allowDetailNote: true, outputMappings: ['case_sheet', 'cue_positives', 'cue_negatives', 'presentation'] }),
    mkField('exam.local_laterality', 'Laterality / side', 'local_exam', 'laterality', 11, { importance: 'recommended' }),
    mkField('exam.local_region', 'Anatomical region', 'local_exam', 'region_select', 12, {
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
    mkField('exam.local_inspection', 'Local inspection findings', 'local_exam', 'textarea', 13, {
      placeholder: 'Size, shape, skin changes, scars, visible pulsations if examined...',
      importance: 'recommended',
    }),
    mkField('exam.local_palpation', 'Local palpation findings', 'local_exam', 'textarea', 14, {
      placeholder: 'Temperature, tenderness, consistency, margins, mobility if examined...',
      importance: 'recommended',
    }),
    mkField('exam.system_other', 'Relevant systemic examination', 'systemic_exam', 'textarea', 15, {
      placeholder: 'Abdomen / respiratory / CVS / lymph node findings as examined...',
    }),
    mkField('investigations.entries', 'Manual investigations & imaging summary', 'investigations', 'investigations_list', 16),
    mkField('assessment.user_assessment', 'Your clinical summary (written by you)', 'assessment_plan', 'textarea', 17, {
      applicableFactStates: USER_ONLY_STATES,
      helpText: 'CaseQuill never auto-generates surgical diagnoses or operative plans.',
      outputMappings: ['case_sheet', 'isbar_assessment', 'presentation'],
    }),
    mkField('assessment.user_request_plan', 'Your presentation / discussion points', 'assessment_plan', 'textarea', 18, {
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
    mkField('exam.local_inspection', 'Inspection findings', 'local_exam', 'textarea', 3, { importance: 'recommended' }),
    mkField('exam.local_palpation', 'Palpation & special test findings', 'local_exam', 'textarea', 4, { importance: 'recommended' }),
    mkField('assessment.user_assessment', 'Your impression / viva note (written by you)', 'assessment_plan', 'textarea', 5, {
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
    mkField('obgyn.parity_summary', 'Recorded obstetric index (e.g., G/P summary)', 'menstrual_obstetric', 'text', 2, {
      sensitive: true,
      importance: 'optional',
      placeholder: 'Enter only if recorded and appropriate (optional)',
    }),
    mkField('obgyn.lmp_date', 'Reported LMP date', 'menstrual_obstetric', 'date', 3, {
      sensitive: true,
      importance: 'optional',
      helpText: 'Optional; avoid pairing with identifying dates or names.',
    }),
    mkField('obgyn.menstrual_history', 'Menstrual history notes', 'menstrual_obstetric', 'textarea', 4, {
      sensitive: true,
      importance: 'optional',
      placeholder: 'Cycle regularity/duration as reported (optional)...',
    }),
    mkField('obgyn.previous_obstetric_hx', 'Previous obstetric history notes', 'menstrual_obstetric', 'textarea', 5, {
      sensitive: true,
      importance: 'optional',
    }),
    mkField('obgyn.antenatal_notes', 'Antenatal visits & reported pregnancy history', 'antenatal', 'textarea', 6, {
      sensitive: true,
      importance: 'optional',
    }),
    mkField('history.past_history', 'Relevant medical & surgical history', 'past_med_history', 'textarea', 7, {
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_med_history', 'textarea', 8, {
      importance: 'recommended',
      outputMappings: ['case_sheet', 'isbar_background', 'presentation'],
    }),
    mkField('exam.vital_bp', 'Blood pressure (BP)', 'obstetric_exam', 'text', 9, { unit: 'mmHg', importance: 'recommended', outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'] }),
    mkField('exam.vital_pulse', 'Pulse', 'obstetric_exam', 'number', 10, { unit: '/min', importance: 'recommended', outputMappings: ['case_sheet', 'isbar_situation', 'cue_vitals', 'presentation'] }),
    mkField('exam.sign_pallor', 'Pallor', 'obstetric_exam', 'fact_sign', 11, { allowDetailNote: true }),
    mkField('exam.sign_pedal_oedema', 'Pedal oedema', 'obstetric_exam', 'fact_sign', 12, { allowDetailNote: true }),
    mkField('obgyn.abdominal_exam', 'Obstetric / abdominal examination findings', 'obstetric_exam', 'textarea', 13, {
      placeholder: 'Record only measurements/findings you actually performed...',
    }),
    mkField('investigations.entries', 'Manual investigations summary', 'investigations', 'investigations_list', 14),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 15, {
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
    mkField('obgyn.menstrual_history', 'Menstrual history', 'menstrual_hx', 'textarea', 2, { sensitive: true }),
    mkField('obgyn.gynae_history', 'Associated gynaecological history', 'menstrual_hx', 'textarea', 3, { sensitive: true }),
    mkField('exam.general_findings', 'General examination findings', 'exam', 'textarea', 4),
    mkField('exam.abdominal_pelvic_notes', 'Abdominal / focused exam notes (optional)', 'exam', 'textarea', 5, { sensitive: true }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 6, { applicableFactStates: USER_ONLY_STATES }),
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
    mkField('paed.birth_perinatal', 'Birth & perinatal history', 'birth_dev', 'textarea', 5, {
      placeholder: 'Antenatal/birth/NICU history as reported...',
      importance: 'recommended',
    }),
    mkField('paed.developmental_hx', 'Developmental milestones (as reported)', 'birth_dev', 'textarea', 6),
    mkField('paed.immunisation_status', 'Immunisation status (as reported)', 'imm_nutrition', 'segmented', 7, {
      options: [
        { value: 'up_to_date_reported', label: 'Reported up to date' },
        { value: 'incomplete_reported', label: 'Reported incomplete' },
        { value: 'unknown', label: 'Unknown' },
      ],
    }),
    mkField('paed.nutrition_hx', 'Nutrition & feeding history', 'imm_nutrition', 'textarea', 8),
    mkField('paed.weight_kg', 'Weight entered by you', 'growth_exam', 'number', 9, { unit: 'kg', importance: 'recommended' }),
    mkField('paed.height_cm', 'Height / length entered by you', 'growth_exam', 'number', 10, { unit: 'cm' }),
    mkField('exam.vital_pulse', 'Heart rate / pulse', 'growth_exam', 'number', 11, { unit: '/min', outputMappings: ['case_sheet', 'cue_vitals', 'presentation'] }),
    mkField('exam.vital_temp', 'Temperature', 'growth_exam', 'number', 12, { unit: '°F', outputMappings: ['case_sheet', 'cue_vitals', 'presentation'] }),
    mkField('exam.systemic_findings', 'Systemic examination findings', 'systemic_exam', 'textarea', 13),
    mkField('investigations.entries', 'Manual investigations summary', 'investigations', 'investigations_list', 14),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 15, { applicableFactStates: USER_ONLY_STATES }),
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
    mkField('ortho.trauma_present', 'Injury / trauma involved?', 'injury_history', 'segmented', 4, {
      importance: 'recommended',
      options: [
        { value: 'yes', label: 'Yes — trauma/injury' },
        { value: 'no', label: 'No — non-traumatic' },
        { value: 'unknown', label: 'Not known' },
      ],
    }),
    mkField('ortho.injury_mechanism', 'Mechanism of injury', 'injury_history', 'textarea', 5, {
      requirement: 'conditional',
      importance: 'conditional',
      placeholder: 'Describe fall/impact/twisting mechanism as reported...',
      conditionalRule: { fieldId: 'ortho.trauma_present', equals: 'yes' },
    }),
    mkField('ortho.pain_function', 'Pain & functional limitation notes', 'injury_history', 'textarea', 6),
    mkField('history.past_history', 'Previous injuries, surgeries & medical history', 'past_history', 'textarea', 7, { importance: 'recommended' }),
    mkField('history.allergy_history', 'Medication & allergy history', 'past_history', 'textarea', 8, { importance: 'recommended' }),
    mkField('ortho.look_feel_move', 'Inspection, palpation & range of motion', 'msk_exam', 'textarea', 9, { importance: 'recommended' }),
    mkField('ortho.neurovascular_check', 'Distal neurovascular status (recorded by you)', 'msk_exam', 'textarea', 10, {
      importance: 'recommended',
      placeholder: 'Pulses, capillary refill, sensation, motor check if examined...',
    }),
    mkField('investigations.entries', 'Manual X-ray / lab text summary', 'investigations', 'investigations_list', 11),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 12, { applicableFactStates: USER_ONLY_STATES }),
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
    mkField('history.hpi_course', 'History of presenting concerns', 'presenting_concerns', 'textarea', 2, {
      sensitive: true,
      importance: 'recommended',
    }),
    mkField('psych.past_history', 'Relevant past & medical history', 'background_history', 'textarea', 3, { sensitive: true }),
    mkField('psych.med_substance_hx', 'Medication & substance-use history (optional)', 'background_history', 'textarea', 4, { sensitive: true }),
    mkField('psych.family_social_hx', 'Family, developmental & social history (optional)', 'background_history', 'textarea', 5, { sensitive: true }),
    mkField('psych.mse_appearance_speech', 'Appearance, behaviour & speech', 'mse', 'textarea', 6, { sensitive: true, importance: 'recommended' }),
    mkField('psych.mse_mood_affect', 'Mood & affect (reported / observed)', 'mse', 'textarea', 7, { sensitive: true, importance: 'recommended' }),
    mkField('psych.mse_thought_perception', 'Thought & perception notes', 'mse', 'textarea', 8, { sensitive: true }),
    mkField('psych.mse_cognition_insight', 'Cognition & insight notes', 'mse', 'textarea', 9, { sensitive: true }),
    mkField('psych.human_safety_notes', 'Human-entered safety / supervision note (optional)', 'safety_summary', 'textarea', 10, {
      sensitive: true,
      applicableFactStates: USER_ONLY_STATES,
      helpText: 'Documented solely by you. CaseQuill never computes psychiatric risk scores.',
    }),
    mkField('assessment.user_assessment', 'Your case summary (written by you)', 'safety_summary', 'textarea', 11, {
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
    mkField('ent.primary_area', 'Primary ENT area', 'ent_history', 'multi_chips', 2, {
      importance: 'recommended',
      options: [
        { value: 'ear', label: 'Ear / Hearing' },
        { value: 'nose', label: 'Nose / Sinuses' },
        { value: 'throat', label: 'Throat / Neck' },
      ],
    }),
    mkField('ent.laterality', 'Side / laterality', 'ent_history', 'laterality', 3),
    mkField('ent.ear_notes', 'Ear examination notes', 'ent_exam', 'textarea', 4, { placeholder: 'Pinna, canal, tympanic membrane if examined...' }),
    mkField('ent.nose_notes', 'Nose & sinus examination notes', 'ent_exam', 'textarea', 5),
    mkField('ent.throat_notes', 'Oral cavity, throat & neck notes', 'ent_exam', 'textarea', 6),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 7, { applicableFactStates: USER_ONLY_STATES }),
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
    mkField('ophth.va_right', 'Visual acuity — Right eye (entered by you)', 'eye_exam', 'text', 3, { placeholder: 'e.g., 6/6 or Not examined' }),
    mkField('ophth.va_left', 'Visual acuity — Left eye (entered by you)', 'eye_exam', 'text', 4, { placeholder: 'e.g., 6/6 or Not examined' }),
    mkField('ophth.anterior_segment', 'Anterior segment / external exam notes', 'eye_exam', 'textarea', 5),
    mkField('ophth.posterior_segment', 'Fundus / posterior segment notes', 'eye_exam', 'textarea', 6),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 7, { applicableFactStates: USER_ONLY_STATES }),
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
    mkField('derm.distribution', 'Distribution / body areas', 'skin_exam', 'multi_chips', 2, {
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
    mkField('derm.exposure_hx', 'Exposure, drug & family skin history', 'skin_history', 'textarea', 3),
    mkField('derm.lesion_description', 'Morphology & exam description (text only)', 'skin_exam', 'textarea', 4, {
      importance: 'recommended',
      helpText: 'Do not upload patient photographs. Describe findings in text only.',
    }),
    mkField('assessment.user_assessment', 'Your summary (written by you)', 'assessment_plan', 'textarea', 5, { applicableFactStates: USER_ONLY_STATES }),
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
