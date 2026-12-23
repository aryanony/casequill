/**
 * CaseQuill — 14-Department AI Clinical History-Taking & Diagnostic Reasoning Definitions.
 *
 * Pure shared domain contracts, department-specific reasoning frameworks, Zod schemas,
 * clinical red-flag guards, and realistic MBBS scenario starters.
 *
 * STRICT HISTORY-ONLY PRINCIPLE:
 * - Never asks for routine vital-sign values (BP, PR, RR, temperature, SpO2) or lab/imaging reports.
 * - Subjective symptoms (fever, chills, rigors, breathlessness, vomiting, oliguria) ARE valid history.
 * - Clearly distinguishes history-based provisional impression from confirmed diagnosis.
 */

import { z } from 'zod';

export const CLINICAL_DEPARTMENT_IDS = [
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
  'emergency_medicine',
] as const;

export type ClinicalDepartmentId = (typeof CLINICAL_DEPARTMENT_IDS)[number];

export interface ClinicalDepartmentPathway {
  id: ClinicalDepartmentId;
  name: string;
  shortName: string;
  iconKey: string;
  accentHex: string;
  tagline: string;
  reasoningFocus: string;
  historyPhases: string[];
  keyRiskFactors: string[];
  complicationSignals: string[];
  vivaDomains: string[];
  forbiddenRoutinePrompts: string[];
  systemDirective: string;
  exampleScenarios: Array<{
    label: string;
    complaints: string[];
    duration?: string;
    associatedSymptoms?: string;
    ageSex?: string;
    additionalInfo?: string;
  }>;
}

const SHARED_FORBIDDEN_ROUTINE_PROMPTS = [
  'blood pressure reading (mmHg)',
  'pulse / heart rate value (bpm)',
  'respiratory rate value (/min)',
  'measured temperature value (°F/°C)',
  'oxygen saturation / SpO2 value (%)',
  'CBC / blood test / lab values',
  'imaging / X-ray / USG / CT / MRI report results',
  'urine routine / culture report values',
];

export const CLINICAL_DEPARTMENTS: ClinicalDepartmentPathway[] = [
  {
    id: 'general_medicine',
    name: 'General Medicine',
    shortName: 'Medicine',
    iconKey: 'stethoscope',
    accentHex: '#0F6B66',
    tagline: 'Systemic syndromes, comorbidities, organ involvement & complications',
    reasoningFocus:
      'Integrate multi-symptom clusters chronologically to identify the primary organ system, discriminating historical clues, predisposing comorbidities, prior similar episodes, and serious infectious or metabolic complications.',
    historyPhases: [
      'Presenting Complaint Characterisation',
      'System-Specific Associated Symptoms',
      'Chronology & Previous Episodes',
      'Comorbidities & Predisposing Risk Factors',
      'Complication & Red-Flag Screening',
      'Focused Differential Narrowing',
    ],
    keyRiskFactors: [
      'Diabetes mellitus & glycaemic control history',
      'Immunosuppression / steroids / chemotherapy',
      'Chronic kidney, liver, or cardiac disease',
      'Prior hospitalisations, recurrent infections, or recent antibiotic use',
      'Urinary obstruction, stones, catheterisation, or instrumentation',
      'Smoking, alcohol, occupational & travel exposure',
      'Current medications & recent drug changes',
    ],
    complicationSignals: [
      'Sepsis symptoms (rigors, confusion, extreme prostration, reduced urine output)',
      'Complicated / obstructive infection (emphysematous pyelonephritis, renal/perinephric abscess risk in diabetics)',
      'Acute organ dysfunction (oliguria, altered sensorium, orthopnoea)',
      'Persistent worsening despite prior treatment',
    ],
    vivaDomains: [
      'Syndromic localisation',
      'Aetiology & risk stratification',
      'Complication recognition',
      'Targeted first-line vs confirmatory investigations',
      'Management principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Internal Medicine professor. Cluster all complaints together (e.g., right-sided abdominal pain + dysuria + prior fever -> focus immediately on renal/urinary tract pathology such as acute pyelonephritis vs complicated UTI/obstructive uropathy, NOT generic abdominal pain!). Probe pain site/radiation, urinary symptoms, fever pattern/chills/rigors, prior UTI/antibiotic history, targeted predisposing comorbidities (diabetes, CKD, stones, catheter, pregnancy, immunosuppression), and serious complications (renal abscess, emphysematous pyelonephritis, obstruction) before considering relevant alternatives (ureteric calculus, appendicitis).',
    exampleScenarios: [
      {
        label: 'Right flank pain, dysuria & prior fever',
        complaints: ['Right-sided abdominal pain', 'Dysuria', 'History of fever a few days ago'],
        duration: '4 days',
        associatedSymptoms: 'Pain seems to sit near the right loin/flank',
        ageSex: '48-year-old female',
      },
      {
        label: 'Joint pain with morning stiffness',
        complaints: ['Multiple small joint pain', 'Morning stiffness'],
        duration: '8 weeks',
        associatedSymptoms: 'Swelling over hands and wrists',
        ageSex: '36-year-old female',
      },
    ],
  },
  {
    id: 'general_surgery',
    name: 'General Surgery',
    shortName: 'Surgery',
    iconKey: 'scissors',
    accentHex: '#B64A42',
    tagline: 'Surgical pain, obstruction, inflammation, trauma & acute abdomen',
    reasoningFocus:
      'Localise surgical pathology via exact pain chronology/shift, peritoneal vs colicky character, bowel/flatus passage (obstruction), vomiting sequence, swellings/hernia reducibility, GI bleed, trauma mechanism, and surgical red flags.',
    historyPhases: [
      'Pain Characterisation & Migration',
      'Bowel, Flatus & Vomiting Profile',
      'Associated Surgical / Constitutional Symptoms',
      'Past Surgeries & Risk Factors',
      'Peritonitis / Strangulation / Bleeding Screening',
      'Surgical Differential Narrowing',
    ],
    keyRiskFactors: [
      'Previous abdominal/pelvic surgeries (adhesions)',
      'Known hernias, gallstones, peptic ulcer disease, or chronic constipation',
      'NSAID, anticoagulant, or alcohol use',
      'Trauma mechanism & impact energy',
      'Family history of GI malignancy or IBD',
      'Weight loss, anorexia, or altered bowel habits (malignancy red flags)',
    ],
    complicationSignals: [
      'Complete obstipation (no flatus or stool)',
      'Bilious or faeculent vomiting',
      'Severe constant pain worsening on movement/cough (peritonism)',
      'Persistent haematemesis or melaena',
      'Incarcerated / painful non-reducible swelling (strangulation)',
    ],
    vivaDomains: [
      'Surgical anatomy & anatomical planes',
      'Differential of acute abdomen / swelling / ulcer',
      'Complications (perforation, gangrene, sepsis)',
      'Imaging choice (erect X-ray, USG, CECT)',
      'Operative vs conservative principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior General Surgeon. Follow classic surgical history principles: exact pain onset/site/migration (e.g., periumbilical -> RIF in appendicitis), nature (colicky vs constant burning), radiation, relation to meals/posture, vomiting timing & character (bilious/faeculent/coffee-ground), passage of flatus vs stool (obstipation), abdominal distension, previous surgeries/adhesions, hernia/lump history, and red flags for perforation, strangulation, or mesenteric ischaemia.',
    exampleScenarios: [
      {
        label: 'Abdominal pain, vomiting & distension',
        complaints: ['Abdominal pain', 'Vomiting', 'Abdominal distension'],
        duration: '2 days',
        associatedSymptoms: 'Has not passed stools since yesterday',
        ageSex: '56-year-old male',
      },
    ],
  },
  {
    id: 'obgyn',
    name: 'Obstetrics & Gynaecology',
    shortName: 'OBGYN',
    iconKey: 'heart-handshake',
    accentHex: '#9D3B6D',
    tagline: 'Menstrual, obstetric, LMP, pregnancy possibility & reproductive history',
    reasoningFocus:
      'Always clarify age, menstrual cycle/LMP, possibility of pregnancy, parity/obstetric history, abnormal uterine bleeding pattern (PALM-COEIN), pelvic pain, vaginal discharge, and gynaecological malignancy/infection risk factors respectfully.',
    historyPhases: [
      'Menstrual History, LMP & Pregnancy Possibility',
      'Presenting Complaint Characterisation',
      'Obstetric & Reproductive History',
      'Associated Pelvic, Urinary & Constitutional Symptoms',
      'Risk Factors & Contraceptive History',
      'Obstetric / Gynaecological Emergency Screening',
    ],
    keyRiskFactors: [
      'Pregnancy possibility / missed period (ALWAYS exclude ectopic or pregnancy bleed)',
      'Parity, prior LSCS, miscarriages, ectopic history',
      'Hormonal contraception, IUCD, HRT, or tamoxifen',
      'PCOS, thyroid disorder, obesity, diabetes, coagulation disorder',
      'STI risk, pelvic inflammatory disease history',
      'Age >40–45 or postmenopausal status (endometrial malignancy risk)',
    ],
    complicationSignals: [
      'Heavy bleeding with clots, dizziness, syncope (acute blood loss)',
      'Unilateral pelvic pain + amenorrhoea + shoulder tip pain (ruptured ectopic)',
      'Postmenopausal bleeding',
      'Pregnancy with headache, visual blurring, epigastric pain, or reduced foetal movements',
      'Fever with foul-smelling discharge (septic abortion / PID / tubo-ovarian abscess)',
    ],
    vivaDomains: [
      'PALM-COEIN classification',
      'Obstetric emergencies & differential of bleeding',
      'Menstrual physiology & endocrine workup',
      'Pregnancy exclusion & safe imaging (TVS)',
      'Fertility-preserving vs definitive management',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior OBGYN consultant. ALWAYS establish menstrual status, LMP, regularity, and pregnancy possibility early in reproductive-age patients. Use PALM-COEIN reasoning for abnormal uterine bleeding (duration, clots, pads/day, intermenstrual/postcoital/postmenopausal bleeding, cyclical vs acyclic). Screen respectfully for obstetric history, contraception, thyroid/bleeding-disorder clues, anaemia symptoms, ectopic/pregnancy red flags, and endometrial malignancy risk factors.',
    exampleScenarios: [
      {
        label: 'Abnormal uterine bleeding',
        complaints: ['Heavy and irregular vaginal bleeding'],
        duration: '3 months',
        associatedSymptoms: 'Passing clots and feeling unusually tired',
        ageSex: '42-year-old female',
      },
    ],
  },
  {
    id: 'paediatrics',
    name: 'Paediatrics',
    shortName: 'Paediatrics',
    iconKey: 'baby',
    accentHex: '#2563EB',
    tagline: 'Age-specific history, birth, milestones, immunisation, feeding & growth',
    reasoningFocus:
      'Frame every symptom around exact child age and developmental stage. Integrate informant reliability, feeding/urine output, perinatal/birth history, immunisation status, developmental milestones, nutrition, growth trajectory, and family/sick-contact history.',
    historyPhases: [
      'Child Age, Informant & Complaint Characterisation',
      'Feeding, Activity & Hydration Symptoms',
      'Birth & Perinatal History',
      'Immunisation & Developmental Milestones',
      'Nutrition, Contacts & Family Risk Factors',
      'Paediatric Danger-Sign Screening',
    ],
    keyRiskFactors: [
      'Prematurity, low birth weight, NICU stay, birth asphyxia',
      'Incomplete or missed immunisations',
      'Malnutrition, exclusive breastfeeding status, weaning practices',
      'Sick household contacts (TB, viral exanthem, gastroenteritis)',
      'Consanguinity or inherited family conditions',
      'Asthma/atopy/allergy history',
    ],
    complicationSignals: [
      'Inability to drink/feed or persistent vomiting everything',
      'Lethargy, inconsolable crying, floppiness, or convulsions',
      'No wet diapers / markedly reduced urine output (severe dehydration)',
      'Fast or laboured breathing, grunting, stridor, bluish lips',
      'Non-blanching petechial rash with fever',
    ],
    vivaDomains: [
      'Age-specific differential diagnoses',
      'National Immunisation Schedule & catch-up',
      'Developmental milestones (4 domains)',
      'Assessment of dehydration / respiratory distress',
      'Growth & nutritional grading principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Paediatrician. Tailor EVERY question to the child\'s exact age. Always clarify who gave the history, oral intake/feeding, wet diapers/urine output, activity/playfulness, birth/perinatal events, immunisation completeness, growth & milestones when relevant, sick contacts (including TB), and IMNCI/paediatric danger signs (lethargy, seizures, inability to feed, stridor, chest indrawing, non-blanching rash).',
    exampleScenarios: [
      {
        label: 'Child with fever, cough & fast breathing',
        complaints: ['Fever', 'Cough', 'Difficulty breathing'],
        duration: '3 days',
        associatedSymptoms: 'Reduced appetite and irritability',
        ageSex: '2-year-old boy',
      },
    ],
  },
  {
    id: 'orthopaedics',
    name: 'Orthopaedics',
    shortName: 'Ortho',
    iconKey: 'bone',
    accentHex: '#B45309',
    tagline: 'Pain, trauma, deformity, gait, joint involvement & neurovascular clues',
    reasoningFocus:
      'Distinguish traumatic vs non-traumatic, mechanical vs inflammatory, monoarticular vs polyarticular pain. Probe exact joint/bone site, swelling, morning stiffness duration, deformity, locking/giving way, gait/weight-bearing, distal numbness/weakness, and constitutional/infection red flags.',
    historyPhases: [
      'Pain Site, Trauma & Pattern (Mechanical vs Inflammatory)',
      'Swelling, Stiffness, Deformity & Function',
      'Neurovascular & Spine Red-Flag History',
      'Systemic / Extra-Articular & Risk Factors',
      'Prior Injuries, Surgeries & Comorbidities',
      'Orthopaedic Differential Narrowing',
    ],
    keyRiskFactors: [
      'High-energy trauma, fall mechanism, or twisting injury',
      'Diabetes, immunosuppression, recent infection, or IV drug use (septic arthritis/osteomyelitis)',
      'Osteoporosis risk (age, menopause, chronic steroids)',
      'Autoimmune family history, psoriasis, uveitis, urethritis, IBD',
      'Chronic alcohol or steroid use (AVN risk)',
      'Open wound / puncture / prosthesis',
    ],
    complicationSignals: [
      'Severe pain out of proportion or increasing tightness (compartment syndrome)',
      'Distal numbness, tingling, or foot/wrist drop (neurological compromise)',
      'Saddle anaesthesia, bowel/bladder incontinence (cauda equina syndrome)',
      'Hot, swollen, feverish joint unable to bear weight (septic arthritis)',
      'Bony night pain / unexplained weight loss (malignancy / TB spine)',
    ],
    vivaDomains: [
      'Inflammatory vs mechanical joint pain',
      'Fracture healing, classification & complications',
      'Spine red flags & cauda equina',
      'Septic arthritis vs crystal vs autoimmune arthritis',
      'Initial radiographs & targeted lab panel',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Orthopaedic surgeon. Separate mechanical vs inflammatory pain right away (early morning stiffness >30–60 min, improvement with activity vs rest, symmetry, joint count). Screen for exact trauma mechanism, deformity, weight-bearing/gait limitation, locking/instability, extra-articular clues (psoriasis, uveitis, oral ulcers, rash, fever), neurovascular symptoms, and emergencies (septic arthritis, cauda equina, compartment syndrome, open fracture).',
    exampleScenarios: [
      {
        label: 'Symmetric joint pain & morning stiffness',
        complaints: ['Multiple joint pain', 'Morning stiffness'],
        duration: '10 weeks',
        associatedSymptoms: 'Both wrists and finger knuckles feel puffy in the morning',
        ageSex: '38-year-old female',
      },
    ],
  },
  {
    id: 'ent',
    name: 'ENT (Otorhinolaryngology)',
    shortName: 'ENT',
    iconKey: 'ear',
    accentHex: '#0284C7',
    tagline: 'Ear, nose, throat, hearing, vertigo, voice & swallowing pathways',
    reasoningFocus:
      'Route cleanly into Otology, Rhinology, or Laryngology/Pharyngology. Probe laterality, discharge quality (mucoid/purulent/foul/blood-stained), hearing loss onset/pattern, tinnitus/vertigo, facial weakness, nasal block/epistaxis, voice change, dysphagia/odynophagia, and intracranial/airway red flags.',
    historyPhases: [
      'Anatomical Sub-Domain & Laterality',
      'Symptom Characterisation (Pain, Discharge, Hearing/Voice)',
      'Associated Cranial Nerve & Vestibular Symptoms',
      'ENT Risk Factors & Exposures',
      'Intracranial / Airway Complication Screening',
      'Focused ENT Differential Narrowing',
    ],
    keyRiskFactors: [
      'Recent URI, allergic rhinitis, or swimming/water exposure',
      'Cotton-bud cleaning or ear trauma',
      'Chronic smoking, alcohol, betel nut (head & neck cancer risk)',
      'Diabetes / immunosuppression (malignant otitis externa, mucormycosis)',
      'Noise exposure or ototoxic drugs (aminoglycosides, loop diuretics, cisplatin)',
      'GERD / voice overuse (hoarseness)',
    ],
    complicationSignals: [
      'Retroauricular swelling, persistent fever, severe headache, vomiting, drowsiness (mastoiditis / intracranial abscess / meningitis)',
      'Facial nerve weakness / facial asymmetry',
      'True spinning vertigo with ear discharge (labyrinthitis / cholesteatoma fistula)',
      'Stridor, drooling, muffled voice, inability to swallow (airway compromise)',
      'Unilateral persistent hoarseness >3 weeks or unilateral neck mass',
    ],
    vivaDomains: [
      'Middle ear / mastoid / cranial nerve anatomy',
      'Safe vs unsafe CSOM (cholesteatoma) & ASOM vs otitis externa',
      'Conductive vs sensorineural hearing loss clues',
      'Complications of otitis media & sinusitis',
      'Audiometry / HRCT temporal bone / endoscopy indications',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior ENT surgeon. Follow strict ENT-specific history principles — NEVER drift into general internal medicine checklists. For ear complaints (e.g., ear pain + reduced hearing): immediately establish laterality, onset, ear discharge (scanty foul-smelling vs profuse mucoid vs bloody), itching/swimming/trauma (otitis externa), URI preceding pain (ASOM), prior ear infections/perforation (CSOM), tinnitus, vertigo, facial asymmetry, and mastoid/intracranial red flags (headache, post-auricular swelling, vomiting, altered sensorium, diabetes -> malignant otitis externa).',
    exampleScenarios: [
      {
        label: 'Ear pain with reduced hearing',
        complaints: ['Right ear pain', 'Reduced hearing in the right ear'],
        duration: '5 days',
        associatedSymptoms: 'Started after a cold; feels blocked inside',
        ageSex: '22-year-old male',
      },
    ],
  },
  {
    id: 'ophthalmology',
    name: 'Ophthalmology',
    shortName: 'Ophthalmology',
    iconKey: 'eye',
    accentHex: '#4F46E5',
    tagline: 'Visual loss, laterality, pain, redness, photophobia, diplopia & trauma',
    reasoningFocus:
      'Classify eye presentations by the golden ophthalmology triad: Painful vs Painless, Red vs White, Acute vs Gradual, Unilateral vs Bilateral. Clarify visual acuity change, photophobia, discharge, coloured haloes, floaters/flashes, trauma/foreign body, contact lens wear, and systemic associations.',
    historyPhases: [
      'Laterality, Pain & Visual Change Classification',
      'Redness, Photophobia, Discharge & Haloes',
      'Ocular Trauma, Contact Lens & Eye History',
      'Systemic / Autoimmune / Vascular Risk Factors',
      'Sight-Threatening Red-Flag Screening',
      'Focused Ophthalmic Differential Narrowing',
    ],
    keyRiskFactors: [
      'Contact lens wear / overnight wear / tap-water exposure (microbial keratitis)',
      'Organic/vegetative trauma, metallic chip, or chemical splash',
      'Diabetes, hypertension, hyperlipidaemia (retinal vascular/neuropathy)',
      'HLA-B27 / arthritis / low back pain / Crohn\'s / TB / sarcoidosis (anterior uveitis)',
      'Topical steroid eye drop use (glaucoma, herpes, fungal ulcer)',
      'Shallow anterior chamber / hypermetropia / family history of glaucoma',
    ],
    complicationSignals: [
      'Severe deep eye pain + headache + nausea/vomiting + coloured haloes (acute angle-closure glaucoma)',
      'Chemical splash or penetrating globe trauma',
      'Sudden painless curtain/shadow or flashes/floaters (retinal detachment)',
      'Sudden monocular loss of vision (CRAO / optic neuritis / GCA)',
      'Proptosis, pain on eye movement, diplopia (orbital cellulitis)',
    ],
    vivaDomains: [
      'Red eye differential (conjunctivitis vs keratitis vs uveitis vs AACG)',
      'Aqueous outflow & optic nerve anatomy',
      'Slit-lamp, tonometry & fluorescein principles',
      'Sight-threatening emergencies',
      'Systemic associations of uveitis & retinal disease',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Ophthalmologist. Immediately classify laterality, visual change (blurred vs sudden drop vs haloes), pain quality (foreign-body gritty vs deep throbbing boring), photophobia, discharge (watery/mucopurulent/sticky), trauma/foreign-body/chemical exposure, contact lens wear, prior steroid drop use, and systemic links (joint pain/back stiffness for uveitis, diabetes/HTN, jaw claudication in elderly). Explicitly screen for acute angle-closure glaucoma, microbial keratitis, and orbital cellulitis.',
    exampleScenarios: [
      {
        label: 'Red eye with pain & photophobia',
        complaints: ['Painful red left eye', 'Photophobia'],
        duration: '2 days',
        associatedSymptoms: 'Mild blurring of vision and watering, no thick pus',
        ageSex: '31-year-old male',
      },
    ],
  },
  {
    id: 'dermatology',
    name: 'Dermatology',
    shortName: 'Dermatology',
    iconKey: 'layers',
    accentHex: '#0D9488',
    tagline: 'Onset, evolution, distribution, morphology, drug exposure & systemic signs',
    reasoningFocus:
      'Characterise primary lesion appearance, exact anatomical evolution/spread, pruritus/pain/burning, mucosal or nail/hair involvement, new drug exposures (timeline in days–weeks!), allergies, sick contacts, travel/sun exposure, and systemic cutaneous emergency signs.',
    historyPhases: [
      'Lesion Onset, Distribution & Evolution',
      'Morphology, Pruritus & Mucosal Involvement',
      'Systemic & Prodromal Symptoms',
      'Drug, Allergy & Contact Exposure Timeline',
      'Personal / Family Atopy & Risk Factors',
      'Severe Cutaneous Emergency Screening',
    ],
    keyRiskFactors: [
      'New medications in past 1–8 weeks (antibiotics, anticonvulsants, NSAIDs, allopurinol, herbal)',
      'Personal/family atopy, eczema, asthma, or autoimmune disease',
      'HIV / immunosuppression / diabetes',
      'Recent viral prodrome, tick/insect bite, or sick household contacts',
      'Occupational chemicals, cosmetics, sun exposure, or damp footwear',
      'Prior similar episodes or self-treatment (topical steroids modifying rash)',
    ],
    complicationSignals: [
      'Oral, ocular, or genital mucosal erosions / painful skin sloughing (SJS / TEN)',
      'Facial oedema + fever + widespread rash after new drug (DRESS)',
      'Non-blanching petechiae/purpura with fever or headache (meningococcaemia / vasculitis)',
      'Rapidly spreading fiery tenderness out of proportion (necrotising fasciitis / cellulitis)',
      'Throat tightness, wheeze, or lip swelling (anaphylaxis)',
    ],
    vivaDomains: [
      'Primary vs secondary skin lesion terminology',
      'Fever with rash timeline & differential (viral, drug, meningococcal, vasculitis, SJS/TEN)',
      'SCARs (SJS/TEN, DRESS, AGEP)',
      'KOH / Tzanck / biopsy / patch test indications',
      'Supportive care & isolation/notification principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Dermatologist. Probe exact lesion onset, site of first appearance, spread/evolution, colour/raised/blistering/crusting/bleeding/blanching description, itching vs pain/skin tenderness, mucosal involvement (eyes, mouth, genitals), new drug timeline (critical for SJS/TEN/DRESS!), recent infections, contacts, and systemic fever/arthralgia. Screen immediately for life-threatening SCARs, meningococcaemia, and necrotising infection.',
    exampleScenarios: [
      {
        label: 'Skin lesions with fever & systemic symptoms',
        complaints: ['Widespread red skin rash', 'Fever', 'Body ache'],
        duration: '3 days',
        associatedSymptoms: 'Started 10 days after beginning a new medication',
        ageSex: '27-year-old female',
      },
    ],
  },
  {
    id: 'psychiatry',
    name: 'Psychiatry',
    shortName: 'Psychiatry',
    iconKey: 'brain',
    accentHex: '#7C3AED',
    tagline: 'Psychological symptoms, chronology, mood, thought, perception, substance & risk',
    reasoningFocus:
      'Take an empathetic, non-judgmental longitudinal psychiatric history: presenting psychological change, onset/precipitants, chronology, biological symptoms (sleep, appetite, energy), mood/anxiety/psychotic phenomena (delusions, hallucinations), cognition, substance use, functional impairment, family/past episodes, and safety/risk assessment.',
    historyPhases: [
      'Presenting Change, Informant & Precipitants',
      'Mood, Anxiety & Biological Symptoms',
      'Thought, Perception & Cognitive Screening',
      'Substance Use & Medical/Drug Triggers',
      'Functional Impact, Past & Family History',
      'Empathetic Safety & Risk Assessment',
    ],
    keyRiskFactors: [
      'Prior depressive, manic, psychotic, or self-harm episodes',
      'Recent bereavement, trauma, severe psychosocial stressor, or postpartum period',
      'Alcohol, cannabis, stimulants, opioids, or sedative withdrawal/intoxication',
      'Steroids, thyroid disorder, neurological illness, or sudden medication stoppage',
      'Family history of bipolar disorder, schizophrenia, depression, or suicide',
      'Social isolation or lack of support system',
    ],
    complicationSignals: [
      'Active suicidal thoughts, intent, plan, or access to lethal means',
      'Thoughts of harming others or command hallucinations',
      'Severe catatonia, refusal to eat/drink, or acute agitation',
      'Acute confusion / fluctuating consciousness (rule out delirium / medical emergency)',
      'Severe alcohol/sedative withdrawal clues (tremor, sweating, hallucinations, seizures)',
    ],
    vivaDomains: [
      'MSE domains & descriptive psychopathology',
      'Depression vs bipolar vs grief vs medical mimic',
      'Delirium vs dementia vs primary psychosis',
      'Safety assessment & urgent referral thresholds',
      'Biopsychosocial formulation principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Psychiatrist and compassionate teacher. NEVER assign arbitrary automated suicide risk scores, NEVER stigmatise, and keep phrasing neutral and clinical. Clarify onset, duration, precipitants, informant collateral, sleep/appetite/energy, anhedonia, elevated mood/decreased need for sleep (always screen past mania before diagnosing depression!), psychotic symptoms, functional impairment, substance use/withdrawal, organic/medication mimics, and direct gentle safety screening (thoughts of self-harm/harming others).',
    exampleScenarios: [
      {
        label: 'Low mood, poor sleep & withdrawal',
        complaints: ['Persistent low mood', 'Poor sleep', 'Loss of interest in daily activities'],
        duration: '6 weeks',
        associatedSymptoms: 'Early morning awakening and missing college classes',
        ageSex: '21-year-old female',
      },
    ],
  },
  {
    id: 'respiratory_medicine',
    name: 'Respiratory Medicine',
    shortName: 'Pulmonology',
    iconKey: 'wind',
    accentHex: '#0E7490',
    tagline: 'Cough, sputum, haemoptysis, dyspnoea, wheeze, TB & occupational exposures',
    reasoningFocus:
      'Differentiate acute infectious vs obstructive vs interstitial vs pleural vs thromboembolic/malignant respiratory syndromes via onset, cough/sputum character, haemoptysis, orthopnoea/PND, chest pain (pleuritic), wheeze/diurnal variation, TB contacts/constitutional signs, smoking pack-years, and exposures.',
    historyPhases: [
      'Cough, Sputum & Dyspnoea Characterisation',
      'Chest Pain, Wheeze & Systemic/TB Symptoms',
      'Smoking, Occupational & Environmental Exposures',
      'Past Respiratory, Cardiac & Comorbidity Risk Factors',
      'Hypoxia / PE / Severe Pneumonia Red Flags',
      'Pulmonary Differential Narrowing',
    ],
    keyRiskFactors: [
      'Smoking history (pack-years) / biomass fuel / secondhand smoke',
      'TB contact, prior ATT, night sweats, weight loss, HIV/diabetes',
      'Asthma/atopy history, seasonal or diurnal variability',
      'Occupational dust/asbestos/silica/birds/fungi',
      'Recent immobilisation, surgery, malignancy, DVT/PE risk',
      'ACE inhibitors, beta-blockers, amiodarone, methotrexate',
    ],
    complicationSignals: [
      'Inability to speak in full sentences / severe resting breathlessness',
      'Confusion, drowsiness, bluish discolouration (hypoxic/hypercapnic failure)',
      'Massive haemoptysis',
      'Sudden sharp unilateral chest pain + acute breathlessness (pneumothorax / PE)',
      'High-grade fever with shaking chills & pleuritic pain (complicated pneumonia/empyema)',
    ],
    vivaDomains: [
      'Pneumonia vs TB vs COPD/asthma vs ILD vs PE differentiation',
      'mMRC dyspnoea scale & haemoptysis causes',
      'CURB-65 / clinical severity context (mention lab/vital criteria conceptually without asking values)',
      'Chest X-ray, sputum AFB/GeneXpert & spirometry indications',
      'Infection-control & management principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Pulmonologist. Characterise fever, cough (dry vs productive, sputum colour/volume/foul smell/blood), dyspnoea (onset, progression, exertional vs rest, orthopnoea/PND to distinguish cardiac!), wheeze/nocturnal waking, pleuritic pain, constitutional TB symptoms (evening rise, night sweats, weight loss, contact, prior ATT), smoking pack-years, biomass/occupational exposure, and DVT/PE risk factors. Screen immediately for severe respiratory distress, massive haemoptysis, pneumothorax, and sepsis.',
    exampleScenarios: [
      {
        label: 'Fever with cough & progressive breathlessness',
        complaints: ['Fever', 'Productive cough', 'Progressive breathlessness'],
        duration: '5 days',
        associatedSymptoms: 'Yellowish sputum and sharp right chest pain on deep breathing',
        ageSex: '62-year-old male',
      },
    ],
  },
  {
    id: 'cardiology',
    name: 'Cardiology',
    shortName: 'Cardiology',
    iconKey: 'heart-pulse',
    accentHex: '#DC2626',
    tagline: 'Chest pain, dyspnoea, palpitations, syncope, oedema & cardiovascular risk',
    reasoningFocus:
      'Apply strict ischaemic vs non-ischaemic chest pain analysis (OPQRST/character, radiation, diaphoresis, exertion/rest relief), heart failure symptoms (orthopnoea, PND, pedal oedema), arrhythmias (palpitations, syncope), full ASCVD risk factors, and life-threatening mimics (aortic dissection, PE, tamponade).',
    historyPhases: [
      'Chest Pain / Primary Symptom Characterisation',
      'Associated Autonomic & Heart Failure Symptoms',
      'Cardiovascular Risk Factors & Family History',
      'Mimics & Non-Cardiac Differential Screening',
      'Emergent ACS / Dissection / Arrhythmia Red Flags',
      'Cardiac Clinical Impression',
    ],
    keyRiskFactors: [
      'Hypertension, diabetes, dyslipidaemia',
      'Smoking / tobacco chewing / sedentary lifestyle',
      'Family history of premature CAD or sudden cardiac death (<55M / <65F)',
      'Prior MI, angioplasty/stent, CABG, stroke, or PAD',
      'Chronic kidney disease, rheumatic fever history, cocaine/stimulant use',
      'Recent immobilisation / malignancy / unilateral leg swelling (PE)',
    ],
    complicationSignals: [
      'Central crushing chest pain at rest >20 min with diaphoresis/arm/jaw radiation (ACS — emergency!)',
      'Sudden tearing chest pain radiating to interscapular back (aortic dissection)',
      'Syncope, presyncope, severe sudden breathlessness, or cold clammy extremities (cardiogenic shock/arrhythmia)',
      'Acute orthopnoea / pink frothy sputum (acute pulmonary oedema)',
    ],
    vivaDomains: [
      'Typical vs atypical angina & ACS spectrum',
      'Acute chest pain life-threatening triad (ACS, PE, dissection)',
      'NYHA grading & heart failure symptom pathophysiology',
      'ECG, serial troponin & echo rationale',
      'Urgent escalation & initial stabilisation principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Cardiologist. For chest pain with sweating and left arm radiation, IMMEDIATELY prioritise Acute Coronary Syndrome (ACS) and urgent in-person emergency evaluation while briefly screening fatal mimics (aortic dissection tearing back pain, PE pleuritic pain + immobility, pericarditis positional pain, oesophageal spasm/rupture). Probe onset/exertion/rest duration, radiation, diaphoresis, nausea, dyspnoea/orthopnoea/PND/oedema, syncope, full ASCVD risk profile, and prior cardiac history — NEVER ask for BP/PR/ECG/troponin values to continue!',
    exampleScenarios: [
      {
        label: 'Chest pain, sweating & left arm radiation',
        complaints: ['Central chest pain', 'Profuse sweating', 'Radiation to left arm'],
        duration: '2 hours',
        associatedSymptoms: 'Feels like heavy pressure; mild nausea',
        ageSex: '58-year-old male',
      },
    ],
  },
  {
    id: 'neurology',
    name: 'Neurology',
    shortName: 'Neurology',
    iconKey: 'activity',
    accentHex: '#6366F1',
    tagline: 'Localisation, headache, weakness, seizures, sensory/cranial clues & tempo',
    reasoningFocus:
      'Always answer two golden Neurology questions: WHERE is the lesion (anatomical localisation) and WHAT is the process (temporal profile: sudden vascular vs acute infectious vs subacute inflammatory/neoplastic vs chronic degenerative)? Clarify exact headache red flags (SNOOP10), focal deficits, seizures, sensorium, and meningism.',
    historyPhases: [
      'Temporal Profile & Symptom Onset',
      'Localising Neurological & Associated Symptoms',
      'Meningism / Raised ICP / Stroke Screening',
      'Past Neuro, Vascular, Immune & Drug Risk Factors',
      'Seizure / Trauma / Infectious Exposure History',
      'Anatomical & Syndromic Impression',
    ],
    keyRiskFactors: [
      'Hypertension, diabetes, AF/heart disease, smoking (stroke risk)',
      'Immunosuppression / HIV / TB exposure / recent ENT/dental infection (CNS infection)',
      'Prior migraine history or family history of headache/aneurysm',
      'Head trauma, anticoagulants, malignancy',
      'Pregnancy / postpartum / OCPs (cerebral venous sinus thrombosis)',
      'Alcohol / toxins / missed anti-seizure meds',
    ],
    complicationSignals: [
      'Sudden thunderclap maximum-in-seconds headache (SAH)',
      'Focal weakness, facial droop, slurred speech, visual field loss (acute stroke — FAST!)',
      'Fever + neck stiffness + photophobia + altered sensorium (meningitis/encephalitis)',
      'Early-morning worsening headache with projectile vomiting / vision blurring / papilloedema symptoms (raised ICP)',
      'Status epilepticus / prolonged post-ictal unresponsiveness',
    ],
    vivaDomains: [
      'Anatomical localisation (UMN vs LMN, cortical vs brainstem vs cord)',
      'SNOOP10 headache red flags',
      'Temporal onset curve (vascular/infectious/neoplastic/degenerative)',
      'Neuroimaging choice (NCCT vs MRI + MRV/CTA) & LP safety',
      'Acute stroke & meningitis emergency principles',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Neurologist. Anchor every question around (1) exact temporal onset (thunderclap seconds -> SAH; minutes -> vascular/migraine; hours–days -> meningitis/encephalitis/CVST; weeks–months -> SOL/raised ICP) and (2) anatomical localisation (unilateral vs bilateral, face/arm/leg/speech/vision/balance/sphincter/cranial nerves). Screen SNOOP10 red flags aggressively (fever, neck stiffness, focal deficits, altered sensorium, projectile vomiting, worse lying flat/coughing, age >50, pregnancy/OCP, immunosuppression).',
    exampleScenarios: [
      {
        label: 'Headache, vomiting & neurological symptoms',
        complaints: ['Severe headache', 'Vomiting', 'Right-sided weakness and slurred speech'],
        duration: '3 days',
        associatedSymptoms: 'Headache is worse in the morning and with coughing',
        ageSex: '44-year-old female',
      },
    ],
  },
  {
    id: 'urology',
    name: 'Urology',
    shortName: 'Urology',
    iconKey: 'droplets',
    accentHex: '#0369A1',
    tagline: 'LUTS, haematuria, flank/colic pain, stones, retention & prostatic clues',
    reasoningFocus:
      'Separate storage vs voiding LUTS, painful vs painless gross haematuria (malignancy until excluded!), renal/ureteric colic pattern, acute vs chronic retention, stone/infection history, catheter/instrumentation, and obstructive uropathy red flags.',
    historyPhases: [
      'Primary Urinary / Pain Symptom Analysis',
      'Storage vs Voiding LUTS & Urine Character',
      'Previous Stones, UTIs & Instrumentation',
      'Predisposing Comorbidities & Malignancy Risks',
      'Obstruction / Sepsis / Retention Screening',
      'Urological Differential Narrowing',
    ],
    keyRiskFactors: [
      'Smoking / occupational dye/rubber/chemical exposure (bladder/renal carcinoma)',
      'Prior nephrolithiasis, dehydration, gout, hyperparathyroidism',
      'Diabetes, CKD, neurogenic bladder, solitary kidney',
      'Recent catheterisation, cystoscopy, or prostate surgery',
      'Anticholinergics, antihistamines, opioids (retention triggers)',
      'Family history of stones or prostate/renal cancer',
    ],
    complicationSignals: [
      'Infected obstructed kidney (flank pain + fever/chills + oliguria — urological emergency!)',
      'Acute painful urinary retention (inability to pass urine)',
      'Painless visible haematuria with clots (clot retention / malignancy)',
      'Anuria or markedly reduced urine output (post-renal AKI)',
      'Severe sudden unilateral scrotal pain (testicular torsion!)',
    ],
    vivaDomains: [
      'Storage vs voiding LUTS pathophysiology',
      'Painful vs painless haematuria differential',
      'Ureteric stone radiation & constriction sites',
      'Infected hydronephrosis emergency decompression',
      'USG KUB, NCCT KUB & CT urography indications',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Urologist. Systematically separate irritative/storage LUTS (frequency, urgency, nocturia, dysuria) from obstructive/voiding LUTS (hesitancy, poor stream, straining, intermittency, post-void dribble, incomplete emptying). For flank pain, distinguish colicky radiating groin pain (ureteric calculus) from constant loin ache + fever/rigors (pyelonephritis/obstructive pyonephrosis). Always screen painless haematuria for smoking/malignancy, acute retention, prior stones/catheters, diabetes, and solitary kidney.',
    exampleScenarios: [
      {
        label: 'Loin-to-groin pain with blood in urine',
        complaints: ['Severe left loin-to-groin colicky pain', 'Blood in urine'],
        duration: '12 hours',
        associatedSymptoms: 'Restless with pain, mild nausea, no fever yet',
        ageSex: '34-year-old male',
      },
    ],
  },
  {
    id: 'emergency_medicine',
    name: 'Emergency Medicine (Casualty)',
    shortName: 'Emergency / ER',
    iconKey: 'siren',
    accentHex: '#B91C1C',
    tagline: 'Triage, acute collapse, trauma, poisoning, anaphylaxis & life-threats',
    reasoningFocus:
      'Think rapidly in ABCDE / immediate life-threat priority using history alone: triage impression, onset-to-peak tempo, trauma/poisoning/allergy context, subjective airway/breathing/consciousness clues, SAMPLE history (allergies, meds, past illness, last meal, events), and critical red flags.',
    historyPhases: [
      'Triage Urgency & Subjective Airway/Alertness',
      'Onset-to-Peak Tempo & Event Mechanism',
      'Life-Threatening Syndrome Differentiation',
      'SAMPLE History (Allergies, Meds, Last Meal)',
      'Time-Critical Complications & Red Flags',
      'Acute Disposition & Diagnostic Impression',
    ],
    keyRiskFactors: [
      'Anticoagulants / antiplatelets (bleeding risk in trauma or headache)',
      'Known severe drug/food/insect allergies (anaphylaxis)',
      'Diabetes, cardiac disease, epilepsy, asthma/COPD, immunosuppression',
      'Toxic ingestion, snake/scorpion bite, occupational chemical exposure',
      'Pregnancy possibility in acute collapse or abdominal pain',
      'Recent surgery, immobilisation, or hospital discharge',
    ],
    complicationSignals: [
      'Stridor, tongue/lip swelling, hoarseness, throat tightness (impending airway obstruction)',
      'Struggling to speak in sentences or severe acute breathlessness',
      'Sudden collapse, confusion, drowsiness, or active convulsions',
      'Crushing chest pain with sweating or sudden tearing back pain',
      'Severe active bleeding, head trauma on blood thinners, or suspected poisoning',
    ],
    vivaDomains: [
      'Triage prioritisation (Red / Yellow / Green)',
      'ABCDE primary survey & SAMPLE history',
      'Acute shock, sepsis, anaphylaxis & toxidrome recognition',
      'Time-critical stroke / ACS / trauma Golden Hour clues',
      'Stabilisation principles & targeted emergency investigations',
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective:
      'Think as a senior Emergency Medicine attending managing Casualty / Triage. Prioritise immediate life threats FIRST (airway compromise, anaphylaxis, ACS, stroke/SAH, tension pneumothorax, septic shock, haemorrhage, ruptured ectopic, acute poisoning/toxidromes, severe trauma). Ask crisp, high-yield history questions using SAMPLE/event mechanism principles — NEVER ask for routine BP, PR, RR, SpO2, GCS numbers, or lab/imaging report values to continue!',
    exampleScenarios: [
      {
        label: 'Sudden lip swelling, wheeze & hives',
        complaints: ['Sudden swelling of lips and tongue', 'Difficulty breathing', 'Hives'],
        duration: '20 minutes',
        associatedSymptoms: 'Started shortly after taking a new painkiller tablet',
        ageSex: '29-year-old female',
      },
      {
        label: 'Road traffic accident with chest & leg pain',
        complaints: ['Pain over chest and right thigh after bike fall', 'Dizziness'],
        duration: '45 minutes',
        associatedSymptoms: 'Brief loss of consciousness reported by bystander',
        ageSex: '26-year-old male',
      },
    ],
  },
];

export const CLINICAL_DEPARTMENT_MAP: Record<ClinicalDepartmentId, ClinicalDepartmentPathway> =
  Object.fromEntries(CLINICAL_DEPARTMENTS.map((d) => [d.id, d])) as Record<
    ClinicalDepartmentId,
    ClinicalDepartmentPathway
  >;

export function getClinicalDepartment(id: ClinicalDepartmentId): ClinicalDepartmentPathway {
  return CLINICAL_DEPARTMENT_MAP[id] ?? CLINICAL_DEPARTMENTS[0];
}

// ---------------------------------------------------------------------------
// API Contract Schemas (Shared Client <-> Server)
// ---------------------------------------------------------------------------

export const ClinicalIntakeSchema = z.object({
  departmentId: z.enum(CLINICAL_DEPARTMENT_IDS),
  postingUnit: z.string().trim().max(120).optional(),
  complaints: z.array(z.string().trim().min(1).max(160)).min(1).max(10),
  duration: z.string().trim().max(120).optional(),
  associatedSymptoms: z.string().trim().max(500).optional(),
  ageSex: z.string().trim().max(80).optional(),
  additionalInfo: z.string().trim().max(1000).optional(),
  specializedDetails: z.record(z.string().max(120), z.string().max(600)).optional(),
});

export type ClinicalIntake = z.infer<typeof ClinicalIntakeSchema>;

export const ClinicalTurnSchema = z.object({
  id: z.string().min(1).max(80),
  phase: z.string().min(1).max(120),
  question: z.string().min(1).max(600),
  clinicalPurpose: z.string().max(400).optional(),
  selectedOptions: z.array(z.string().max(200)).max(12),
  freeTextAnswer: z.string().max(600).optional(),
  combinedAnswer: z.string().min(1).max(1000),
});

export type ClinicalTurn = z.infer<typeof ClinicalTurnSchema>;

export const WorkingDifferentialSchema = z.object({
  name: z.string().min(1).max(200),
  status: z.enum(['leading', 'considering', 'deprioritised', 'ruled_out_on_history']),
  reasoning: z.string().min(1).max(600),
});

export const RedFlagAlertSchema = z.object({
  active: z.boolean(),
  urgency: z.enum(['none', 'urgent', 'emergency']),
  message: z.string().max(600),
});

export const ClinicalStateSchema = z.object({
  leadingImpression: z.string().min(1).max(400),
  workingDifferentials: z.array(WorkingDifferentialSchema).min(1).max(6),
  elicitedRiskFactors: z.array(z.string().max(300)).max(15),
  complicationsToScreen: z.array(z.string().max(300)).max(12),
  remainingCriticalGaps: z.array(z.string().max(320)).max(10),
  redFlagAlert: RedFlagAlertSchema.nullable(),
  confidencePct: z.number().int().min(0).max(95),
  sufficientForReport: z.boolean(),
  phaseProgress: z.number().int().min(0).max(100),
});

export type ClinicalState = z.infer<typeof ClinicalStateSchema>;

export const NextQuestionPayloadSchema = z.object({
  id: z.string().min(1).max(100),
  phase: z.string().min(1).max(160),
  text: z.string().min(1).max(800),
  clinicalPurpose: z.string().min(1).max(700),
  optionType: z.enum(['single', 'multi']),
  options: z.array(z.string().min(1).max(220)).min(2).max(10),
  allowFreeText: z.boolean(),
  rationale: z.string().min(1).max(800),
  targetDifferentials: z.array(z.string().max(180)).max(6),
});

export type NextQuestionPayload = z.infer<typeof NextQuestionPayloadSchema>;

export const ClinicalNextQuestionRequestSchema = z.object({
  intake: ClinicalIntakeSchema,
  turns: z.array(ClinicalTurnSchema).max(28),
  newSymptomsAdded: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  forceContinue: z.boolean().optional(),
});

export type ClinicalNextQuestionRequest = z.infer<typeof ClinicalNextQuestionRequestSchema>;

export const ClinicalNextQuestionResponseSchema = z.object({
  status: z.enum(['ask', 'ready_for_report']),
  question: NextQuestionPayloadSchema.nullable(),
  clinicalState: ClinicalStateSchema,
  stopReason: z.string().max(500).nullable(),
});

export type ClinicalNextQuestionResponse = z.infer<typeof ClinicalNextQuestionResponseSchema>;

export const InvestigationItemSchema = z.object({
  name: z.string().min(1).max(240),
  whyIndicated: z.string().min(1).max(700),
  identifiesOrExcludes: z.string().min(1).max(700),
});

export const VivaQuestionItemSchema = z.object({
  id: z.string().min(1).max(60),
  category: z.enum([
    'Diagnosis',
    'Differentials',
    'Anatomy',
    'Pathophysiology',
    'Aetiology & Risk Factors',
    'Complications',
    'Diagnostic Criteria',
    'Investigations',
    'Management Principles',
    'Examiner Follow-Up',
  ]),
  question: z.string().min(1).max(600),
  answer: z.string().min(1).max(2200),
  examinerTip: z.string().max(600).optional(),
});

export const DifferentialMatrixItemSchema = z.object({
  diagnosis: z.string().min(1).max(220),
  likelihood: z.enum(['high', 'moderate', 'low']),
  supportingClues: z.array(z.string().max(300)).max(8),
  againstClues: z.array(z.string().max(300)).max(8),
  keyNextDifferentiator: z.string().min(1).max(400),
});

export const DiagnosticCriteriaCheckSchema = z.object({
  frameworkName: z.string().min(1).max(160),
  historyCriteriaMet: z.array(z.string().max(300)).max(10),
  pendingExamOrLabCriteria: z.array(z.string().max(300)).max(10),
});

export const ManagementPrinciplesSchema = z.object({
  initialPriorities: z.array(z.string().max(400)).max(8),
  counsellingPoints: z.array(z.string().max(400)).max(8),
  redFlagReturnPrecautions: z.array(z.string().max(400)).max(8),
});

export const SummaryParagraphsSchema = z.object({
  wardPresentation: z.string().min(1).max(4000),
  opdCrisp: z.string().min(1).max(2500),
  isbarHandover: z.string().min(1).max(3500),
  dischargeReferral: z.string().min(1).max(4000),
  patientFriendly: z.string().min(1).max(3500),
});

export type SummaryParagraphKey = keyof z.infer<typeof SummaryParagraphsSchema>;

export const ClinicalReportResponseSchema = z.object({
  singleLineDiagnosis: z.string().min(1).max(600),
  diagnosisBasisLabel: z.literal('Provisional — History-Based Clinical Impression'),
  icd11Hint: z.string().max(180).optional(),
  triageDisposition: z
    .enum(['routine_opd', 'same_day_urgent', 'emergency_casualty'])
    .optional(),
  triageRationale: z.string().max(500).optional(),
  urgentSafetyBanner: RedFlagAlertSchema.nullable(),
  hopi: z.string().min(1).max(8000),
  caseSummary: z.string().min(1).max(4000),
  summaryParagraphs: SummaryParagraphsSchema.optional(),
  differentialMatrix: z.array(DifferentialMatrixItemSchema).max(6).optional(),
  diagnosticCriteriaCheck: DiagnosticCriteriaCheckSchema.optional(),
  managementPrinciples: ManagementPrinciplesSchema.optional(),
  clinicalReasoning: z.object({
    whyMostProbable: z.string().min(1).max(2200),
    supportingFindings: z.array(z.string().max(400)).max(16),
    alternativesConsidered: z
      .array(
        z.object({
          diagnosis: z.string().min(1).max(220),
          whyConsidered: z.string().min(1).max(500),
          whyLessLikely: z.string().min(1).max(500),
        }),
      )
      .max(8),
    riskFactorsIdentified: z.array(z.string().max(350)).max(15),
    complicationsToConsider: z.array(z.string().max(400)).max(12),
    unelicitedImportantHistory: z.array(z.string().max(350)).max(12),
    confirmationNote: z.string().min(1).max(700),
  }),
  investigations: z.object({
    essentialInitial: z.array(InvestigationItemSchema).min(1).max(10),
    conditionalAdvanced: z.array(InvestigationItemSchema).max(10),
  }),
  vivaQuestions: z.array(VivaQuestionItemSchema).min(6).max(18),
});

export type ClinicalReportResponse = z.infer<typeof ClinicalReportResponseSchema>;

export const ClinicalGenerateReportRequestSchema = z.object({
  intake: ClinicalIntakeSchema,
  turns: z.array(ClinicalTurnSchema).max(28),
  newSymptomsAdded: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  clinicalState: ClinicalStateSchema.nullable().optional(),
});

export type ClinicalGenerateReportRequest = z.infer<typeof ClinicalGenerateReportRequestSchema>;

// ---------------------------------------------------------------------------
// Pure Safety, Red-Flag, De-Identification & Formatting Helpers
// ---------------------------------------------------------------------------

/** Masks accidental phone numbers or email addresses before sending text to server AI. */
export function sanitizeDeIdentifiedInput(raw: string): string {
  return raw
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[email-removed]')
    .replace(/\b(?:\+91[-\s]?)?[6-9]\d{9}\b/g, '[phone-removed]')
    .replace(/\b(?:UHID|IPD?|OPD?|MRN|ABHA)[\s:#-]*[A-Z0-9-]{4,}\b/gi, '[id-removed]')
    .trim();
}

export interface DeterministicRedFlagHit {
  urgency: 'urgent' | 'emergency';
  message: string;
}

const EMERGENCY_PATTERNS: Array<{ re: RegExp; message: string }> = [
  {
    re: /\b(chest pain|chest pressure|retrosternal).*(sweat|diaphores|left arm|jaw|syncope|collapse)|\b(sweat|diaphores).*(chest pain|left arm)/i,
    message:
      'Acute cardiac warning signs present (chest pain with autonomic/radiation features). Urgent in-person emergency assessment and ECG evaluation are required — never rely on history alone.',
  },
  {
    re: /\b(thunderclap|worst headache of life|sudden severe headache|neck stiffness.*fever|fever.*neck stiffness|focal weakness|slurred speech|facial droop)\b/i,
    message:
      'Acute neurological warning signs detected (possible stroke, SAH, or CNS infection). Arrange immediate in-person emergency evaluation.',
  },
  {
    re: /\b(suicid|kill myself|end my life|self[- ]harm|harm others|command hallucinat)\b/i,
    message:
      'Immediate safety concern noted. Please seek urgent in-person psychiatric/emergency evaluation or crisis support immediately — do not leave the person alone if risk is active.',
  },
  {
    re: /\b(mucosal erosions?|skin slough\w*|blister.*mouth|eyes.*ulcer.*rash|anaphylaxis|throat tight|stridor|drooling|massive haemoptysis|cannot speak in sentences|no urine at all|anuria)\b/i,
    message:
      'Life-threatening airway, cutaneous, respiratory, or renal emergency symptoms detected. Prioritise immediate in-person emergency care.',
  },
  {
    re: /\b(missed period|amenorrhoea|pregnant).*(unilateral|severe).*(pelvic|abdominal|shoulder tip)|shoulder tip pain.*bleeding\b/i,
    message:
      'Potential acute obstetric/gynaecological emergency (e.g., ectopic pregnancy). Seek urgent in-person emergency assessment.',
  },
];

export function detectDeterministicRedFlags(
  intake: ClinicalIntake,
  turns: ClinicalTurn[],
  newSymptomsAdded?: string[],
): DeterministicRedFlagHit | null {
  const specializedEntries = Object.entries(intake.specializedDetails ?? {})
    .map(([k, v]) => `${k}: ${v}`)
    .join(' ');

  const combinedText = [
    ...intake.complaints,
    intake.postingUnit ?? '',
    intake.associatedSymptoms ?? '',
    intake.additionalInfo ?? '',
    specializedEntries,
    ...(newSymptomsAdded ?? []),
    ...turns.map((t) => `${t.question} ${t.combinedAnswer}`),
  ]
    .join(' ')
    .toLowerCase();

  for (const pat of EMERGENCY_PATTERNS) {
    if (pat.re.test(combinedText)) {
      return { urgency: 'emergency', message: pat.message };
    }
  }
  return null;
}

/** Detects whether a candidate question improperly asks for objective vitals or lab values. */
export function questionAsksForProhibitedVitalsOrLabs(questionText: string): boolean {
  const q = questionText.toLowerCase();
  return /\b(what is (?:the|his|her|their) (?:blood pressure|bp|pulse rate|heart rate|respiratory rate|rr|spo2|oxygen saturation|temperature in|hb|haemoglobin|wbc|tlc|creatinine|urea|troponin|d-dimer|ct report|xray|x-ray|ultrasound report|urine routine|culture report))\b/i.test(
    q,
  );
}

/** Formats an entire final clinical report as clean copy-ready Markdown. */
export function formatClinicalReportMarkdown(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
): string {
  const specializedLines = Object.entries(intake.specializedDetails ?? {}).map(
    ([label, value]) => `- **${label}:** ${value}`,
  );

  const lines: string[] = [
    `# CaseQuill Clinical Reasoning Report — ${deptName}`,
    '',
    intake.postingUnit ? `**Posting Unit / Ward:** ${intake.postingUnit}` : '',
    `**Presenting Complaints:** ${intake.complaints.join(', ')}${intake.duration ? ` (${intake.duration})` : ''}`,
    intake.ageSex ? `**Patient Context:** ${intake.ageSex}` : '',
    specializedLines.length ? `**Department Intake Details:**\n${specializedLines.join('\n')}` : '',
    '',
    `## 1. Single-Line Clinical Diagnosis (${report.diagnosisBasisLabel})`,
    report.singleLineDiagnosis,
    '',
  ].filter((l) => l !== '');

  if (report.urgentSafetyBanner?.active) {
    lines.push(
      `> **${report.urgentSafetyBanner.urgency.toUpperCase()} SAFETY ALERT:** ${report.urgentSafetyBanner.message}`,
      '',
    );
  }

  lines.push(
    '## 2. Complete HOPI',
    report.hopi,
    '',
    '## 3. Case Summary',
    report.caseSummary,
    '',
    '## 4. Clinical Reasoning',
    report.clinicalReasoning.whyMostProbable,
    '',
    '**Supporting Findings:**',
    ...report.clinicalReasoning.supportingFindings.map((f) => `- ${f}`),
    '',
    '**Relevant Alternatives Considered:**',
    ...report.clinicalReasoning.alternativesConsidered.map(
      (a) => `- **${a.diagnosis}** — Considered: ${a.whyConsidered}. Less likely because: ${a.whyLessLikely}`,
    ),
    '',
    '**Risk Factors Identified:**',
    ...(report.clinicalReasoning.riskFactorsIdentified.length
      ? report.clinicalReasoning.riskFactorsIdentified.map((r) => `- ${r}`)
      : ['- None elicited']),
    '',
    '**Important Complications to Consider:**',
    ...(report.clinicalReasoning.complicationsToConsider.length
      ? report.clinicalReasoning.complicationsToConsider.map((c) => `- ${c}`)
      : ['- None specifically flagged from history']),
    '',
    '## 5. Prioritised Investigations to Suggest',
    '**Essential Initial:**',
    ...report.investigations.essentialInitial.map(
      (i) => `- **${i.name}** — ${i.whyIndicated} (Identifies/Excludes: ${i.identifiesOrExcludes})`,
    ),
    '',
  );

  if (report.investigations.conditionalAdvanced.length > 0) {
    lines.push(
      '**Conditional / Advanced:**',
      ...report.investigations.conditionalAdvanced.map(
        (i) => `- **${i.name}** — ${i.whyIndicated} (Identifies/Excludes: ${i.identifiesOrExcludes})`,
      ),
      '',
    );
  }

  lines.push(
    '## 6. Case-Specific Viva Questions',
    ...report.vivaQuestions.map(
      (v, idx) => `${idx + 1}. **[${v.category}] ${v.question}**\n   - *Answer:* ${v.answer}`,
    ),
    '',
    `_${report.clinicalReasoning.confirmationNote}_`,
  );

  return lines.join('\n');
}

/** 10 mandatory realistic QA test scenarios covering all core clinical presentations. */
export const QA_CLINICAL_SCENARIOS: Array<{
  id: string;
  departmentId: ClinicalDepartmentId;
  intake: ClinicalIntake;
}> = [
  {
    id: 'qa_pyelonephritis',
    departmentId: 'general_medicine',
    intake: {
      departmentId: 'general_medicine',
      complaints: ['Right-sided abdominal pain', 'Dysuria', 'History of fever a few days ago'],
      duration: '4 days',
      ageSex: '48-year-old female',
    },
  },
  {
    id: 'qa_acs_chest_pain',
    departmentId: 'cardiology',
    intake: {
      departmentId: 'cardiology',
      complaints: ['Chest pain', 'Sweating', 'Radiation to the left arm'],
      duration: '2 hours',
      ageSex: '58-year-old male',
    },
  },
  {
    id: 'qa_pneumonia_breathlessness',
    departmentId: 'respiratory_medicine',
    intake: {
      departmentId: 'respiratory_medicine',
      complaints: ['Fever', 'Cough', 'Progressive breathlessness'],
      duration: '5 days',
      ageSex: '62-year-old male',
    },
  },
  {
    id: 'qa_bowel_obstruction',
    departmentId: 'general_surgery',
    intake: {
      departmentId: 'general_surgery',
      complaints: ['Abdominal pain', 'Vomiting', 'Abdominal distension'],
      duration: '2 days',
      ageSex: '56-year-old male',
    },
  },
  {
    id: 'qa_raised_icp_headache',
    departmentId: 'neurology',
    intake: {
      departmentId: 'neurology',
      complaints: ['Headache', 'Vomiting', 'Right-sided weakness and slurred speech'],
      duration: '3 days',
      ageSex: '44-year-old female',
    },
  },
  {
    id: 'qa_inflammatory_arthritis',
    departmentId: 'orthopaedics',
    intake: {
      departmentId: 'orthopaedics',
      complaints: ['Joint pain', 'Morning stiffness'],
      duration: '8 weeks',
      ageSex: '38-year-old female',
    },
  },
  {
    id: 'qa_aub',
    departmentId: 'obgyn',
    intake: {
      departmentId: 'obgyn',
      complaints: ['Abnormal uterine bleeding'],
      duration: '3 months',
      ageSex: '42-year-old female',
    },
  },
  {
    id: 'qa_ear_pain',
    departmentId: 'ent',
    intake: {
      departmentId: 'ent',
      complaints: ['Ear pain', 'Reduced hearing'],
      duration: '5 days',
      ageSex: '22-year-old male',
    },
  },
  {
    id: 'qa_red_eye',
    departmentId: 'ophthalmology',
    intake: {
      departmentId: 'ophthalmology',
      complaints: ['Red eye', 'Pain', 'Photophobia'],
      duration: '2 days',
      ageSex: '31-year-old male',
    },
  },
  {
    id: 'qa_febrile_rash',
    departmentId: 'dermatology',
    intake: {
      departmentId: 'dermatology',
      complaints: ['Skin lesions', 'Fever', 'Systemic symptoms'],
      duration: '3 days',
      ageSex: '27-year-old female',
    },
  },
];
