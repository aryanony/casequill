import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACTIVE_POSTING_STORAGE_KEY,
  POSTING_HISTORY_STORAGE_KEY,
  addDaysToIso,
  computeDaysBetweenInclusive,
  computePostingProgress,
  createPostingHistoryEntry,
  getClinicalDepartment,
  getDepartmentPostingSchema,
  getTodayIsoLocal,
  isValidClinicalDepartmentId,
  isValidIsoDate,
  type ActiveClinicalPosting,
  type ClinicalDepartmentId,
  type ClinicalDepartmentPathway,
  type DepartmentPostingMeta,
  type PostingHistoryEntry,
  type PostingProgressSnapshot,
  type PostingTimelineMode,
} from '@casequill/config';

const POSTING_SYNC_EVENT = 'casequill:active-posting-updated';
const HISTORY_SYNC_EVENT = 'casequill:posting-history-updated';

function readStoredPosting(): ActiveClinicalPosting | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_POSTING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveClinicalPosting>;
    if (!parsed || !parsed.departmentId || !isValidClinicalDepartmentId(parsed.departmentId)) {
      return null;
    }
    const schema = getDepartmentPostingSchema(parsed.departmentId);
    const startDateIso = isValidIsoDate(parsed.startDateIso)
      ? parsed.startDateIso
      : getTodayIsoLocal();

    // Respect legacy saved postings that had durationDays without timelineMode
    const timelineMode: PostingTimelineMode =
      parsed.timelineMode === 'dated' ||
      (parsed.timelineMode === undefined &&
        (isValidIsoDate(parsed.endDateIso) ||
          (typeof parsed.durationDays === 'number' && parsed.durationDays > 0)))
        ? 'dated'
        : 'ongoing';

    let endDateIso: string | undefined;
    let durationDays: number | undefined;
    if (timelineMode === 'dated') {
      if (isValidIsoDate(parsed.endDateIso)) {
        endDateIso = parsed.endDateIso < startDateIso ? startDateIso : parsed.endDateIso;
        durationDays = computeDaysBetweenInclusive(startDateIso, endDateIso);
      } else if (typeof parsed.durationDays === 'number' && parsed.durationDays >= 1) {
        durationDays = Math.min(3650, Math.round(parsed.durationDays));
        endDateIso = addDaysToIso(startDateIso, durationDays - 1);
      }
    }

    return {
      departmentId: parsed.departmentId,
      postingUnit:
        typeof parsed.postingUnit === 'string' && parsed.postingUnit.trim()
          ? parsed.postingUnit.trim()
          : schema.defaultUnit,
      startDateIso,
      timelineMode,
      endDateIso,
      durationDays,
      logbookTargetCases:
        typeof parsed.logbookTargetCases === 'number' && parsed.logbookTargetCases > 0
          ? Math.round(parsed.logbookTargetCases)
          : undefined,
      notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 200) : undefined,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function readStoredHistory(): PostingHistoryEntry[] {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(POSTING_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PostingHistoryEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.departmentId === 'string' &&
          isValidClinicalDepartmentId(item.departmentId) &&
          isValidIsoDate(item.startDateIso) &&
          isValidIsoDate(item.endDateIso) &&
          typeof item.totalDays === 'number',
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

export function writeStoredPosting(posting: ActiveClinicalPosting): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_POSTING_STORAGE_KEY, JSON.stringify(posting));
    window.dispatchEvent(new CustomEvent(POSTING_SYNC_EVENT, { detail: posting }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStoredPosting(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_POSTING_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(POSTING_SYNC_EVENT, { detail: null }));
  } catch {
    // Ignore storage errors
  }
}

function writeStoredHistory(entries: PostingHistoryEntry[]): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    const trimmed = entries.slice(0, 100);
    window.localStorage.setItem(POSTING_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(HISTORY_SYNC_EVENT, { detail: trimmed }));
  } catch {
    // Ignore quota errors
  }
}

export interface SavePostingInput {
  departmentId: ClinicalDepartmentId;
  postingUnit?: string;
  startDateIso?: string;
  timelineMode?: PostingTimelineMode;
  endDateIso?: string;
  durationDays?: number;
  logbookTargetCases?: number;
  notes?: string;
  /** When switching departments, archive the previous active posting into history. */
  archivePrevious?: boolean;
  /** Optional explicit end date for the archived previous posting. */
  previousEndDateIso?: string;
}

export interface UseActivePostingResult {
  posting: ActiveClinicalPosting | null;
  department: ClinicalDepartmentPathway | null;
  schema: DepartmentPostingMeta | null;
  progress: PostingProgressSnapshot | null;
  history: PostingHistoryEntry[];
  savePosting: (input: SavePostingInput) => ActiveClinicalPosting;
  archiveAndClearPosting: (endDateIso?: string) => PostingHistoryEntry | null;
  clearPosting: () => void;
  removeHistoryEntry: (id: string) => void;
}

export function useActivePosting(): UseActivePostingResult {
  const [posting, setPosting] = useState<ActiveClinicalPosting | null>(() => readStoredPosting());
  const [history, setHistory] = useState<PostingHistoryEntry[]>(() => readStoredHistory());

  useEffect(() => {
    const onPostingSync = (ev: Event) => {
      const detail = (ev as CustomEvent<ActiveClinicalPosting | null>).detail;
      setPosting(detail ?? readStoredPosting());
    };
    const onHistorySync = (ev: Event) => {
      const detail = (ev as CustomEvent<PostingHistoryEntry[]>).detail;
      setHistory(Array.isArray(detail) ? detail : readStoredHistory());
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === ACTIVE_POSTING_STORAGE_KEY) setPosting(readStoredPosting());
      if (ev.key === POSTING_HISTORY_STORAGE_KEY) setHistory(readStoredHistory());
    };
    window.addEventListener(POSTING_SYNC_EVENT, onPostingSync);
    window.addEventListener(HISTORY_SYNC_EVENT, onHistorySync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(POSTING_SYNC_EVENT, onPostingSync);
      window.removeEventListener(HISTORY_SYNC_EVENT, onHistorySync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const savePosting = useCallback((input: SavePostingInput): ActiveClinicalPosting => {
    const prevPosting = readStoredPosting();
    const shouldArchivePrev =
      Boolean(input.archivePrevious) &&
      prevPosting !== null &&
      (prevPosting.departmentId !== input.departmentId ||
        prevPosting.postingUnit !== (input.postingUnit?.trim() || prevPosting.postingUnit) ||
        prevPosting.startDateIso !== (input.startDateIso || prevPosting.startDateIso));

    if (shouldArchivePrev && prevPosting) {
      const entry = createPostingHistoryEntry(prevPosting, new Date(), input.previousEndDateIso);
      const nextHistory = [entry, ...readStoredHistory()];
      writeStoredHistory(nextHistory);
      setHistory(nextHistory);
    }

    const schema = getDepartmentPostingSchema(input.departmentId);
    const startDateIso = isValidIsoDate(input.startDateIso)
      ? input.startDateIso
      : getTodayIsoLocal();

    const timelineMode: PostingTimelineMode = input.timelineMode === 'dated' ? 'dated' : 'ongoing';
    let endDateIso: string | undefined;
    let durationDays: number | undefined;

    if (timelineMode === 'dated') {
      if (isValidIsoDate(input.endDateIso)) {
        endDateIso = input.endDateIso < startDateIso ? startDateIso : input.endDateIso;
        durationDays = computeDaysBetweenInclusive(startDateIso, endDateIso);
      } else if (typeof input.durationDays === 'number' && input.durationDays >= 1) {
        durationDays = Math.min(3650, Math.round(input.durationDays));
        endDateIso = addDaysToIso(startDateIso, durationDays - 1);
      } else {
        // Fallback if user selected dated mode without entering an end date
        durationDays = undefined;
        endDateIso = undefined;
      }
    }

    const next: ActiveClinicalPosting = {
      departmentId: input.departmentId,
      postingUnit:
        input.postingUnit && input.postingUnit.trim()
          ? input.postingUnit.trim()
          : schema.defaultUnit,
      startDateIso,
      timelineMode: endDateIso ? 'dated' : timelineMode === 'dated' ? 'ongoing' : 'ongoing',
      endDateIso,
      durationDays,
      logbookTargetCases:
        typeof input.logbookTargetCases === 'number' && input.logbookTargetCases > 0
          ? Math.round(input.logbookTargetCases)
          : undefined,
      notes: input.notes?.trim().slice(0, 200) || undefined,
      updatedAt: new Date().toISOString(),
    };
    writeStoredPosting(next);
    setPosting(next);
    return next;
  }, []);

  const archiveAndClearPosting = useCallback((endDateIso?: string): PostingHistoryEntry | null => {
    const current = readStoredPosting();
    let entry: PostingHistoryEntry | null = null;
    if (current) {
      entry = createPostingHistoryEntry(current, new Date(), endDateIso);
      const nextHistory = [entry, ...readStoredHistory()];
      writeStoredHistory(nextHistory);
      setHistory(nextHistory);
    }
    clearStoredPosting();
    setPosting(null);
    return entry;
  }, []);

  const clearPosting = useCallback(() => {
    clearStoredPosting();
    setPosting(null);
  }, []);

  const removeHistoryEntry = useCallback((id: string) => {
    const nextHistory = readStoredHistory().filter((item) => item.id !== id);
    writeStoredHistory(nextHistory);
    setHistory(nextHistory);
  }, []);

  const department = useMemo(
    () => (posting ? getClinicalDepartment(posting.departmentId) : null),
    [posting],
  );
  const schema = useMemo(
    () => (posting ? getDepartmentPostingSchema(posting.departmentId) : null),
    [posting],
  );
  const progress = useMemo(
    () => (posting ? computePostingProgress(posting) : null),
    [posting],
  );

  return {
    posting,
    department,
    schema,
    progress,
    history,
    savePosting,
    archiveAndClearPosting,
    clearPosting,
    removeHistoryEntry,
  };
}
