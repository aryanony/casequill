import type { CaseType, LocalCaseRecord } from '@casequill/schemas';

/**
 * Generates a random non-identifying case reference code (PRD Section 1 & 9).
 * Suffixes: M = Medicine Long Case, S = Short Case, Q = 90-Second Quick Note.
 * Accepts optional existingRefs set to guarantee collision-free local case references.
 */
export function generateCaseRef(
  caseType: CaseType,
  existingRefs?: ReadonlySet<string>,
): string {
  const suffix = caseType === 'long' ? 'M' : caseType === 'short' ? 'S' : 'Q';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `CQ-${digits}-${suffix}`;
    if (!existingRefs || !existingRefs.has(candidate)) {
      return candidate;
    }
  }
  const fallback = Date.now().toString(36).toUpperCase().slice(-5);
  return `CQ-${fallback}-${suffix}`;
}

/**
 * PRD Section 28 — Definition of Finished Case (WFC North-Star).
 * A case counts as finished ONLY when the user:
 * 1. Opened the case sheet,
 * 2. Reviewed or acknowledged the missing-information list, AND
 * 3. Exported/copied the output OR explicitly marked the case ready.
 */
export function isFinishedCase(record: LocalCaseRecord): boolean {
  return (
    record.openedCaseSheet &&
    record.acknowledgedMissingInfo &&
    (record.exportedOrCopied || record.status === 'ready')
  );
}
