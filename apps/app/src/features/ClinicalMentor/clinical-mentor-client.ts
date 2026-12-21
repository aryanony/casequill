import type {
  ClinicalDepartmentId,
  ClinicalGenerateReportRequest,
  ClinicalIntake,
  ClinicalNextQuestionRequest,
  ClinicalNextQuestionResponse,
  ClinicalReportResponse,
  ClinicalState,
  ClinicalTurn,
  NextQuestionPayload,
} from '@casequill/config';

const SESSIONS_STORAGE_KEY = 'casequill.clinical_mentor.sessions.v1';
const MAX_SAVED_SESSIONS = 25;

export type MentorStage = 'department' | 'intake' | 'interview' | 'report';

export interface ClinicalMentorSession {
  id: string;
  departmentId: ClinicalDepartmentId;
  stage: MentorStage;
  intake: ClinicalIntake;
  turns: ClinicalTurn[];
  newSymptomsAdded: string[];
  currentQuestion: NextQuestionPayload | null;
  clinicalState: ClinicalState | null;
  stopReason: string | null;
  report: ClinicalReportResponse | null;
  updatedAt: string;
}

export interface ClinicalApiStatus {
  configured: boolean;
  model: string;
}

export async function fetchClinicalAiStatus(): Promise<ClinicalApiStatus> {
  try {
    const res = await fetch('/api/clinical/status', { cache: 'no-store' });
    if (!res.ok) return { configured: false, model: 'gemini-helium' };
    return (await res.json()) as ClinicalApiStatus;
  } catch {
    return { configured: false, model: 'gemini-helium' };
  }
}

export class ClinicalApiError extends Error {
  code: string;
  status: number;
  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'ClinicalApiError';
    this.code = code;
    this.status = status;
  }
}

export async function requestNextClinicalQuestion(
  payload: ClinicalNextQuestionRequest,
): Promise<ClinicalNextQuestionResponse> {
  const res = await fetch('/api/clinical/next-question', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as ClinicalNextQuestionResponse & {
    error?: { code?: string; message?: string };
  };
  if (!res.ok) {
    throw new ClinicalApiError(
      data.error?.message ?? 'Could not fetch the next clinical question. Please retry.',
      data.error?.code ?? 'API_ERROR',
      res.status,
    );
  }
  return data;
}

export async function requestClinicalReport(
  payload: ClinicalGenerateReportRequest,
): Promise<ClinicalReportResponse> {
  const res = await fetch('/api/clinical/generate-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as ClinicalReportResponse & {
    error?: { code?: string; message?: string };
  };
  if (!res.ok) {
    throw new ClinicalApiError(
      data.error?.message ?? 'Could not generate the clinical case report. Please retry.',
      data.error?.code ?? 'API_ERROR',
      res.status,
    );
  }
  return data;
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadSavedMentorSessions(): ClinicalMentorSession[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ClinicalMentorSession[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s && s.id && s.departmentId && s.intake?.complaints?.length)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveMentorSession(session: ClinicalMentorSession): ClinicalMentorSession[] {
  const updated: ClinicalMentorSession = {
    ...session,
    updatedAt: new Date().toISOString(),
  };
  const existing = loadSavedMentorSessions().filter((s) => s.id !== updated.id);
  const next = [updated, ...existing].slice(0, MAX_SAVED_SESSIONS);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  return next;
}

export function deleteMentorSession(sessionId: string): ClinicalMentorSession[] {
  const next = loadSavedMentorSessions().filter((s) => s.id !== sessionId);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function createSessionId(): string {
  return `cm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
