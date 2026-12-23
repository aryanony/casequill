/**
 * CaseQuill — 14 MBBS Clinical Posting Departments & Specialized Intake Field Schemas.
 *
 * Grounded in the NMC CBME India MBBS clinical rotation structure:
 *   • 7 Core Clinical Rotations: General Medicine, General Surgery, OBGYN, Paediatrics,
 *     Orthopaedics, ENT, Ophthalmology
 *   • 7 Specialty & Acute Care Postings: Dermatology (Skin & VD), Psychiatry,
 *     Respiratory Medicine (TB & Chest), Cardiology, Neurology, Urology,
 *     Emergency Medicine (Casualty)
 *
 * Every department exposes:
 *   • Authentic MBBS posting phase & realistic hospital ward/unit choices
 *   • 6–8 specialized history-only intake fields using varied tactile input types
 *   • Explicit 3-tier clinical importance marking:
 *       - 'required'    -> red asterisk (*) + rose badge (blocks start if blank)
 *       - 'recommended' -> amber badge ("Good to have" high-yield clue; non-blocking)
 *       - 'optional'    -> slate badge (helpful context; safely skippable)
 *
 * Zero vital-sign values (BP, PR, RR, SpO2, temp) or lab/imaging report values are requested.
 */

export type FieldImportance = 'required' | 'recommended' | 'optional';

export type IntakeFieldType =
  | 'radio'
  | 'multi_select'
  | 'range'
  | 'select'
  | 'number'
  | 'date'
  | 'toggle'
  | 'text'
  | 'textarea';

export interface IntakeFieldOption {
  value: string;
  label: string;
}

export interface FieldShowCondition {
  fieldKey: string;
  /** Visible when controlling field matches any value (exact string/boolean match). */
  equals?: Array<string | boolean>;
  /** Visible when controlling field is non-empty AND does NOT match any listed value. */
  notEquals?: Array<string | boolean>;
  /** Visible when controlling multi_select includes any of these values. */
  includesAny?: string[];
}

export interface DepartmentIntakeField {
  key: string;
  label: string;
  type: IntakeFieldType;
  importance: FieldImportance;
  hint?: string;
  placeholder?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  width?: 'half' | 'full';
  options?: IntakeFieldOption[];
  rangeLabels?: [string, string];
  /** Marks a confirm-first gatekeeper question that unlocks/hides follow-up fields. */
  isGateField?: boolean;
  /** Optional condition controlling whether this follow-up field is clinically relevant. */
  showWhen?: FieldShowCondition;
  /** Inline clinical guidance shown when a user selects a specific negative/ruling-out value. */
  negativeHints?: Record<string, string>;
}

export type PostingCategory = 'core' | 'specialty_acute';

export interface DepartmentPostingMeta {
  departmentId: string;
  postingCategory: PostingCategory;
  mbbsPhase: string;
  postingUnits: string[];
  defaultUnit: string;
  wardColorBg: string;
  wardColorText: string;
  wardColorBorder: string;
  fields: DepartmentIntakeField[];
}

export type SpecializedFieldValues = Record<string, string | string[] | number | boolean>;

export const FIELD_IMPORTANCE_META: Record<
  FieldImportance,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    inputAccentClass: string;
    description: string;
  }
> = {
  required: {
    label: 'Required',
    shortLabel: 'Required',
    badgeClass:
      'bg-[#FCEDEA] dark:bg-[#4A1C19]/80 text-[#9B2C2C] dark:text-[#FECACA] border-[#E5A39D] dark:border-[#9B2C2C]/60',
    inputAccentClass: 'border-[#DC8D86] dark:border-[#9B403A]',
    description: 'Must fill to start accurate department reasoning',
  },
  recommended: {
    label: 'Recommended · Good to have',
    shortLabel: 'Recommended',
    badgeClass:
      'bg-[#FEF3DC] dark:bg-[#3A2807]/80 text-[#8A4B08] dark:text-[#FDE68A] border-[#E6C07B] dark:border-[#B45309]/55',
    inputAccentClass: 'border-[#DFE7E7] dark:border-[#263B46]',
    description: 'High-yield clue that helps narrow differentials faster',
  },
  optional: {
    label: 'Optional',
    shortLabel: 'Optional',
    badgeClass:
      'bg-[#F1F5F6] dark:bg-[#13222A] text-[#526571] dark:text-[#A3B4BE] border-[#D4DFE2] dark:border-[#2B404C]',
    inputAccentClass: 'border-[#DFE7E7] dark:border-[#263B46]',
    description: 'Helpful extra context if already known',
  },
};

export const DEPARTMENT_POSTING_SCHEMAS: Record<string, DepartmentPostingMeta> = {
  general_medicine: {
    departmentId: 'general_medicine',
    postingCategory: 'core',
    mbbsPhase: 'Phase II–III & CRMI',
    postingUnits: [
      'Male Medical Ward',
      'Female Medical Ward',
      'Medicine OPD',
      'Medical ICU / HDU',
      'Fever / Infectious Clinic',
    ],
    defaultUnit: 'Medicine OPD',
    wardColorBg: '#E6F3F1',
    wardColorText: '#084E4A',
    wardColorBorder: '#8ED0C8',
    fields: [
      {
        key: 'onset_tempo',
        label: 'Symptom Onset & Course',
        type: 'select',
        importance: 'required',
        width: 'half',
        hint: 'Acute vs subacute vs chronic shapes primary syndrome',
        options: [
          { value: 'Sudden (minutes–hours)', label: 'Sudden (minutes–hours)' },
          { value: 'Acute (1–7 days)', label: 'Acute (1–7 days)' },
          { value: 'Subacute (1–4 weeks)', label: 'Subacute (1–4 weeks)' },
          { value: 'Chronic (>4 weeks)', label: 'Chronic (>4 weeks)' },
          { value: 'Recurrent / Episodic', label: 'Recurrent / Episodic' },
        ],
      },
      {
        key: 'primary_system',
        label: 'Suspected Organ System',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Unsure / Systemic', label: 'Unsure / Systemic' },
          { value: 'Renal / Urinary', label: 'Renal / Urinary' },
          { value: 'GI / Hepatobiliary', label: 'GI / Hepatobiliary' },
          { value: 'Infectious / Febrile', label: 'Infectious / Febrile' },
          { value: 'Rheumatology / Joint', label: 'Rheumatology / Joint' },
          { value: 'Endocrine / Metabolic', label: 'Endocrine / Metabolic' },
          { value: 'Haematology / Anaemia', label: 'Haematology / Anaemia' },
        ],
      },
      {
        key: 'symptom_severity',
        label: 'Overall Symptom Severity',
        type: 'range',
        importance: 'recommended',
        width: 'full',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (0)', 'Severe (10)'],
      },
      {
        key: 'constitutional_clues',
        label: 'Fever & Constitutional Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        hint: 'Subjective symptoms only — no thermometer value needed',
        options: [
          { value: 'Subjective fever', label: 'Subjective fever' },
          { value: 'Chills / Rigors', label: 'Chills / Rigors' },
          { value: 'Night sweats', label: 'Night sweats' },
          { value: 'Weight loss', label: 'Weight loss' },
          { value: 'Fatigue / Anorexia', label: 'Fatigue / Anorexia' },
          { value: 'Reduced urine output', label: 'Reduced urine output' },
        ],
      },
      {
        key: 'comorbidities',
        label: 'Predisposing Comorbidities',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Diabetes mellitus', label: 'Diabetes' },
          { value: 'Hypertension', label: 'Hypertension' },
          { value: 'CKD / Kidney stone', label: 'CKD / Stones' },
          { value: 'CLD / Liver disease', label: 'Liver disease' },
          { value: 'Steroids / Immunosuppression', label: 'Immunosuppression' },
          { value: 'Recurrent similar infection', label: 'Recurrent infection' },
          { value: 'None known', label: 'None known' },
        ],
      },
      {
        key: 'prior_episodes',
        label: 'Prior Similar Episodes?',
        type: 'radio',
        importance: 'optional',
        width: 'half',
        options: [
          { value: 'First episode', label: 'First time' },
          { value: 'Recurrent', label: 'Recurrent' },
          { value: 'Unsure', label: 'Unsure' },
        ],
      },
      {
        key: 'recent_drugs',
        label: 'Recent Antibiotics / Regular Drugs',
        type: 'text',
        importance: 'optional',
        width: 'half',
        placeholder: 'e.g. Metformin, oral antibiotic 2 days ago',
      },
    ],
  },

  general_surgery: {
    departmentId: 'general_surgery',
    postingCategory: 'core',
    mbbsPhase: 'Phase II–III & CRMI',
    postingUnits: [
      'Male Surgical Ward',
      'Female Surgical Ward',
      'Surgery OPD',
      'Acute Surgical / Casualty Bay',
      'Minor OT / Dressing Room',
    ],
    defaultUnit: 'Male Surgical Ward',
    wardColorBg: '#FCEEEB',
    wardColorText: '#8C261F',
    wardColorBorder: '#E5A8A2',
    fields: [
      {
        key: 'pain_present',
        label: 'Is Pain Present?',
        type: 'radio',
        importance: 'required',
        width: 'full',
        isGateField: true,
        hint: 'Confirm first — pain site, character & severity appear only if pain is present.',
        options: [
          { value: 'Yes — pain present', label: 'Yes (Pain present)' },
          { value: 'No — painless', label: 'No (Painless)' },
          { value: 'Not asked yet', label: 'Not asked yet' },
        ],
        negativeHints: {
          'No — painless':
            'Painless presentation confirmed — skip pain questions and check for painless swelling, hernia, ulcer, bleeding, or jaundice below.',
          'Not asked yet':
            'Pain status not yet confirmed — ask before filling pain site, character, or severity.',
        },
      },
      {
        key: 'pain_quadrant',
        label: 'Primary Pain Site',
        type: 'select',
        importance: 'required',
        width: 'half',
        showWhen: { fieldKey: 'pain_present', equals: ['Yes — pain present'] },
        options: [
          { value: 'Right Iliac Fossa (RIF)', label: 'Right Iliac Fossa (RIF)' },
          { value: 'Right Hypochondrium (RHC)', label: 'Right Hypochondrium (RHC)' },
          { value: 'Epigastric', label: 'Epigastric' },
          { value: 'Periumbilical / Central', label: 'Periumbilical / Central' },
          { value: 'Left Iliac Fossa (LIF)', label: 'Left Iliac Fossa (LIF)' },
          { value: 'Diffuse Abdomen', label: 'Diffuse Abdomen' },
          { value: 'Inguinal / Groin', label: 'Inguinal / Groin' },
          { value: 'Other surgical site', label: 'Other surgical site' },
        ],
      },
      {
        key: 'pain_character',
        label: 'Pain Character',
        type: 'radio',
        importance: 'required',
        width: 'half',
        showWhen: { fieldKey: 'pain_present', equals: ['Yes — pain present'] },
        options: [
          { value: 'Colicky (comes in waves)', label: 'Colicky' },
          { value: 'Constant aching', label: 'Constant' },
          { value: 'Sharp / worse on cough', label: 'Peritonitic' },
          { value: 'Burning / meal-related', label: 'Burning' },
        ],
      },
      {
        key: 'pain_severity',
        label: 'Pain Severity',
        type: 'range',
        importance: 'recommended',
        width: 'full',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['0 Mild', '10 Worst'],
        showWhen: { fieldKey: 'pain_present', equals: ['Yes — pain present'] },
      },
      {
        key: 'lump_or_ulcer_site',
        label: 'Painless Lump / Swelling / Ulcer Site',
        type: 'select',
        importance: 'recommended',
        width: 'full',
        showWhen: { fieldKey: 'pain_present', equals: ['No — painless'] },
        options: [
          { value: 'Inguinal / groin hernia swelling', label: 'Groin / hernia swelling' },
          { value: 'Neck / thyroid / parotid lump', label: 'Neck / thyroid / parotid' },
          { value: 'Breast lump / nipple change', label: 'Breast lump' },
          { value: 'Abdominal mass / distension', label: 'Abdominal mass' },
          { value: 'Limb / chronic ulcer / varicose vein', label: 'Ulcer / limb swelling' },
          { value: 'GI bleeding / painless jaundice', label: 'GI bleed / painless jaundice' },
        ],
      },
      {
        key: 'bowel_flatus',
        label: 'Bowel & Flatus Passage',
        type: 'radio',
        importance: 'required',
        width: 'full',
        hint: 'Essential to rule out acute intestinal obstruction',
        options: [
          { value: 'Passing both stool & flatus', label: 'Normal (stool + flatus)' },
          { value: 'No stool, passing flatus', label: 'No stool, flatus present' },
          { value: 'Complete obstipation (neither)', label: 'No stool & no flatus' },
          { value: 'Loose stools / mucus / blood', label: 'Loose / bloody stools' },
        ],
        negativeHints: {
          'Passing both stool & flatus':
            'Normal bowel & flatus passage confirmed — complete obstruction less likely.',
        },
      },
      {
        key: 'vomiting_present',
        label: 'Vomiting Present?',
        type: 'radio',
        importance: 'recommended',
        width: 'half',
        isGateField: true,
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No vomiting', label: 'No' },
          { value: 'Not asked', label: 'Not asked' },
        ],
      },
      {
        key: 'vomiting_type',
        label: 'Vomiting Character',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        showWhen: { fieldKey: 'vomiting_present', equals: ['Yes'] },
        options: [
          { value: 'Non-bilious / food contents', label: 'Non-bilious / food' },
          { value: 'Bilious (greenish/yellow)', label: 'Bilious (greenish)' },
          { value: 'Faeculent / foul-smelling', label: 'Faeculent' },
          { value: 'Blood / coffee-ground', label: 'Blood / coffee-ground' },
        ],
      },
      {
        key: 'previous_surgery',
        label: 'Prior Abdominal / Pelvic Surgery (Adhesion Risk)',
        type: 'toggle',
        importance: 'recommended',
        width: 'half',
      },
      {
        key: 'surgical_red_flags',
        label: 'Surgical Warning Signs',
        type: 'multi_select',
        importance: 'optional',
        width: 'full',
        options: [
          { value: 'Abdominal distension', label: 'Distension' },
          { value: 'Non-reducible painful lump', label: 'Irreducible lump' },
          { value: 'GI bleeding / melaena', label: 'Melaena / bleeding' },
          { value: 'Unexplained weight loss', label: 'Weight loss' },
          { value: 'Recent trauma / fall', label: 'Trauma' },
        ],
      },
    ],
  },

  obgyn: {
    departmentId: 'obgyn',
    postingCategory: 'core',
    mbbsPhase: 'Phase II–III & CRMI',
    postingUnits: [
      'Gynaecology OPD',
      'Antenatal Clinic (ANC)',
      'Gynae Ward',
      'Antenatal / Postnatal Ward',
      'Labour Room / Emergency OBGYN',
    ],
    defaultUnit: 'Gynaecology OPD',
    wardColorBg: '#F9EAF2',
    wardColorText: '#7D2853',
    wardColorBorder: '#DFA6C3',
    fields: [
      {
        key: 'pregnancy_possibility',
        label: 'Pregnancy Possibility / Missed Period',
        type: 'radio',
        importance: 'required',
        width: 'full',
        hint: 'Always screen reproductive-age patients to exclude ectopic/pregnancy bleed',
        options: [
          { value: 'Confirmed pregnant', label: 'Pregnant' },
          { value: 'Missed period / possible', label: 'Possible / Missed period' },
          { value: 'Unlikely / negative history', label: 'Unlikely' },
          { value: 'Postmenopausal / N/A', label: 'Postmenopausal / N/A' },
        ],
      },
      {
        key: 'lmp_date',
        label: 'Last Menstrual Period (LMP)',
        type: 'date',
        importance: 'recommended',
        width: 'half',
        showWhen: { fieldKey: 'pregnancy_possibility', notEquals: ['Postmenopausal / N/A'] },
      },
      {
        key: 'obstetric_formula',
        label: 'Obstetric Score (G / P / L / A)',
        type: 'text',
        importance: 'recommended',
        width: 'half',
        placeholder: 'e.g. G2P1L1A0 or Nulligravida',
      },
      {
        key: 'bleeding_pattern',
        label: 'Menstrual / Bleeding Pattern',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Regular normal cycles', label: 'Regular normal' },
          { value: 'Heavy menstrual bleeding', label: 'Heavy (with/without clots)' },
          { value: 'Irregular / acyclic bleeding', label: 'Irregular / acyclic' },
          { value: 'Intermenstrual / postcoital', label: 'Intermenstrual / postcoital' },
          { value: 'Amenorrhoea', label: 'Amenorrhoea' },
          { value: 'Postmenopausal bleeding', label: 'Postmenopausal bleeding' },
        ],
        negativeHints: {
          'Amenorrhoea':
            'No current bleeding — pad soaking count hidden automatically.',
          'Regular normal cycles':
            'Normal cycles confirmed — pad soaking count hidden automatically.',
        },
      },
      {
        key: 'pads_per_day',
        label: 'Pad Soaking Intensity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 1,
        max: 12,
        step: 1,
        unit: ' pads/d',
        rangeLabels: ['1 light', '12+ heavy'],
        showWhen: {
          fieldKey: 'bleeding_pattern',
          equals: [
            'Heavy menstrual bleeding',
            'Irregular / acyclic bleeding',
            'Intermenstrual / postcoital',
            'Postmenopausal bleeding',
          ],
        },
      },
      {
        key: 'obgyn_warnings',
        label: 'Associated Gynae / Obstetric Warning Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Passing blood clots', label: 'Passing clots' },
          { value: 'Dizziness / fatigue', label: 'Dizziness / fatigue' },
          { value: 'Unilateral pelvic pain', label: 'Unilateral pelvic pain' },
          { value: 'Shoulder tip pain', label: 'Shoulder tip pain' },
          { value: 'Foul discharge / fever', label: 'Foul discharge / fever' },
          { value: 'Reduced foetal movements', label: 'Reduced foetal movement' },
        ],
      },
      {
        key: 'contraception',
        label: 'Contraception / Hormonal History',
        type: 'select',
        importance: 'optional',
        width: 'full',
        options: [
          { value: 'None', label: 'None' },
          { value: 'Oral contraceptives / hormonal', label: 'OCPs / Hormonal' },
          { value: 'IUCD / Copper-T', label: 'IUCD' },
          { value: 'Barrier method', label: 'Barrier' },
          { value: 'Prior tubal ligation', label: 'Tubal ligation' },
          { value: 'Not applicable', label: 'Not applicable' },
        ],
      },
    ],
  },

  paediatrics: {
    departmentId: 'paediatrics',
    postingCategory: 'core',
    mbbsPhase: 'Phase II–III & CRMI',
    postingUnits: [
      'Paediatric OPD',
      'Paediatric Ward',
      'NICU / SNCU',
      'Paediatric Emergency / PICU',
      'Immunisation / Well-Baby Clinic',
    ],
    defaultUnit: 'Paediatric OPD',
    wardColorBg: '#EBF3FE',
    wardColorText: '#1D4ED8',
    wardColorBorder: '#A3C4FA',
    fields: [
      {
        key: 'child_age_months',
        label: 'Child Age',
        type: 'number',
        importance: 'required',
        width: 'half',
        min: 0,
        max: 216,
        unit: 'months',
        placeholder: 'e.g. 24 (2 years)',
      },
      {
        key: 'informant',
        label: 'History Informant',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Mother (reliable)', label: 'Mother' },
          { value: 'Father', label: 'Father' },
          { value: 'Grandparent / Guardian', label: 'Grandparent / Guardian' },
          { value: 'Older child + parent', label: 'Child + parent' },
        ],
      },
      {
        key: 'feeding_status',
        label: 'Feeding / Oral Intake',
        type: 'radio',
        importance: 'required',
        width: 'full',
        hint: 'Core IMNCI screening clue in every child',
        options: [
          { value: 'Feeding normally', label: 'Feeding well' },
          { value: 'Reduced appetite / taking less', label: 'Reduced intake' },
          { value: 'Unable to drink / vomiting all', label: 'Cannot feed / vomiting all' },
        ],
      },
      {
        key: 'urine_output',
        label: 'Wet Diapers / Urine Output',
        type: 'radio',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Normal', label: 'Normal' },
          { value: 'Decreased', label: 'Decreased' },
          { value: 'No wet diapers (>6–8 hrs)', label: 'Absent (>6–8 hrs)' },
        ],
      },
      {
        key: 'immunisation',
        label: 'Immunisation Status',
        type: 'radio',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Up to date for age', label: 'Complete' },
          { value: 'Partial / delayed', label: 'Partial' },
          { value: 'Unimmunised / unknown', label: 'Unimmunised / Unknown' },
        ],
      },
      {
        key: 'birth_perinatal',
        label: 'Birth & Perinatal Risk History',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Term uneventful birth', label: 'Term uneventful' },
          { value: 'Prematurity / LBW', label: 'Premature / LBW' },
          { value: 'NICU stay / birth asphyxia', label: 'NICU / Asphyxia' },
          { value: 'Delayed milestones', label: 'Delayed milestones' },
          { value: 'Sick / TB household contact', label: 'TB / sick contact' },
        ],
      },
      {
        key: 'paed_danger_signs',
        label: 'IMNCI Danger Signs',
        type: 'multi_select',
        importance: 'optional',
        width: 'full',
        options: [
          { value: 'Lethargy / inconsolable cry', label: 'Lethargy / floppy' },
          { value: 'Convulsions / fits', label: 'Convulsions' },
          { value: 'Fast / laboured breathing', label: 'Laboured breathing' },
          { value: 'Stridor / bluish lips', label: 'Stridor / cyanosis' },
          { value: 'Non-blanching petechial rash', label: 'Petechial rash' },
        ],
      },
    ],
  },

  orthopaedics: {
    departmentId: 'orthopaedics',
    postingCategory: 'core',
    mbbsPhase: 'Phase III & CRMI',
    postingUnits: [
      'Orthopaedics OPD',
      'Ortho Inpatient Ward',
      'Plaster / Cast Room',
      'Trauma / Fracture Bay',
      'Spine / Joint Clinic',
    ],
    defaultUnit: 'Orthopaedics OPD',
    wardColorBg: '#FDF3E5',
    wardColorText: '#8A4406',
    wardColorBorder: '#E5C08D',
    fields: [
      {
        key: 'trauma_history',
        label: 'Trauma / Injury Preceded Onset?',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Yes — Fall / RTA / Twist', label: 'Traumatic' },
          { value: 'No — Spontaneous / gradual', label: 'Non-traumatic' },
        ],
      },
      {
        key: 'pain_pattern',
        label: 'Pain Pattern (Mechanical vs Inflammatory)',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Worse with activity (mechanical)', label: 'Mechanical' },
          { value: 'Worse at rest / morning (inflammatory)', label: 'Inflammatory' },
          { value: 'Constant / night bony pain', label: 'Night / constant' },
        ],
      },
      {
        key: 'affected_site',
        label: 'Primary Joint / Bone Region',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Small joints (hands/wrists)', label: 'Hands / Wrists' },
          { value: 'Knee', label: 'Knee' },
          { value: 'Hip / Groin', label: 'Hip / Groin' },
          { value: 'Shoulder / Upper limb', label: 'Shoulder / Arm' },
          { value: 'Ankle / Foot', label: 'Ankle / Foot' },
          { value: 'Cervical / Lumbar Spine', label: 'Spine / Back' },
          { value: 'Multiple symmetric joints', label: 'Polyarticular' },
        ],
      },
      {
        key: 'weight_bearing',
        label: 'Weight-Bearing / Function',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Full normal movement', label: 'Normal' },
          { value: 'Limping / painful use', label: 'Limping / Painful' },
          { value: 'Unable to bear weight / move', label: 'Unable to bear weight' },
          { value: 'Locking / giving way', label: 'Locking / Instability' },
        ],
      },
      {
        key: 'morning_stiffness_min',
        label: 'Early Morning Stiffness Duration',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 180,
        step: 15,
        unit: ' min',
        rangeLabels: ['None (0)', '180+ min'],
        showWhen: {
          fieldKey: 'pain_pattern',
          equals: ['Worse at rest / morning (inflammatory)', 'Constant / night bony pain'],
        },
      },
      {
        key: 'pain_severity',
        label: 'Pain Severity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['0', '10 Worst'],
      },
      {
        key: 'neurovascular_spine',
        label: 'Neurovascular & Spine Red Flags',
        type: 'multi_select',
        importance: 'optional',
        width: 'full',
        options: [
          { value: 'Visible deformity / swelling', label: 'Deformity / swelling' },
          { value: 'Open wound over fracture', label: 'Open wound' },
          { value: 'Distal numbness / tingling', label: 'Numbness / tingling' },
          { value: 'Saddle numbness / incontinence', label: 'Cauda equina clue' },
          { value: 'Fever / hot red joint', label: 'Hot feverish joint' },
        ],
      },
    ],
  },

  ent: {
    departmentId: 'ent',
    postingCategory: 'core',
    mbbsPhase: 'Phase III Part 1',
    postingUnits: [
      'ENT OPD',
      'ENT Ward',
      'Audiometry / Speech Room',
      'Endoscopy / Procedure Room',
      'ENT Emergency',
    ],
    defaultUnit: 'ENT OPD',
    wardColorBg: '#E6F4FD',
    wardColorText: '#0369A1',
    wardColorBorder: '#98CEF2',
    fields: [
      {
        key: 'ent_subdomain',
        label: 'ENT Anatomical Sub-Domain',
        type: 'radio',
        importance: 'required',
        width: 'full',
        options: [
          { value: 'Ear (Otology)', label: 'Ear' },
          { value: 'Nose / Sinuses (Rhinology)', label: 'Nose / Sinus' },
          { value: 'Throat / Voice (Laryngology)', label: 'Throat / Voice' },
          { value: 'Neck Swelling', label: 'Neck Mass' },
        ],
      },
      {
        key: 'laterality',
        label: 'Side / Laterality',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Right', label: 'Right' },
          { value: 'Left', label: 'Left' },
          { value: 'Bilateral', label: 'Bilateral' },
          { value: 'Midline', label: 'Midline' },
        ],
      },
      {
        key: 'discharge_type',
        label: 'Discharge / Bleeding Quality',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        showWhen: { fieldKey: 'ent_subdomain', notEquals: ['Neck Swelling'] },
        options: [
          { value: 'None', label: 'No discharge' },
          { value: 'Clear / watery', label: 'Clear / watery' },
          { value: 'Mucoid / profuse', label: 'Mucoid / profuse' },
          { value: 'Purulent / yellow-green', label: 'Purulent' },
          { value: 'Scanty foul-smelling', label: 'Scanty foul-smelling' },
          { value: 'Blood-stained / epistaxis', label: 'Blood-stained' },
        ],
      },
      {
        key: 'uri_preceded',
        label: 'Preceded by Cold / Upper Respiratory Infection',
        type: 'toggle',
        importance: 'recommended',
        width: 'half',
        showWhen: { fieldKey: 'ent_subdomain', notEquals: ['Neck Swelling'] },
      },
      {
        key: 'function_impact',
        label: 'Hearing / Voice / Swallow Impact',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (0)', 'Marked (10)'],
      },
      {
        key: 'ent_neuro_vestibular',
        label: 'Vestibular, Cranial Nerve & Complication Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Tinnitus / ringing', label: 'Tinnitus' },
          { value: 'Spinning vertigo', label: 'Vertigo' },
          { value: 'Facial weakness / asymmetry', label: 'Facial weakness' },
          { value: 'Swelling behind ear', label: 'Post-auricular swelling' },
          { value: 'Voice hoarseness >3 wks', label: 'Hoarseness >3 wks' },
          { value: 'Difficulty swallowing / stridor', label: 'Dysphagia / stridor' },
        ],
      },
      {
        key: 'ent_risks',
        label: 'Exposures & Risk Factors',
        type: 'multi_select',
        importance: 'optional',
        width: 'full',
        options: [
          { value: 'Swimming / water entry', label: 'Swimming' },
          { value: 'Cotton-bud / ear trauma', label: 'Earbud trauma' },
          { value: 'Tobacco / betel / alcohol', label: 'Tobacco / alcohol' },
          { value: 'Diabetes', label: 'Diabetes' },
          { value: 'Prior ear perforation', label: 'Prior perforation' },
        ],
      },
    ],
  },

  ophthalmology: {
    departmentId: 'ophthalmology',
    postingCategory: 'core',
    mbbsPhase: 'Phase III Part 1',
    postingUnits: [
      'Eye OPD',
      'Ophthalmology Ward',
      'Slit-Lamp / Dark Room',
      'Glaucoma / Retina Clinic',
      'Eye Casualty',
    ],
    defaultUnit: 'Eye OPD',
    wardColorBg: '#EEEEFD',
    wardColorText: '#3730A3',
    wardColorBorder: '#B1B0F3',
    fields: [
      {
        key: 'eye_affected',
        label: 'Eye Affected',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Right (OD)', label: 'Right (OD)' },
          { value: 'Left (OS)', label: 'Left (OS)' },
          { value: 'Both (OU)', label: 'Both (OU)' },
        ],
      },
      {
        key: 'pain_classification',
        label: 'Painful vs Painless',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Painful', label: 'Painful' },
          { value: 'Gritty / foreign-body feel', label: 'Gritty' },
          { value: 'Painless', label: 'Painless' },
        ],
      },
      {
        key: 'vision_change',
        label: 'Vision Change Pattern',
        type: 'select',
        importance: 'required',
        width: 'full',
        options: [
          { value: 'Normal / unchanged vision', label: 'Normal / unchanged' },
          { value: 'Mild blurring / glare', label: 'Mild blurring / glare' },
          { value: 'Sudden painless vision drop', label: 'Sudden painless loss' },
          { value: 'Gradual progressive loss', label: 'Gradual loss' },
          { value: 'Curtain / shadow / flashes', label: 'Curtain / flashes' },
          { value: 'Coloured haloes around lights', label: 'Coloured haloes' },
          { value: 'Double vision (diplopia)', label: 'Diplopia' },
        ],
      },
      {
        key: 'ocular_symptoms',
        label: 'Redness, Photophobia & Discharge',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Redness', label: 'Redness' },
          { value: 'Photophobia (light sensitivity)', label: 'Photophobia' },
          { value: 'Watering / tearing', label: 'Watering' },
          { value: 'Thick sticky / purulent pus', label: 'Sticky pus' },
          { value: 'Headache + nausea/vomiting', label: 'Headache + nausea' },
        ],
      },
      {
        key: 'ocular_risks',
        label: 'Contact Lens / Drops / Trauma Risks',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Contact lens wear', label: 'Contact lens' },
          { value: 'Steroid eye drops use', label: 'Steroid drops' },
          { value: 'Vegetative / metallic injury', label: 'Foreign body / injury' },
          { value: 'Chemical splash', label: 'Chemical splash' },
          { value: 'Joint / back pain (uveitis link)', label: 'Joint / back pain' },
        ],
      },
      {
        key: 'eye_pain_severity',
        label: 'Eye Pain Severity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 1,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (1)', 'Deep severe (10)'],
        showWhen: { fieldKey: 'pain_classification', equals: ['Painful', 'Gritty / foreign-body feel'] },
      },
      {
        key: 'systemic_eye_history',
        label: 'Systemic / Previous Eye History',
        type: 'text',
        importance: 'optional',
        width: 'half',
        placeholder: 'e.g. Diabetes, prior cataract, glaucoma family hx',
      },
    ],
  },

  dermatology: {
    departmentId: 'dermatology',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Phase III Part 1',
    postingUnits: [
      'Skin & VD OPD',
      'Dermatology Ward',
      'Leprosy / STI Clinic',
      'Dermatosurgery / Procedure Room',
    ],
    defaultUnit: 'Skin & VD OPD',
    wardColorBg: '#E6F7F5',
    wardColorText: '#0F6B63',
    wardColorBorder: '#8FD6CE',
    fields: [
      {
        key: 'lesion_morphology',
        label: 'Primary Lesion Appearance',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Flat red spots (macules/erythema)', label: 'Flat red spots (macules)' },
          { value: 'Raised bumps / plaques (papules)', label: 'Raised bumps / plaques' },
          { value: 'Fluid-filled blisters (vesicles/bullae)', label: 'Blisters / bullae' },
          { value: 'Pus-filled spots (pustules)', label: 'Pustules' },
          { value: 'Wheals / hives (transient)', label: 'Wheals / hives' },
          { value: 'Scaly / crusted patches', label: 'Scaly / crusted' },
          { value: 'Bruise-like non-blanching spots', label: 'Petechiae / purpura' },
        ],
      },
      {
        key: 'first_site',
        label: 'First Site & Distribution',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Face / scalp', label: 'Face / scalp' },
          { value: 'Trunk / chest / back', label: 'Trunk' },
          { value: 'Extremities (arms/legs)', label: 'Limbs' },
          { value: 'Flexures / skin folds', label: 'Flexures / groin' },
          { value: 'Palms / soles', label: 'Palms / soles' },
          { value: 'Widespread / generalised', label: 'Generalised' },
        ],
      },
      {
        key: 'new_drug_exposure',
        label: 'New Medication in Past 1–8 Weeks? (SCAR Screen)',
        type: 'toggle',
        importance: 'required',
        width: 'full',
        hint: 'Critical to identify SJS/TEN, DRESS, and drug eruptions early',
      },
      {
        key: 'spread_tempo',
        label: 'Evolution / Spread Speed',
        type: 'radio',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Hours–days (rapid)', label: 'Rapid' },
          { value: 'Days–weeks (subacute)', label: 'Subacute' },
          { value: 'Months (chronic)', label: 'Chronic' },
        ],
      },
      {
        key: 'itch_pain_score',
        label: 'Itching / Burning Intensity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['None (0)', 'Intense (10)'],
      },
      {
        key: 'mucosal_involvement',
        label: 'Mucosal & Systemic Warning Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Oral / mouth ulcers', label: 'Mouth ulcers' },
          { value: 'Eye redness / erosions', label: 'Eye involvement' },
          { value: 'Genital lesions / erosions', label: 'Genital lesions' },
          { value: 'Skin peeling / painful tenderness', label: 'Skin tenderness / peeling' },
          { value: 'Facial swelling + fever', label: 'Facial swelling + fever' },
          { value: 'None of the above', label: 'No mucosal signs' },
        ],
      },
      {
        key: 'derm_exposure_notes',
        label: 'Drug Names, Contacts, Cosmetics or Atopy',
        type: 'text',
        importance: 'optional',
        width: 'full',
        placeholder: 'e.g. Started sulfonamide 10 days ago, asthma/eczema history',
      },
    ],
  },

  psychiatry: {
    departmentId: 'psychiatry',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Phase III Part 1',
    postingUnits: [
      'Psychiatry OPD',
      'Psychiatry Inpatient Ward',
      'De-addiction Clinic',
      'Consultation-Liaison (Ward)',
    ],
    defaultUnit: 'Psychiatry OPD',
    wardColorBg: '#F3EEFD',
    wardColorText: '#5B21B6',
    wardColorBorder: '#C6B0F4',
    fields: [
      {
        key: 'informant_collateral',
        label: 'History Informant / Collateral',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Patient self', label: 'Patient' },
          { value: 'Family / friend collateral', label: 'Family' },
          { value: 'Both patient & family', label: 'Both' },
        ],
      },
      {
        key: 'psych_duration',
        label: 'Duration of Change',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Hours–days (acute/delirium?)', label: 'Hours–days' },
          { value: '1–2 weeks', label: '1–2 weeks' },
          { value: '2–8 weeks', label: '2–8 weeks' },
          { value: '2–6 months', label: '2–6 months' },
          { value: '>6 months (chronic)', label: '>6 months' },
        ],
      },
      {
        key: 'safety_screen',
        label: 'Safety / Self-Harm Screening',
        type: 'radio',
        importance: 'required',
        width: 'full',
        hint: 'Empathetic, non-judgmental check — never computes an automated score',
        options: [
          { value: 'No self-harm thoughts reported', label: 'None reported' },
          { value: 'Passive death wishes', label: 'Passive thoughts' },
          { value: 'Active self-harm thoughts / intent', label: 'Active risk (urgent!)' },
          { value: 'Not yet asked / unsure', label: 'Not yet asked' },
        ],
      },
      {
        key: 'biological_symptoms',
        label: 'Biological Symptoms (Sleep, Appetite, Energy)',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Insomnia / early awakening', label: 'Poor sleep' },
          { value: 'Decreased need for sleep (mania?)', label: 'Reduced sleep need' },
          { value: 'Appetite / weight loss', label: 'Poor appetite' },
          { value: 'Severe fatigue / slowed down', label: 'Low energy' },
          { value: 'Poor concentration / memory', label: 'Poor focus' },
        ],
      },
      {
        key: 'psych_phenomena',
        label: 'Mood, Anxiety & Perceptual Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Persistent low mood / anhedonia', label: 'Low mood / loss of interest' },
          { value: 'Past elevated mood / racing thoughts', label: 'Past high mood' },
          { value: 'Panic / excessive worry', label: 'Anxiety / panic' },
          { value: 'Unusual beliefs / suspiciousness', label: 'Delusional beliefs' },
          { value: 'Hearing voices / hallucinations', label: 'Hallucinations' },
        ],
      },
      {
        key: 'functional_impact',
        label: 'Daily Functioning Impairment',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (0)', 'Unable to function (10)'],
      },
      {
        key: 'substance_triggers',
        label: 'Substance Use / Stressors / Medical Mimics',
        type: 'text',
        importance: 'optional',
        width: 'half',
        placeholder: 'e.g. Exam stress, alcohol, thyroid, steroids',
      },
    ],
  },

  respiratory_medicine: {
    departmentId: 'respiratory_medicine',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Phase III Part 1',
    postingUnits: [
      'Pulmonology / Chest OPD',
      'TB & Chest Ward',
      'DOTS / NTEP Clinic',
      'Respiratory ICU / Sleep Lab',
    ],
    defaultUnit: 'Pulmonology / Chest OPD',
    wardColorBg: '#E6F5F8',
    wardColorText: '#0E5A6F',
    wardColorBorder: '#8ED0DF',
    fields: [
      {
        key: 'cough_character',
        label: 'Cough Character',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Dry / non-productive', label: 'Dry' },
          { value: 'Productive (sputum)', label: 'Productive' },
          { value: 'No cough', label: 'No cough' },
        ],
      },
      {
        key: 'mmrc_grade',
        label: 'Dyspnoea mMRC Grade',
        type: 'range',
        importance: 'required',
        width: 'half',
        min: 0,
        max: 4,
        step: 1,
        unit: ' mMRC',
        rangeLabels: ['Strenuous (0)', 'At rest (4)'],
      },
      {
        key: 'sputum_type',
        label: 'Sputum / Haemoptysis',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        showWhen: { fieldKey: 'cough_character', equals: ['Productive (sputum)'] },
        options: [
          { value: 'Clear / mucoid', label: 'Clear / mucoid' },
          { value: 'Yellow / green purulent', label: 'Purulent (yellow/green)' },
          { value: 'Rusty / blood-streaked', label: 'Blood-streaked / rusty' },
          { value: 'Frank haemoptysis', label: 'Frank haemoptysis' },
          { value: 'Foul-smelling copious', label: 'Foul-smelling' },
        ],
      },
      {
        key: 'pack_years',
        label: 'Smoking History (Pack-Years)',
        type: 'number',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 150,
        unit: 'pk-yrs',
        placeholder: '0 if non-smoker',
      },
      {
        key: 'tb_constitutional',
        label: 'TB & Constitutional Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Evening rise of fever', label: 'Evening rise fever' },
          { value: 'Night sweats', label: 'Night sweats' },
          { value: 'Unexplained weight loss', label: 'Weight loss' },
          { value: 'Known TB contact / prior ATT', label: 'TB contact / prior ATT' },
          { value: 'Shaking chills / rigors', label: 'Chills / rigors' },
        ],
      },
      {
        key: 'cardiopulm_clues',
        label: 'Associated Chest & Breathing Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Sharp pleuritic chest pain', label: 'Pleuritic pain' },
          { value: 'Wheeze / nocturnal waking', label: 'Wheeze / nocturnal' },
          { value: 'Orthopnoea / PND', label: 'Orthopnoea / PND' },
          { value: 'Sudden onset after immobility', label: 'PE / immobility risk' },
        ],
      },
      {
        key: 'occupational_exposure',
        label: 'Biomass / Dust / Occupational Exposure',
        type: 'text',
        importance: 'optional',
        width: 'full',
        placeholder: 'e.g. Chulha smoke, cotton/silica dust, birds',
      },
    ],
  },

  cardiology: {
    departmentId: 'cardiology',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Medicine Sub-Posting / CRMI',
    postingUnits: [
      'Cardiology OPD',
      'Coronary Care Unit (CCU)',
      'Cardiology Ward',
      'Chest Pain / Echo Clinic',
    ],
    defaultUnit: 'Cardiology OPD',
    wardColorBg: '#FDECEC',
    wardColorText: '#A61B1B',
    wardColorBorder: '#ECA1A1',
    fields: [
      {
        key: 'chest_symptom_type',
        label: 'Primary Cardiac Symptom Type',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Central crushing / pressure chest pain', label: 'Crushing chest pain' },
          { value: 'Sharp / pleuritic chest pain', label: 'Sharp / pleuritic pain' },
          { value: 'Sudden tearing back-radiating pain', label: 'Tearing back pain' },
          { value: 'Breathlessness / orthopnoea', label: 'Dyspnoea / orthopnoea' },
          { value: 'Palpitations / racing heart', label: 'Palpitations' },
          { value: 'Syncope / blackout / dizziness', label: 'Syncope / presyncope' },
          { value: 'Leg swelling / oedema', label: 'Pedal oedema' },
        ],
      },
      {
        key: 'symptom_severity',
        label: 'Symptom Intensity',
        type: 'range',
        importance: 'required',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (0)', 'Crushing (10)'],
      },
      {
        key: 'trigger_relief',
        label: 'Exertion / Relief Pattern',
        type: 'radio',
        importance: 'recommended',
        width: 'full',
        showWhen: {
          fieldKey: 'chest_symptom_type',
          notEquals: ['Leg swelling / oedema'],
        },
        options: [
          { value: 'Started at rest (>20 min)', label: 'At rest (>20 min)' },
          { value: 'Triggered by exertion, relieved by rest', label: 'Exertional' },
          { value: 'Positional (better leaning forward)', label: 'Positional' },
          { value: 'Unpredictable / paroxysmal', label: 'Paroxysmal' },
        ],
      },
      {
        key: 'radiation_autonomic',
        label: 'Radiation & Autonomic Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        showWhen: {
          fieldKey: 'chest_symptom_type',
          equals: [
            'Central crushing / pressure chest pain',
            'Sharp / pleuritic chest pain',
            'Sudden tearing back-radiating pain',
          ],
        },
        options: [
          { value: 'Left arm / shoulder radiation', label: 'Left arm radiation' },
          { value: 'Jaw / neck / epigastric radiation', label: 'Jaw / neck radiation' },
          { value: 'Profuse sweating (diaphoresis)', label: 'Sweating' },
          { value: 'Nausea / vomiting', label: 'Nausea / vomiting' },
          { value: 'Dizziness / cold clammy feel', label: 'Presyncope / clammy' },
        ],
      },
      {
        key: 'hf_clues',
        label: 'Heart Failure Symptom Screen',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Orthopnoea (pillows)', label: 'Orthopnoea' },
          { value: 'PND (waking breathless)', label: 'PND' },
          { value: 'Bilateral ankle swelling', label: 'Pedal oedema' },
          { value: 'Pink frothy sputum', label: 'Frothy sputum' },
        ],
      },
      {
        key: 'ascvd_risks',
        label: 'Cardiovascular Risk Factors',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Hypertension', label: 'Hypertension' },
          { value: 'Diabetes mellitus', label: 'Diabetes' },
          { value: 'Dyslipidaemia', label: 'Dyslipidaemia' },
          { value: 'Smoking / tobacco', label: 'Smoking' },
          { value: 'Premature CAD family history', label: 'Family hx CAD' },
        ],
      },
      {
        key: 'prior_cardiac_event',
        label: 'Prior MI, Angioplasty / Stent, or Bypass Surgery',
        type: 'toggle',
        importance: 'optional',
        width: 'full',
      },
    ],
  },

  neurology: {
    departmentId: 'neurology',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Medicine Sub-Posting / CRMI',
    postingUnits: [
      'Neurology OPD',
      'Neurology Ward',
      'Acute Stroke Unit',
      'Epilepsy / Headache Clinic',
    ],
    defaultUnit: 'Neurology OPD',
    wardColorBg: '#EFF0FE',
    wardColorText: '#3F42A6',
    wardColorBorder: '#B7B9F4',
    fields: [
      {
        key: 'temporal_curve',
        label: 'Temporal Onset Profile',
        type: 'select',
        importance: 'required',
        width: 'half',
        hint: 'Drives vascular vs infectious vs neoplastic process',
        options: [
          { value: 'Thunderclap (max in seconds)', label: 'Thunderclap (seconds)' },
          { value: 'Sudden (minutes)', label: 'Sudden (minutes)' },
          { value: 'Acute (hours–days)', label: 'Acute (hours–days)' },
          { value: 'Subacute (weeks)', label: 'Subacute (weeks)' },
          { value: 'Chronic progressive (months)', label: 'Chronic (months)' },
          { value: 'Recurrent episodic', label: 'Episodic / recurrent' },
        ],
      },
      {
        key: 'neuro_distribution',
        label: 'Laterality / Pattern',
        type: 'radio',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Right-sided', label: 'Right' },
          { value: 'Left-sided', label: 'Left' },
          { value: 'Bilateral / diffuse', label: 'Bilateral' },
          { value: 'Ascending / dermatomal', label: 'Cord/nerve' },
        ],
      },
      {
        key: 'focal_clues',
        label: 'Localising Focal Neurological Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Arm / leg weakness', label: 'Limb weakness' },
          { value: 'Facial droop', label: 'Facial droop' },
          { value: 'Slurred speech / aphasia', label: 'Speech deficit' },
          { value: 'Visual loss / diplopia', label: 'Vision / diplopia' },
          { value: 'Sensory numbness / tingling', label: 'Numbness' },
          { value: 'Loss of balance / ataxia', label: 'Ataxia' },
          { value: 'Bladder / bowel loss', label: 'Sphincter deficit' },
        ],
      },
      {
        key: 'snoop_red_flags',
        label: 'Meningism / Raised ICP Red Flags (SNOOP10)',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Fever + neck stiffness', label: 'Neck stiffness + fever' },
          { value: 'Worse early morning / coughing', label: 'Morning / cough worse' },
          { value: 'Projectile vomiting', label: 'Projectile vomiting' },
          { value: 'Altered sensorium / confusion', label: 'Altered sensorium' },
          { value: 'Seizure / convulsion', label: 'Seizure' },
          { value: 'Photophobia', label: 'Photophobia' },
        ],
      },
      {
        key: 'headache_severity',
        label: 'Headache / Symptom Severity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['None (0)', 'Worst ever (10)'],
      },
      {
        key: 'neuro_risks',
        label: 'Vascular, Immune & Trigger Risks',
        type: 'multi_select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'HTN / Diabetes / AF', label: 'Stroke risk' },
          { value: 'Pregnancy / postpartum / OCPs', label: 'Pregnancy / OCP' },
          { value: 'Anticoagulant / trauma', label: 'Trauma / thinners' },
          { value: 'HIV / TB / immune risk', label: 'Immunosuppression' },
        ],
      },
      {
        key: 'aura_history',
        label: 'Prior Migraine / Aura / Missed Meds',
        type: 'text',
        importance: 'optional',
        width: 'full',
        placeholder: 'e.g. Missed anti-seizure dose, prior visual aura',
      },
    ],
  },

  urology: {
    departmentId: 'urology',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Surgery Sub-Posting / CRMI',
    postingUnits: [
      'Urology OPD',
      'Urology Ward',
      'Stone / Lithotripsy Clinic',
      'Urology Emergency',
    ],
    defaultUnit: 'Urology OPD',
    wardColorBg: '#E6F2FA',
    wardColorText: '#0B4F7A',
    wardColorBorder: '#8EC2E4',
    fields: [
      {
        key: 'uro_pattern',
        label: 'Primary Urological Pattern',
        type: 'radio',
        importance: 'required',
        width: 'full',
        options: [
          { value: 'Flank / loin-to-groin pain', label: 'Flank / colic' },
          { value: 'Storage / voiding LUTS', label: 'LUTS' },
          { value: 'Blood in urine (haematuria)', label: 'Haematuria' },
          { value: 'Urinary retention / oliguria', label: 'Retention / low output' },
          { value: 'Scrotal pain / swelling', label: 'Scrotal' },
        ],
      },
      {
        key: 'haematuria_type',
        label: 'Haematuria Character',
        type: 'radio',
        importance: 'recommended',
        width: 'half',
        showWhen: {
          fieldKey: 'uro_pattern',
          equals: ['Blood in urine (haematuria)', 'Flank / loin-to-groin pain'],
        },
        options: [
          { value: 'No blood in urine', label: 'None' },
          { value: 'Painful visible blood', label: 'Painful' },
          { value: 'Painless visible blood', label: 'Painless (flag!)' },
          { value: 'Blood with clots', label: 'With clots' },
        ],
      },
      {
        key: 'colic_radiation',
        label: 'Pain Radiation',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        showWhen: {
          fieldKey: 'uro_pattern',
          equals: ['Flank / loin-to-groin pain', 'Scrotal pain / swelling'],
        },
        options: [
          { value: 'No pain / localised loin', label: 'No radiation / loin only' },
          { value: 'Loin to groin / thigh / scrotum', label: 'Loin-to-groin' },
          { value: 'Suprapubic', label: 'Suprapubic' },
          { value: 'Sudden unilateral scrotal', label: 'Acute scrotal' },
        ],
      },
      {
        key: 'luts_clues',
        label: 'Storage vs Voiding LUTS',
        type: 'multi_select',
        importance: 'recommended',
        width: 'full',
        options: [
          { value: 'Dysuria (burning)', label: 'Dysuria' },
          { value: 'Frequency / urgency / nocturia', label: 'Storage (freq/urgency)' },
          { value: 'Hesitancy / poor stream', label: 'Voiding (poor stream)' },
          { value: 'Incomplete emptying / dribble', label: 'Incomplete emptying' },
          { value: 'Fever / chills / rigors', label: 'Fever / rigors' },
        ],
      },
      {
        key: 'flank_severity',
        label: 'Flank / Urinary Pain Severity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 1,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Mild (1)', 'Agonising (10)'],
        showWhen: {
          fieldKey: 'uro_pattern',
          equals: ['Flank / loin-to-groin pain', 'Scrotal pain / swelling', 'Urinary retention / oliguria'],
        },
      },
      {
        key: 'uro_history',
        label: 'Prior Stones / Catheter / Risk Clues',
        type: 'multi_select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Prior kidney stone', label: 'Prior stone' },
          { value: 'Recent catheter / surgery', label: 'Catheter / scope' },
          { value: 'Diabetes / solitary kidney', label: 'Diabetes / 1 kidney' },
          { value: 'Low urine / anuria', label: 'Oliguria / anuria' },
        ],
      },
      {
        key: 'smoking_dye_risk',
        label: 'Smoking or Occupational Dye/Chemical Exposure (Malignancy Risk)',
        type: 'toggle',
        importance: 'optional',
        width: 'full',
      },
    ],
  },

  emergency_medicine: {
    departmentId: 'emergency_medicine',
    postingCategory: 'specialty_acute',
    mbbsPhase: 'Phase III & CRMI',
    postingUnits: [
      'Triage Bay',
      'Red Zone / Resuscitation',
      'Yellow Zone / Acute Observation',
      'Green Zone / Fast Track',
      'Trauma Bay',
    ],
    defaultUnit: 'Triage Bay',
    wardColorBg: '#FFF1F0',
    wardColorText: '#9E1F16',
    wardColorBorder: '#EF9F99',
    fields: [
      {
        key: 'triage_urgency',
        label: 'Clinical Urgency / Triage Impression',
        type: 'radio',
        importance: 'required',
        width: 'full',
        hint: 'Subjective bedside urgency impression (no vitals required)',
        options: [
          { value: 'Red — Immediate life threat', label: 'Red (Immediate)' },
          { value: 'Yellow — Urgent acute care', label: 'Yellow (Urgent)' },
          { value: 'Green — Stable walk-in', label: 'Green (Minor)' },
        ],
      },
      {
        key: 'onset_to_peak',
        label: 'Onset-to-Peak Tempo',
        type: 'select',
        importance: 'required',
        width: 'half',
        options: [
          { value: 'Instantaneous (seconds)', label: 'Instantaneous' },
          { value: 'Rapid (minutes–1 hour)', label: 'Rapid (min–hr)' },
          { value: 'Acute (hours today)', label: 'Hours today' },
          { value: 'Worsening over 1–3 days', label: '1–3 days' },
        ],
      },
      {
        key: 'event_mechanism',
        label: 'Presentation / Event Context',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Medical acute symptom', label: 'Acute medical' },
          { value: 'Road traffic / fall trauma', label: 'Trauma / RTA' },
          { value: 'Suspected poisoning / overdose', label: 'Poisoning / bite' },
          { value: 'Burn / electric / drowning', label: 'Burn / environmental' },
          { value: 'Acute allergic / anaphylactic', label: 'Allergic / airway' },
          { value: 'Collapse / seizure / syncope', label: 'Collapse / seizure' },
        ],
      },
      {
        key: 'abc_history_clues',
        label: 'Subjective Airway / Breathing / Alertness Clues',
        type: 'multi_select',
        importance: 'required',
        width: 'full',
        options: [
          { value: 'Alert & speaking full sentences', label: 'Alert & speaking' },
          { value: 'Short of breath / struggling to speak', label: 'Struggling to breathe' },
          { value: 'Stridor / lip or tongue swelling', label: 'Stridor / swelling' },
          { value: 'Confusion / drowsiness / collapsed', label: 'Altered consciousness' },
          { value: 'Heavy bleeding / cold clammy', label: 'Bleeding / clammy' },
          { value: 'Chest pain / sweating', label: 'Chest pain + sweat' },
        ],
      },
      {
        key: 'arrival_mode',
        label: 'Mode of Arrival',
        type: 'select',
        importance: 'recommended',
        width: 'half',
        options: [
          { value: 'Walk-in / self', label: 'Walk-in' },
          { value: 'Family / bystander assisted', label: 'Family brought' },
          { value: 'Ambulance / referral', label: 'Ambulance / Referral' },
        ],
      },
      {
        key: 'er_severity',
        label: 'Pain / Distress Severity',
        type: 'range',
        importance: 'recommended',
        width: 'half',
        min: 0,
        max: 10,
        step: 1,
        unit: '/10',
        rangeLabels: ['Calm (0)', 'Extreme (10)'],
      },
      {
        key: 'allergies_anticoagulants',
        label: 'Allergies / Anticoagulants / Last Meal (SAMPLE)',
        type: 'text',
        importance: 'optional',
        width: 'full',
        placeholder: 'e.g. Penicillin allergy, on warfarin, ate 2 hrs ago',
      },
    ],
  },
};

export function getDepartmentPostingSchema(departmentId: string): DepartmentPostingMeta {
  return (
    DEPARTMENT_POSTING_SCHEMAS[departmentId] ?? DEPARTMENT_POSTING_SCHEMAS.general_medicine
  );
}

/**
 * Evaluates whether a department intake field should be shown right now based on
 * previously entered gate answers. Hidden fields are never required or sent to AI.
 */
export function isIntakeFieldVisible(
  field: DepartmentIntakeField,
  values: SpecializedFieldValues,
): boolean {
  const cond = field.showWhen;
  if (!cond) return true;
  const controller = values[cond.fieldKey];

  if (cond.includesAny) {
    if (!Array.isArray(controller)) return false;
    return cond.includesAny.some((item) => controller.includes(item));
  }

  if (
    controller === undefined ||
    controller === null ||
    (typeof controller === 'string' && controller.trim() === '')
  ) {
    return false;
  }

  if (cond.equals) {
    return cond.equals.some((expected) => controller === expected);
  }

  if (cond.notEquals) {
    return !cond.notEquals.some((excluded) => controller === excluded);
  }

  return true;
}

/** Converts visible typed form values into a clean, de-identified string record for API & AI context. */
export function serializeSpecializedDetails(
  schema: DepartmentPostingMeta,
  values: SpecializedFieldValues,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of schema.fields) {
    if (!isIntakeFieldVisible(field, values)) continue;
    const raw = values[field.key];
    if (raw === undefined || raw === null || raw === '') continue;
    if (Array.isArray(raw)) {
      if (raw.length === 0) continue;
      out[field.label] = raw.join(', ');
    } else if (typeof raw === 'boolean') {
      out[field.label] = raw ? 'Yes' : 'No';
    } else if (typeof raw === 'number') {
      out[field.label] = field.unit ? `${raw}${field.unit}` : String(raw);
    } else if (typeof raw === 'string' && raw.trim()) {
      out[field.label] = raw.trim();
    }
  }
  return out;
}

/** Validates that all VISIBLE required fields in a department's specialized intake schema have values. */
export function validateRequiredDepartmentFields(
  schema: DepartmentPostingMeta,
  values: SpecializedFieldValues,
): { valid: boolean; missingLabels: string[]; filledCount: number; requiredCount: number } {
  const requiredFields = schema.fields.filter(
    (f) => f.importance === 'required' && isIntakeFieldVisible(f, values),
  );
  const missingLabels: string[] = [];

  for (const field of requiredFields) {
    const val = values[field.key];
    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '') ||
      (Array.isArray(val) && val.length === 0);
    if (isEmpty) {
      missingLabels.push(field.label);
    }
  }

  return {
    valid: missingLabels.length === 0,
    missingLabels,
    filledCount: requiredFields.length - missingLabels.length,
    requiredCount: requiredFields.length,
  };
}
