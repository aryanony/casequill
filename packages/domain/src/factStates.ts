import {
  FACT_STATES,
  type FactState,
  type LocalSaveHealth,
  type SaveStateCode,
} from '@casequill/schemas';

export interface FactStateMeta {
  code: FactState;
  label: string;
  shortLabel: string;
  tone: 'primary' | 'positive' | 'negative' | 'neutral' | 'warning' | 'danger';
  isResolved: boolean;
  isGap: boolean;
  description: string;
}

export const FACT_STATE_META: Record<FactState, FactStateMeta> = {
  present: {
    code: 'present',
    label: 'Present',
    shortLabel: 'Present',
    tone: 'primary',
    isResolved: true,
    isGap: false,
    description: 'Explicitly observed, reported, or entered by the user.',
  },
  negative: {
    code: 'negative',
    label: 'Negative',
    shortLabel: 'Negative',
    tone: 'negative',
    isResolved: true,
    isGap: false,
    description: 'Explicitly asked or examined and confirmed absent.',
  },
  not_entered: {
    code: 'not_entered',
    label: 'Not entered',
    shortLabel: 'Not ent.',
    tone: 'neutral',
    isResolved: false,
    isGap: true,
    description: 'Blank — never assumed normal or negative.',
  },
  not_asked: {
    code: 'not_asked',
    label: 'Not asked',
    shortLabel: 'Not asked',
    tone: 'warning',
    isResolved: false,
    isGap: true,
    description: 'History item was not elicited during this encounter.',
  },
  not_examined: {
    code: 'not_examined',
    label: 'Not examined',
    shortLabel: 'Not exam.',
    tone: 'warning',
    isResolved: false,
    isGap: true,
    description: 'Physical sign was not examined at the bedside.',
  },
  not_available: {
    code: 'not_available',
    label: 'Not available',
    shortLabel: 'Not avail.',
    tone: 'neutral',
    isResolved: false,
    isGap: true,
    description: 'Information or report was unavailable at capture time.',
  },
  not_applicable: {
    code: 'not_applicable',
    label: 'Not applicable',
    shortLabel: 'N/A',
    tone: 'neutral',
    isResolved: true,
    isGap: false,
    description: 'Not applicable to this case context.',
  },
  needs_review: {
    code: 'needs_review',
    label: 'Needs review',
    shortLabel: 'Review',
    tone: 'warning',
    isResolved: false,
    isGap: true,
    description: 'Flagged by the user to double-check before presenting.',
  },
  conflicting: {
    code: 'conflicting',
    label: 'Conflicting',
    shortLabel: 'Conflict',
    tone: 'danger',
    isResolved: false,
    isGap: true,
    description: 'Two entered statements or records conflict and need verification.',
  },
};

export const ALL_FACT_STATES: readonly FactState[] = FACT_STATES;

/**
 * Exact save-state vocabulary from PRD Section 5.
 * Never returns ambiguous "Saved".
 */
export const SAVE_STATE_LABELS: Record<SaveStateCode, string> = {
  saved_on_phone: 'Saved on this phone',
  syncing: 'Syncing',
  synced: 'Synced',
  sync_paused: 'Sync paused',
  sync_needs_attention: 'Sync needs attention',
  conflict_saved_as_copy: 'Conflict saved as a copy',
};

export function getSaveStateLabel(code: SaveStateCode): string {
  return SAVE_STATE_LABELS[code];
}

export const LOCAL_SAVE_HEALTH_LABELS: Record<LocalSaveHealth, string> = {
  idle: 'Ready on this device',
  saving: 'Saving…',
  saved_on_device: 'Saved on this device',
  save_failed: 'Save failed — export JSON backup',
  storage_nearly_full: 'Storage nearly full',
};

export function getLocalSaveHealthLabel(code: LocalSaveHealth): string {
  return LOCAL_SAVE_HEALTH_LABELS[code];
}

export function getFactStateLabel(state: FactState): string {
  return FACT_STATE_META[state].label;
}

/**
 * Guards the fundamental clinical safety rule:
 * Empty text or missing values MUST resolve to `not_entered` (or an explicit
 * non-assertive state), never `negative` or `present`.
 */
export function resolveTextFactState(
  currentState: FactState,
  rawText: string,
): FactState {
  const trimmed = rawText.trim();
  if (trimmed.length > 0) {
    if (currentState === 'needs_review' || currentState === 'conflicting') {
      return currentState;
    }
    return 'present';
  }
  if (
    currentState === 'not_asked' ||
    currentState === 'not_examined' ||
    currentState === 'not_available' ||
    currentState === 'not_applicable' ||
    currentState === 'needs_review' ||
    currentState === 'conflicting'
  ) {
    return currentState;
  }
  return 'not_entered';
}
