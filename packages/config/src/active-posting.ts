/**
 * CaseQuill — Flexible User-Controlled Clinical Posting State & History Log.
 *
 * Supports EVERY real-world clinical setup without hardcoded rotation lengths:
 *   • Ongoing / Fixed Department mode — for doctors, residents, consultants, or
 *     open-ended postings with no end date (simply counts days in department).
 *   • Custom Timeline mode — user picks any start date + end date (or custom
 *     number of days) matching their own college/hospital schedule.
 *   • Posting History log — whenever a user ends or switches departments, the
 *     completed rotation is archived with exact start date, end date, and day count.
 */

import {
  CLINICAL_DEPARTMENT_IDS,
  type ClinicalDepartmentId,
} from './clinical-reasoning.ts';

export const ACTIVE_POSTING_STORAGE_KEY = 'casequill.active_posting.v1';
export const POSTING_HISTORY_STORAGE_KEY = 'casequill.posting_history.v1';

export type PostingTimelineMode = 'ongoing' | 'dated';

/** Optional convenience quick-fill chips inside custom duration mode (never forced). */
export const POSTING_QUICK_DAYS_OPTIONS = [14, 21, 30, 45, 60, 90] as const;

export interface ActiveClinicalPosting {
  departmentId: ClinicalDepartmentId;
  postingUnit: string;
  startDateIso: string; // YYYY-MM-DD
  timelineMode: PostingTimelineMode;
  endDateIso?: string; // YYYY-MM-DD — only when timelineMode === 'dated'
  durationDays?: number; // Computed/optional convenience for dated mode
  logbookTargetCases?: number;
  notes?: string;
  updatedAt: string;
}

export interface PostingHistoryEntry {
  id: string;
  departmentId: ClinicalDepartmentId;
  postingUnit: string;
  startDateIso: string;
  endDateIso: string;
  totalDays: number;
  timelineMode: PostingTimelineMode;
  savedAt: string;
  notes?: string;
}

export interface PostingProgressSnapshot {
  dayNumber: number; // 1-indexed current day in department (0 if upcoming)
  totalDays?: number; // undefined in ongoing/fixed-department mode
  daysRemaining?: number; // undefined in ongoing/fixed-department mode
  progressPct?: number; // 0–100 in dated mode, undefined in ongoing mode
  endDateIso?: string; // undefined in ongoing mode
  isOngoing: boolean;
  status: 'upcoming' | 'ongoing' | 'active' | 'ending_soon' | 'completed';
  statusLabel: string;
  shortChipLabel: string;
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseIsoUtcMs(iso: string, fallback: Date = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!match) {
    return Date.UTC(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatUtcMsAsIso(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function addDaysToIso(startDateIso: string, daysToAdd: number): string {
  const startMs = parseIsoUtcMs(startDateIso);
  return formatUtcMsAsIso(startMs + daysToAdd * 86_400_000);
}

/** Inclusive day count between two YYYY-MM-DD dates (minimum 1). */
export function computeDaysBetweenInclusive(startDateIso: string, endDateIso: string): number {
  const startMs = parseIsoUtcMs(startDateIso);
  const endMs = parseIsoUtcMs(endDateIso);
  const diff = Math.floor((endMs - startMs) / 86_400_000);
  return Math.max(1, diff + 1);
}

export function isValidClinicalDepartmentId(value: string): value is ClinicalDepartmentId {
  return (CLINICAL_DEPARTMENT_IDS as readonly string[]).includes(value);
}

/**
 * Computes exact day count and optional rotation progress without timezone drift.
 * Never assumes a hardcoded 42-day duration: open-ended/fixed-department doctors
 * simply see their day count ("Day N · Ongoing"), while dated postings track
 * the exact start-to-end window chosen by the user.
 */
export function computePostingProgress(
  posting: {
    startDateIso: string;
    timelineMode?: PostingTimelineMode;
    endDateIso?: string;
    durationDays?: number;
  },
  todayDate: Date = new Date(),
): PostingProgressSnapshot {
  const startMs = parseIsoUtcMs(posting.startDateIso, todayDate);
  const todayMs = Date.UTC(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate(),
  );
  const dayDiff = Math.floor((todayMs - startMs) / 86_400_000);

  // Determine whether this posting has a user-defined end date or duration
  const explicitlyOngoing =
    posting.timelineMode === 'ongoing' ||
    (!posting.endDateIso && !(typeof posting.durationDays === 'number' && posting.durationDays > 0));

  if (explicitlyOngoing) {
    if (dayDiff < 0) {
      const wait = Math.abs(dayDiff);
      return {
        dayNumber: 0,
        isOngoing: true,
        status: 'upcoming',
        statusLabel: `Starts in ${wait}d`,
        shortChipLabel: `In ${wait}d`,
      };
    }
    const dayNumber = dayDiff + 1;
    return {
      dayNumber,
      isOngoing: true,
      status: 'ongoing',
      statusLabel: `Day ${dayNumber} · Ongoing`,
      shortChipLabel: `D${dayNumber}`,
    };
  }

  // Dated / custom-length posting
  let totalDays: number;
  let endDateIso: string;

  if (posting.endDateIso && isValidIsoDate(posting.endDateIso)) {
    const endMs = parseIsoUtcMs(posting.endDateIso, todayDate);
    totalDays = Math.max(1, Math.floor((endMs - startMs) / 86_400_000) + 1);
    endDateIso = posting.endDateIso;
  } else {
    totalDays = Math.max(1, Math.min(3650, Math.round(posting.durationDays ?? 1)));
    endDateIso = formatUtcMsAsIso(startMs + (totalDays - 1) * 86_400_000);
  }

  if (dayDiff < 0) {
    const wait = Math.abs(dayDiff);
    return {
      dayNumber: 0,
      totalDays,
      daysRemaining: totalDays,
      progressPct: 0,
      endDateIso,
      isOngoing: false,
      status: 'upcoming',
      statusLabel: `Starts in ${wait}d`,
      shortChipLabel: `In ${wait}d`,
    };
  }

  const dayNumber = dayDiff + 1;
  if (dayNumber > totalDays) {
    return {
      dayNumber,
      totalDays,
      daysRemaining: 0,
      progressPct: 100,
      endDateIso,
      isOngoing: false,
      status: 'completed',
      statusLabel: `Ended (${totalDays}d completed)`,
      shortChipLabel: `${totalDays}d done`,
    };
  }

  const daysRemaining = totalDays - dayNumber;
  const progressPct = Math.min(100, Math.max(0, Math.round((dayNumber / totalDays) * 100)));
  const endingSoon = daysRemaining <= Math.min(5, Math.max(1, Math.floor(totalDays * 0.15)));
  return {
    dayNumber,
    totalDays,
    daysRemaining,
    progressPct,
    endDateIso,
    isOngoing: false,
    status: endingSoon ? 'ending_soon' : 'active',
    statusLabel: endingSoon
      ? `Day ${dayNumber} of ${totalDays} · ${daysRemaining === 0 ? 'Last day' : `${daysRemaining}d left`}`
      : `Day ${dayNumber} of ${totalDays}`,
    shortChipLabel: `D${dayNumber}/${totalDays}`,
  };
}

/** Creates a permanent history snapshot when ending or switching a posting. */
export function createPostingHistoryEntry(
  posting: ActiveClinicalPosting,
  endedAtDate: Date = new Date(),
  overrideEndDateIso?: string,
): PostingHistoryEntry {
  const todayIso = getTodayIsoLocal(endedAtDate);
  const resolvedEndIso =
    overrideEndDateIso && isValidIsoDate(overrideEndDateIso)
      ? overrideEndDateIso
      : posting.timelineMode === 'dated' && posting.endDateIso && isValidIsoDate(posting.endDateIso) && posting.endDateIso <= todayIso
        ? posting.endDateIso
        : todayIso;

  const safeEndIso = resolvedEndIso < posting.startDateIso ? posting.startDateIso : resolvedEndIso;
  const totalDays = computeDaysBetweenInclusive(posting.startDateIso, safeEndIso);

  return {
    id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    departmentId: posting.departmentId,
    postingUnit: posting.postingUnit,
    startDateIso: posting.startDateIso,
    endDateIso: safeEndIso,
    totalDays,
    timelineMode: posting.timelineMode,
    savedAt: endedAtDate.toISOString(),
    notes: posting.notes,
  };
}

export function formatPostingDurationLabel(days: number): string {
  if (days === 1) return '1 day';
  if (days >= 41 && days <= 46) return `${days} days (~1.5 months)`;
  if (days >= 28 && days <= 31) return `${days} days (~1 month)`;
  if (days % 7 === 0 && days <= 84) return `${days / 7} weeks (${days} days)`;
  return `${days} days`;
}

/**
 * Maps any of the 14 AI clinical posting departments to the closest available
 * offline template department slug (falling back to general-medicine when a
 * super-specialty template isn't authored yet).
 */
export function mapPostingToTemplateDepartmentSlug(departmentId: ClinicalDepartmentId): string {
  const mapping: Record<ClinicalDepartmentId, string> = {
    general_medicine: 'general-medicine',
    general_surgery: 'general-surgery',
    obgyn: 'obstetrics-gynaecology',
    paediatrics: 'paediatrics',
    orthopaedics: 'orthopaedics',
    ent: 'ent',
    ophthalmology: 'ophthalmology',
    dermatology: 'dermatology',
    psychiatry: 'psychiatry',
    respiratory_medicine: 'general-medicine',
    cardiology: 'general-medicine',
    neurology: 'general-medicine',
    urology: 'general-surgery',
    emergency_medicine: 'general-medicine',
  };
  return mapping[departmentId] ?? 'general-medicine';
}

export function mapPostingToDefaultTemplateId(
  departmentId: ClinicalDepartmentId,
  caseType: 'long' | 'short' | 'quick' = 'long',
): string {
  if (caseType === 'quick') return 'medicine.quick_note';
  const map: Record<ClinicalDepartmentId, { long: string; short: string }> = {
    general_medicine: { long: 'medicine.long_case', short: 'medicine.short_case' },
    general_surgery: { long: 'surgery.long_case', short: 'surgery.short_case' },
    obgyn: { long: 'obgyn.obstetric_case', short: 'obgyn.gynaecology_case' },
    paediatrics: { long: 'paediatrics.long_case', short: 'paediatrics.long_case' },
    orthopaedics: { long: 'orthopaedics.trauma_case', short: 'orthopaedics.trauma_case' },
    ent: { long: 'ent.short_case', short: 'ent.short_case' },
    ophthalmology: { long: 'ophthalmology.short_case', short: 'ophthalmology.short_case' },
    dermatology: { long: 'dermatology.short_case', short: 'dermatology.short_case' },
    psychiatry: { long: 'psychiatry.mse_case', short: 'psychiatry.mse_case' },
    respiratory_medicine: { long: 'medicine.long_case', short: 'medicine.short_case' },
    cardiology: { long: 'medicine.long_case', short: 'medicine.short_case' },
    neurology: { long: 'medicine.long_case', short: 'medicine.short_case' },
    urology: { long: 'surgery.long_case', short: 'surgery.short_case' },
    emergency_medicine: { long: 'medicine.quick_note', short: 'medicine.short_case' },
  };
  return map[departmentId]?.[caseType] ?? 'medicine.long_case';
}
