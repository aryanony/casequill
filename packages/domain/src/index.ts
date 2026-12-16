export {
  ALL_FACT_STATES,
  FACT_STATE_META,
  SAVE_STATE_LABELS,
  getFactStateLabel,
  getSaveStateLabel,
  resolveTextFactState,
  type FactStateMeta,
} from './factStates.ts';

export {
  evaluateCompleteness,
  type CompletenessItem,
  type CompletenessReport,
  type GapStateKey,
  type SectionCompleteness,
} from './completeness.ts';

export {
  scanForLikelyIdentifiers,
  type DeIdentificationScanResult,
  type IdentifierWarning,
} from './deidentification.ts';

export { generateCaseRef, isFinishedCase } from './caseLifecycle.ts';
