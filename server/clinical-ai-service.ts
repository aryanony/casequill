/**
 * Server-Side Gemini Clinical History-Taking & Diagnostic Reasoning Router.
 *
 * Uses `@google/genai` Interactions API (`ai.interactions.create`) with `gemini-helium`
 * and strict JSON schemas (`response_format`). Runs strictly server-side — API key
 * is read only from `process.env.GEMINI_API_KEY`.
 *
 * Endpoints:
 * - GET  /api/clinical/status
 * - POST /api/clinical/next-question
 * - POST /api/clinical/generate-report
 */

import express, { type Request, type Response, type Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  ClinicalGenerateReportRequestSchema,
  ClinicalNextQuestionRequestSchema,
  ClinicalNextQuestionResponseSchema,
  ClinicalReportResponseSchema,
  detectDeterministicRedFlags,
  getClinicalDepartment,
  sanitizeDeIdentifiedInput,
  type ClinicalDepartmentPathway,
  type ClinicalIntake,
  type ClinicalNextQuestionResponse,
  type ClinicalReportResponse,
  type ClinicalTurn,
} from '@casequill/config';

const CLINICAL_MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) return null;
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

const NEXT_QUESTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    status: {
      type: 'string',
      enum: ['ask', 'ready_for_report'],
      description:
        'Use "ask" while discriminating history, key risk factors, or complication screening remain incomplete. Use "ready_for_report" once sufficient history has been gathered to form a focused provisional clinical diagnosis.',
    },
    stopReason: {
      type: ['string', 'null'],
      description: 'Concise reason why questioning is complete (when status is ready_for_report), else null.',
    },
    question: {
      type: ['object', 'null'],
      properties: {
        id: { type: 'string' },
        phase: { type: 'string' },
        text: { type: 'string' },
        clinicalPurpose: { type: 'string' },
        optionType: { type: 'string', enum: ['single', 'multi'] },
        options: { type: 'array', items: { type: 'string' } },
        allowFreeText: { type: 'boolean' },
        rationale: { type: 'string' },
        targetDifferentials: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'id',
        'phase',
        'text',
        'clinicalPurpose',
        'optionType',
        'options',
        'allowFreeText',
        'rationale',
        'targetDifferentials',
      ],
    },
    clinicalState: {
      type: 'object',
      properties: {
        leadingImpression: { type: 'string' },
        workingDifferentials: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              status: {
                type: 'string',
                enum: ['leading', 'considering', 'deprioritised', 'ruled_out_on_history'],
              },
              reasoning: { type: 'string' },
            },
            required: ['name', 'status', 'reasoning'],
          },
        },
        elicitedRiskFactors: { type: 'array', items: { type: 'string' } },
        complicationsToScreen: { type: 'array', items: { type: 'string' } },
        remainingCriticalGaps: { type: 'array', items: { type: 'string' } },
        redFlagAlert: {
          type: ['object', 'null'],
          properties: {
            active: { type: 'boolean' },
            urgency: { type: 'string', enum: ['none', 'urgent', 'emergency'] },
            message: { type: 'string' },
          },
          required: ['active', 'urgency', 'message'],
        },
        confidencePct: { type: 'integer' },
        sufficientForReport: { type: 'boolean' },
        phaseProgress: { type: 'integer' },
      },
      required: [
        'leadingImpression',
        'workingDifferentials',
        'elicitedRiskFactors',
        'complicationsToScreen',
        'remainingCriticalGaps',
        'redFlagAlert',
        'confidencePct',
        'sufficientForReport',
        'phaseProgress',
      ],
    },
  },
  required: ['status', 'stopReason', 'question', 'clinicalState'],
};

const FINAL_REPORT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    singleLineDiagnosis: { type: 'string' },
    diagnosisBasisLabel: {
      type: 'string',
      enum: ['Provisional — History-Based Clinical Impression'],
    },
    icd11Hint: {
      type: 'string',
      description: 'Brief educational WHO ICD-11 syndromic code/category hint (e.g. "GB51 — Acute pyelonephritis (reference hint)"). Never claim confirmed coding.',
    },
    triageDisposition: {
      type: 'string',
      enum: ['routine_opd', 'same_day_urgent', 'emergency_casualty'],
    },
    triageRationale: { type: 'string' },
    urgentSafetyBanner: {
      type: ['object', 'null'],
      properties: {
        active: { type: 'boolean' },
        urgency: { type: 'string', enum: ['none', 'urgent', 'emergency'] },
        message: { type: 'string' },
      },
      required: ['active', 'urgency', 'message'],
    },
    hopi: { type: 'string' },
    caseSummary: { type: 'string' },
    summaryParagraphs: {
      type: 'object',
      properties: {
        wardPresentation: { type: 'string' },
        opdCrisp: { type: 'string' },
        isbarHandover: { type: 'string' },
        dischargeReferral: { type: 'string' },
        patientFriendly: { type: 'string' },
      },
      required: [
        'wardPresentation',
        'opdCrisp',
        'isbarHandover',
        'dischargeReferral',
        'patientFriendly',
      ],
    },
    differentialMatrix: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          diagnosis: { type: 'string' },
          likelihood: { type: 'string', enum: ['high', 'moderate', 'low'] },
          supportingClues: { type: 'array', items: { type: 'string' } },
          againstClues: { type: 'array', items: { type: 'string' } },
          keyNextDifferentiator: { type: 'string' },
        },
        required: [
          'diagnosis',
          'likelihood',
          'supportingClues',
          'againstClues',
          'keyNextDifferentiator',
        ],
      },
    },
    diagnosticCriteriaCheck: {
      type: 'object',
      properties: {
        frameworkName: { type: 'string' },
        historyCriteriaMet: { type: 'array', items: { type: 'string' } },
        pendingExamOrLabCriteria: { type: 'array', items: { type: 'string' } },
      },
      required: ['frameworkName', 'historyCriteriaMet', 'pendingExamOrLabCriteria'],
    },
    managementPrinciples: {
      type: 'object',
      properties: {
        initialPriorities: { type: 'array', items: { type: 'string' } },
        counsellingPoints: { type: 'array', items: { type: 'string' } },
        redFlagReturnPrecautions: { type: 'array', items: { type: 'string' } },
      },
      required: ['initialPriorities', 'counsellingPoints', 'redFlagReturnPrecautions'],
    },
    clinicalReasoning: {
      type: 'object',
      properties: {
        whyMostProbable: { type: 'string' },
        supportingFindings: { type: 'array', items: { type: 'string' } },
        alternativesConsidered: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              diagnosis: { type: 'string' },
              whyConsidered: { type: 'string' },
              whyLessLikely: { type: 'string' },
            },
            required: ['diagnosis', 'whyConsidered', 'whyLessLikely'],
          },
        },
        riskFactorsIdentified: { type: 'array', items: { type: 'string' } },
        complicationsToConsider: { type: 'array', items: { type: 'string' } },
        unelicitedImportantHistory: { type: 'array', items: { type: 'string' } },
        confirmationNote: { type: 'string' },
      },
      required: [
        'whyMostProbable',
        'supportingFindings',
        'alternativesConsidered',
        'riskFactorsIdentified',
        'complicationsToConsider',
        'unelicitedImportantHistory',
        'confirmationNote',
      ],
    },
    investigations: {
      type: 'object',
      properties: {
        essentialInitial: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              whyIndicated: { type: 'string' },
              identifiesOrExcludes: { type: 'string' },
            },
            required: ['name', 'whyIndicated', 'identifiesOrExcludes'],
          },
        },
        conditionalAdvanced: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              whyIndicated: { type: 'string' },
              identifiesOrExcludes: { type: 'string' },
            },
            required: ['name', 'whyIndicated', 'identifiesOrExcludes'],
          },
        },
      },
      required: ['essentialInitial', 'conditionalAdvanced'],
    },
    vivaQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          category: {
            type: 'string',
            enum: [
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
            ],
          },
          question: { type: 'string' },
          answer: { type: 'string' },
          examinerTip: { type: 'string' },
        },
        required: ['id', 'category', 'question', 'answer'],
      },
    },
  },
  required: [
    'singleLineDiagnosis',
    'diagnosisBasisLabel',
    'icd11Hint',
    'triageDisposition',
    'triageRationale',
    'urgentSafetyBanner',
    'hopi',
    'caseSummary',
    'summaryParagraphs',
    'differentialMatrix',
    'diagnosticCriteriaCheck',
    'managementPrinciples',
    'clinicalReasoning',
    'investigations',
    'vivaQuestions',
  ],
};

function sanitizeIntake(intake: ClinicalIntake): ClinicalIntake {
  const cleanSpecialized: Record<string, string> = {};
  if (intake.specializedDetails) {
    for (const [key, val] of Object.entries(intake.specializedDetails)) {
      const ck = sanitizeDeIdentifiedInput(key);
      const cv = sanitizeDeIdentifiedInput(val);
      if (ck && cv) cleanSpecialized[ck] = cv;
    }
  }
  return {
    departmentId: intake.departmentId,
    postingUnit: intake.postingUnit ? sanitizeDeIdentifiedInput(intake.postingUnit) : undefined,
    complaints: intake.complaints.map(sanitizeDeIdentifiedInput).filter(Boolean),
    duration: intake.duration ? sanitizeDeIdentifiedInput(intake.duration) : undefined,
    associatedSymptoms: intake.associatedSymptoms
      ? sanitizeDeIdentifiedInput(intake.associatedSymptoms)
      : undefined,
    ageSex: intake.ageSex ? sanitizeDeIdentifiedInput(intake.ageSex) : undefined,
    additionalInfo: intake.additionalInfo
      ? sanitizeDeIdentifiedInput(intake.additionalInfo)
      : undefined,
    specializedDetails: Object.keys(cleanSpecialized).length ? cleanSpecialized : undefined,
  };
}

function sanitizeTurns(turns: ClinicalTurn[]): ClinicalTurn[] {
  return turns.map((t) => ({
    ...t,
    question: sanitizeDeIdentifiedInput(t.question),
    combinedAnswer: sanitizeDeIdentifiedInput(t.combinedAnswer),
    freeTextAnswer: t.freeTextAnswer ? sanitizeDeIdentifiedInput(t.freeTextAnswer) : undefined,
  }));
}

function formatHistoryContext(
  dept: ClinicalDepartmentPathway,
  intake: ClinicalIntake,
  turns: ClinicalTurn[],
  newSymptomsAdded?: string[],
): string {
  const specializedLines = Object.entries(intake.specializedDetails ?? {}).map(
    ([label, value]) => `  - ${label}: ${value}`,
  );
  const lines: string[] = [
    `SELECTED DEPARTMENT: ${dept.name}`,
    intake.postingUnit ? `POSTING UNIT / WARD: ${intake.postingUnit}` : '',
    `PATIENT CONTEXT (age/sex if given): ${intake.ageSex || 'Not provided'}`,
    `PRESENTING COMPLAINTS (analyse ALL together as a single clinical syndrome): ${intake.complaints.join('; ')}`,
    `DURATION: ${intake.duration || 'Not provided'}`,
    intake.associatedSymptoms ? `ASSOCIATED SYMPTOMS ALREADY NOTED: ${intake.associatedSymptoms}` : '',
    specializedLines.length
      ? `DEPARTMENT-SPECIFIC INTAKE DETAILS ALREADY RECORDED (do NOT re-ask these):\n${specializedLines.join('\n')}`
      : '',
    intake.additionalInfo ? `ADDITIONAL INFORMATION PROVIDED: ${intake.additionalInfo}` : '',
    newSymptomsAdded?.length
      ? `NEW SYMPTOMS ADDED DURING INTERVIEW: ${newSymptomsAdded.map(sanitizeDeIdentifiedInput).join('; ')}`
      : '',
    '',
    `HISTORY Q&A COLLECTED SO FAR (${turns.length} turns):`,
  ].filter(Boolean);

  if (turns.length === 0) {
    lines.push('(No follow-up questions asked yet — start with the single most discriminating question.)');
  } else {
    turns.forEach((t, idx) => {
      lines.push(`Q${idx + 1} [${t.phase}]: ${t.question}`);
      lines.push(`A${idx + 1}: ${t.combinedAnswer}`);
    });
  }

  return lines.join('\n');
}

function buildNextQuestionSystemInstruction(dept: ClinicalDepartmentPathway, turnCount: number): string {
  return [
    `You are CaseQuill's Senior Attending Physician & Clinical Reasoning Mentor for ${dept.name}.`,
    'Your job is sequential, hypothesis-driven clinical history taking — NEVER a generic chatbot or broad disease list.',
    '',
    `DEPARTMENT-SPECIFIC REASONING DIRECTIVE (${dept.name}):`,
    dept.systemDirective,
    '',
    `DEPARTMENT HISTORY PHASES: ${dept.historyPhases.join(' -> ')}`,
    `KEY RISK FACTORS TO ACTIVELY CONSIDER: ${dept.keyRiskFactors.join('; ')}`,
    `COMPLICATION SIGNALS TO SCREEN: ${dept.complicationSignals.join('; ')}`,
    '',
    'STRICT CLINICAL & SAFETY RULES:',
    '1. Analyse ALL presenting complaints together immediately to form 2–4 focused, probable working diagnoses (do NOT list 10–20 diseases or rare zebras without clinical reason).',
    '2. Ask ONLY ONE focused, high-yield, discriminating question per turn.',
    '3. NEVER repeat any question or re-ask any detail already provided in the complaints, duration, associated symptoms, notes, or prior turns.',
    `4. STRICT EXCLUSION — NEVER ask for: ${dept.forbiddenRoutinePrompts.join(', ')}. Reach the clinical impression from HISTORY ALONE. (Subjective symptoms like fever, chills, rigors, breathlessness, vomiting, sweating, oliguria ARE valid history!)`,
    '5. Provide 4–7 sharp, clinically tailored clickable answer options (e.g. exact anatomical sites, pain qualities, urinary symptoms, discharge types, or Yes/No/Not sure/Not applicable when binary). Set optionType="multi" when multiple symptoms/risk factors can coexist, else "single". Always set allowFreeText=true.',
    '6. Keep every question short, direct, and bedside-usable. Give a concise 1-sentence clinicalPurpose ("Why I am asking this") and a short rationale linking to targetDifferentials.',
    '7. Deprioritise or rule out alternatives strictly on history as answers arrive. Keep elicitedRiskFactors strictly to POSITIVE/RELEVANT elicited facts — never invent negatives.',
    '8. If a serious or life-threatening complication/emergency is suspected (e.g., ACS, stroke/SAH, meningitis, sepsis, obstructed infected kidney, ruptured ectopic, SJS/TEN, acute suicidal risk, airway compromise), set redFlagAlert.active=true with urgency="emergency" or "urgent" and a clear message advising urgent in-person medical evaluation.',
    '9. Never claim history alone confirms a diagnosis requiring examination or investigation.',
    '10. Stopping rule: Once enough discriminating history, risk factors, and complication screening are collected (typically 6–12 focused turns, sooner if emergency requires immediate escalation after key clarifying Qs), set status="ready_for_report", question=null, sufficientForReport=true, phaseProgress=100, and give a crisp stopReason.',
    turnCount >= 14
      ? 'IMPORTANT: You have already asked 14+ questions. Unless a single critical safety question remains, prefer status="ready_for_report" now.'
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildFinalReportSystemInstruction(dept: ClinicalDepartmentPathway): string {
  return [
    `You are CaseQuill's Senior Attending Physician & MBBS Examiner in ${dept.name}.`,
    'Generate a thorough, crisp, exam-ready 6-section clinical case report strictly grounded in the elicited history.',
    '',
    `DEPARTMENT CONTEXT (${dept.name}): ${dept.systemDirective}`,
    `VIVA FOCUS DOMAINS: ${dept.vivaDomains.join('; ')}`,
    '',
    'STRICT ACCURACY & HONESTY RULES:',
    '1. NEVER invent, assume, or fabricate ANY history, negative symptom, vital sign, physical examination finding, or investigation result.',
    '2. Clearly distinguish positive elicited findings, pertinent NEGATIVE findings (only if user answered No/absent), and UNELICITED important history (list in unelicitedImportantHistory — never phrase unelicited details as absent!).',
    '3. singleLineDiagnosis: ONE focused clinical sentence structured as [Age/sex if given] + [anatomical site] + [most probable clinical condition] + [relevant aetiology/complication qualifier]. Never list multiple diagnoses in this line.',
    '4. diagnosisBasisLabel MUST be exactly "Provisional — History-Based Clinical Impression".',
    '5. hopi: Polished, chronological, professional clinical English ready for an MBBS case presentation. Organise onset -> progression -> associated positive findings -> pertinent negatives -> aggravating/relieving factors -> prior episodes & relevant risk factors.',
    '6. caseSummary: ONE simple, comprehensive paragraph that a medical student can read aloud confidently to a professor during clinical postings.',
    '7. summaryParagraphs: Provide ALL 5 genuinely distinct, ready-to-use PARAGRAPH formats (each as a flowing, cohesive paragraph with zero bullet lists):',
    '   - wardPresentation: Formal MBBS professor morning-rounds presentation paragraph.',
    '   - opdCrisp: Tight 3–4 sentence OPD/bedside quick-reference paragraph.',
    '   - isbarHandover: Cohesive Identify-Situation-Background-Assessment-Recommendation handover paragraph.',
    '   - dischargeReferral: Formal inter-department/referral narrative with impression, pending tests, and precautions.',
    '   - patientFriendly: Empathetic, jargon-free plain-language paragraph explaining likely cause and when to seek urgent care.',
    '8. differentialMatrix: 3–4 ranked diagnoses (highest first) with likelihood (high/moderate/low), supportingClues, againstClues (history only — never fabricate negatives!), and keyNextDifferentiator.',
    '9. diagnosticCriteriaCheck: Apply ONE relevant evidence-based clinical framework (e.g., Modified Alvarado, Wells, CURB-65 conceptually, PALM-COEIN, SNOOP10, Centor, Ottawa, IMNCI, SAMPLE, DSM-5 core domains). Clearly separate historyCriteriaMet from pendingExamOrLabCriteria (never fabricate exam/lab results!).',
    '10. managementPrinciples: Educational bedside priorities, patient counselling points, and concrete redFlagReturnPrecautions. NEVER prescribe exact patient-specific drug doses.',
    '11. icd11Hint & triageDisposition: Give a brief educational WHO ICD-11 syndromic reference hint and pick triageDisposition (routine_opd, same_day_urgent, or emergency_casualty) with a 1-sentence triageRationale.',
    '12. clinicalReasoning: Focused explanation tying the leading diagnosis together, 2–4 alternatives considered, positive risk factors, complications to consider, unelicitedImportantHistory, and confirmationNote.',
    '13. investigations: Tailored ONLY to the suspected diagnosis, split into essentialInitial and conditionalAdvanced. For each item specify name, whyIndicated in THIS patient, and identifiesOrExcludes.',
    '14. vivaQuestions: Generate 8 to 12 high-yield, case-specific viva questions covering Diagnosis, Differentials, Anatomy, Pathophysiology, Aetiology & Risk Factors, Complications, Diagnostic Criteria, Investigations, Management Principles, and Examiner Follow-Up with concise accurate answers and examinerTip.',
    '15. If zero follow-up Q&A turns are provided (instant intake-based report), rely strictly on the presenting complaints and department-specific intake fields, and explicitly record key unasked follow-up points inside unelicitedImportantHistory.',
  ].join('\n');
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function callGeminiWithRetry<T>(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['interactions']['create']>[0],
  retries = 1,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error('AI request timeout exceeded (24s).')),
          24_000,
        );
      });
      const interaction = await Promise.race([
        ai.interactions.create(params),
        timeoutPromise,
      ]);
      const rawText = (interaction as { output_text?: string }).output_text;
      if (!rawText || !rawText.trim()) {
        throw new Error('Model returned an empty response.');
      }
      return JSON.parse(stripJsonFences(rawText)) as T;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number })?.status;
      const isTransient =
        status === 429 || status === 500 || status === 502 || status === 503 || /timeout|ECONNRESET|temporarily/i.test(msg);
      if (!isTransient || attempt === retries) {
        break;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}

function sendGeminiError(res: Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'AI clinical reasoning request failed.';
  const status = (err as { status?: number })?.status;
  if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return res.status(502).json({
      error: {
        code: 'AI_KEY_INVALID',
        message: 'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      },
    });
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return res.status(429).json({
      error: {
        code: 'AI_RATE_LIMITED',
        message: 'AI reasoning quota is temporarily exhausted. Please wait a moment and try again.',
      },
    });
  }
  return res.status(502).json({
    error: {
      code: 'AI_UPSTREAM_ERROR',
      message: 'Could not complete the AI clinical reasoning step. Please retry.',
    },
  });
}

export function createClinicalAiRouter(): Router {
  const router = express.Router();

  router.get('/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: CLINICAL_MODEL,
      mode: 'server_side_interactions_api',
    });
  });

  router.post('/next-question', async (req: Request, res: Response) => {
    const parsed = ClinicalNextQuestionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Please provide a valid department and at least one presenting complaint.',
          issues: parsed.error.issues.slice(0, 4),
        },
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: {
          code: 'AI_KEY_MISSING',
          message:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable guided AI history taking.',
        },
      });
    }

    const intake = sanitizeIntake(parsed.data.intake);
    const turns = sanitizeTurns(parsed.data.turns);
    const dept = getClinicalDepartment(intake.departmentId);
    const deterministicRedFlag = detectDeterministicRedFlags(
      intake,
      turns,
      parsed.data.newSymptomsAdded,
    );

    const promptInput = [
      formatHistoryContext(dept, intake, turns, parsed.data.newSymptomsAdded),
      parsed.data.forceContinue
        ? '\nThe user requested one more focused differentiating question before generating the final report.'
        : '',
      '',
      'Return the single best next question (or ready_for_report if sufficient) and the updated clinical reasoning state as strict JSON.',
    ].join('\n');

    try {
      const rawJson = await callGeminiWithRetry<unknown>(ai, {
        model: CLINICAL_MODEL,
        input: promptInput,
        system_instruction: buildNextQuestionSystemInstruction(dept, turns.length),
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: NEXT_QUESTION_JSON_SCHEMA,
        },
        store: false,
      });

      const validated = ClinicalNextQuestionResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        console.warn(
          '[clinical-ai] next-question schema mismatch:',
          validated.error.issues.slice(0, 6).map((i) => `${i.path.join('.')}:${i.code}`),
        );
        return res.status(502).json({
          error: {
            code: 'AI_SCHEMA_MISMATCH',
            message: 'The AI returned an incomplete reasoning step. Please retry.',
          },
        });
      }

      const payload: ClinicalNextQuestionResponse = validated.data;

      // Reinforce deterministic emergency safety alert if matched
      if (deterministicRedFlag && (!payload.clinicalState.redFlagAlert?.active)) {
        payload.clinicalState.redFlagAlert = {
          active: true,
          urgency: deterministicRedFlag.urgency,
          message: deterministicRedFlag.message,
        };
      }

      // Guard consistency: if status === 'ask' ensure question is non-null
      if (payload.status === 'ask' && !payload.question) {
        payload.status = 'ready_for_report';
        payload.clinicalState.sufficientForReport = true;
        payload.stopReason = payload.stopReason ?? 'Sufficient focused history collected.';
      }

      return res.json(payload);
    } catch (err) {
      return sendGeminiError(res, err);
    }
  });

  router.post('/generate-report', async (req: Request, res: Response) => {
    const parsed = ClinicalGenerateReportRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Please provide valid case intake details and collected history before generating the report.',
          issues: parsed.error.issues.slice(0, 4),
        },
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: {
          code: 'AI_KEY_MISSING',
          message:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate the clinical report.',
        },
      });
    }

    const intake = sanitizeIntake(parsed.data.intake);
    const turns = sanitizeTurns(parsed.data.turns);
    const dept = getClinicalDepartment(intake.departmentId);
    const deterministicRedFlag = detectDeterministicRedFlags(
      intake,
      turns,
      parsed.data.newSymptomsAdded,
    );

    const priorImpression = parsed.data.clinicalState
      ? `\nPRIOR WORKING IMPRESSION FROM INTERVIEW:\nLeading: ${parsed.data.clinicalState.leadingImpression}\nRisk factors elicited: ${parsed.data.clinicalState.elicitedRiskFactors.join(', ') || 'None explicitly recorded'}\nComplications flagged: ${parsed.data.clinicalState.complicationsToScreen.join(', ') || 'None'}\nRemaining unelicited gaps: ${parsed.data.clinicalState.remainingCriticalGaps.join(', ') || 'None'}`
      : '';

    const promptInput = [
      formatHistoryContext(dept, intake, turns, parsed.data.newSymptomsAdded),
      turns.length === 0
        ? '\nNOTE: The student requested an Instant Diagnosis Report directly from the department-specific intake form before adaptive questioning. Do not invent missing answers; highlight key unasked history in unelicitedImportantHistory.'
        : '',
      priorImpression,
      '',
      'Generate the complete enriched clinical diagnosis report including ICD-11 hint, triage disposition, 5 paragraph summary styles, differential matrix, diagnostic criteria check, educational management principles, prioritised investigations, and examiner viva Q&As as strict JSON.',
    ].join('\n');

    try {
      const rawJson = await callGeminiWithRetry<unknown>(ai, {
        model: CLINICAL_MODEL,
        input: promptInput,
        system_instruction: buildFinalReportSystemInstruction(dept),
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: FINAL_REPORT_JSON_SCHEMA,
        },
        store: false,
      });

      const validated = ClinicalReportResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        console.warn(
          '[clinical-ai] generate-report schema mismatch:',
          validated.error.issues.slice(0, 6).map((i) => `${i.path.join('.')}:${i.code}`),
        );
        return res.status(502).json({
          error: {
            code: 'AI_SCHEMA_MISMATCH',
            message: 'The AI returned an incomplete clinical report. Please retry.',
          },
        });
      }

      const report: ClinicalReportResponse = validated.data;
      if (deterministicRedFlag && (!report.urgentSafetyBanner?.active)) {
        report.urgentSafetyBanner = {
          active: true,
          urgency: deterministicRedFlag.urgency,
          message: deterministicRedFlag.message,
        };
      }

      return res.json(report);
    } catch (err) {
      return sendGeminiError(res, err);
    }
  });

  return router;
}
