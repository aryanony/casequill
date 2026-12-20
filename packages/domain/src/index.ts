export {
  ALL_FACT_STATES,
  FACT_STATE_META,
  LOCAL_SAVE_HEALTH_LABELS,
  SAVE_STATE_LABELS,
  getFactStateLabel,
  getLocalSaveHealthLabel,
  getSaveStateLabel,
  resolveTextFactState,
  type FactStateMeta,
} from './factStates.ts';

export {
  evaluateCompleteness,
  getEffectiveImportance,
  isFieldConditionMet,
  type CompletenessItem,
  type CompletenessReport,
  type ExportClassification,
  type GapStateKey,
  type SectionCompleteness,
  type SectionStatus,
} from './completeness.ts';

export {
  scanForLikelyIdentifiers,
  type DeIdentificationScanResult,
  type IdentifierWarning,
} from './deidentification.ts';

export { generateCaseRef, isFinishedCase } from './caseLifecycle.ts';
