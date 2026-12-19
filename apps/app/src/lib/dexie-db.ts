import Dexie, { type Table } from 'dexie';
import { generateCaseRef } from '@casequill/domain';
import {
  CaseFactSchema,
  CaseVersionSnapshotSchema,
  LocalBackupExportV3Schema,
  LocalCaseRecordSchema,
  LocalConsentRecordSchema,
  LocalDeletedCaseSchema,
  RegisteredDeviceSchema,
  SectionFeedbackSchema,
  SyncOperationSchema,
  type CaseFact,
  type CaseType,
  type CaseVersionSnapshot,
  type ConsentPurpose,
  type LocalCaseRecord,
  type LocalConsentRecord,
  type LocalDeletedCase,
  type RegisteredDevice,
  type SectionFeedback,
  type SnapshotOrigin,
  type SyncOperation,
  type TemplateDefinition,
} from '@casequill/schemas';
import {
  ALL_TEMPLATES,
  MEDICINE_LONG_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  MEDICINE_SHORT_CASE_V1,
  PRIMARY_SYNTHETIC_CASE,
} from '@casequill/templates';
import {
  canonicalJsonStringify,
  computeBackupDigestPayload,
  computeSha256HexSync,
  parseAndValidateBackupJson,
  type ParsedBackupPreview,
} from './backup-crypto.ts';

export interface LocalRevisionRecord {
  id?: number;
  caseId: string;
  localRevision: number;
  changedFieldId: string;
  savedAt: string;
}

export interface TemplateSnapshotRecord {
  key: string; // `${templateId}@v${version}`
  templateId: string;
  version: number;
  definition: TemplateDefinition;
  cachedAt: string;
}

export interface LocalBackupRecord {
  backupId: string;
  schema: 'casequill.local_export.v3';
  integritySha256: string;
  caseCount: number;
  snapshotCount: number;
  deletedCount: number;
  sizeBytes: number;
  createdAt: string;
}

export interface LocalStorageFootprint {
  activeCaseCount: number;
  draftCaseCount: number;
  archivedCaseCount: number;
  deletedCaseCount: number;
  snapshotCount: number;
  pendingSyncCount: number;
  backupHistoryCount: number;
  casesBytes: number;
  snapshotsBytes: number;
  deletedBytes: number;
  revisionsBytes: number;
  otherBytes: number;
  totalUsedBytes: number;
  browserUsageBytes: number | null;
  browserQuotaBytes: number | null;
  isPersistentStorage: boolean | null;
  softCaseLimit: number;
  isApproachingSoftLimit: boolean;
  isNearlyFullQuota: boolean;
}

export class LocalStorageQuotaError extends Error {
  readonly code = 'STORAGE_QUOTA_EXCEEDED';

  constructor(message = 'Browser storage is full. Export a backup JSON or free space before continuing — no existing cases were removed.') {
    super(message);
    this.name = 'LocalStorageQuotaError';
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: number | string; message?: string; inner?: unknown };
  if (candidate.name === 'QuotaExceededError' || candidate.code === 22 || candidate.code === 1014) {
    return true;
  }
  if (typeof candidate.message === 'string' && /quota\s*exceeded|storage\s*full/i.test(candidate.message)) {
    return true;
  }
  if (candidate.inner) {
    return isQuotaExceededError(candidate.inner);
  }
  return false;
}

async function withQuotaGuard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (err) {
    if (err instanceof LocalStorageQuotaError) throw err;
    if (isQuotaExceededError(err)) {
      throw new LocalStorageQuotaError();
    }
    throw err;
  }
}

export class CaseQuillLocalDB extends Dexie {
  cases!: Table<LocalCaseRecord, string>;
  localRevisions!: Table<LocalRevisionRecord, number>;
  templateSnapshots!: Table<TemplateSnapshotRecord, string>;
  syncOperations!: Table<SyncOperation, string>;
  consentRecords!: Table<LocalConsentRecord, ConsentPurpose>;
  sectionFeedback!: Table<SectionFeedback, string>;
  caseSnapshots!: Table<CaseVersionSnapshot, string>;
  deletedCases!: Table<LocalDeletedCase, string>;
  devices!: Table<RegisteredDevice, string>;
  localBackups!: Table<LocalBackupRecord, string>;

  constructor(dbName = 'casequill_local_v1') {
    super(dbName);
    this.version(1).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
    });
    this.version(2).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
      syncOperations: 'operationId, entityId, status, createdAt',
      consentRecords: 'purpose',
      sectionFeedback: 'id, templateId, sectionId, createdAt',
    });
    this.version(3).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
      syncOperations: 'operationId, entityId, status, createdAt',
      consentRecords: 'purpose',
      sectionFeedback: 'id, templateId, sectionId, createdAt',
      caseSnapshots: 'id, caseId, localRevision, contentHash, createdAt',
      deletedCases: 'caseId, deletedAt, expiresAt',
      devices: 'deviceId, lastActiveAt',
      localBackups: 'backupId, createdAt',
    });
  }
}

export const db = new CaseQuillLocalDB();

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const hex = () => Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${makeUuid()}`;
}

function resolveTemplateForCaseType(caseType: CaseType, templateId?: string): TemplateDefinition {
  if (templateId) {
    const candidate = ALL_TEMPLATES.find((t) => t.templateId === templateId);
    if (candidate) return candidate;
  }
  if (caseType === 'quick') return MEDICINE_QUICK_NOTE_V1;
  if (caseType === 'short') return MEDICINE_SHORT_CASE_V1;
  return MEDICINE_LONG_CASE_V1;
}

function utf8ByteLength(value: unknown): number {
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  return new TextEncoder().encode(json).length;
}

function cloneFactsWithTimestamps(
  facts: Record<string, CaseFact>,
  preserveTimestamps: boolean,
  fallbackNow: string,
): Record<string, CaseFact> {
  const cloned: Record<string, CaseFact> = {};
  for (const [key, fact] of Object.entries(facts)) {
    cloned[key] = CaseFactSchema.parse({
      ...fact,
      value: Array.isArray(fact.value) ? fact.value.map((item) => ({ ...item })) : fact.value,
      updatedAt: preserveTimestamps ? fact.updatedAt : fallbackNow,
    });
  }
  return cloned;
}

export function computeCaseContentHash(record: Pick<LocalCaseRecord, 'title' | 'status' | 'caseType' | 'facts'>): string {
  const normalizedFacts = Object.entries(record.facts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, fact]) => [
      key,
      fact.factState,
      fact.value,
      fact.unit ?? '',
      fact.detailNote ?? '',
    ]);
  const canonical = canonicalJsonStringify({
    title: record.title,
    status: record.status,
    caseType: record.caseType,
    facts: normalizedFacts,
  });
  return computeSha256HexSync(canonical);
}

async function getExistingCaseRefs(database: CaseQuillLocalDB): Promise<Set<string>> {
  const keys = await database.cases.orderBy('caseRef').keys();
  return new Set(keys.map(String));
}

async function enqueueLocalSyncOperation(
  database: CaseQuillLocalDB,
  entityType: SyncOperation['entityType'],
  entityId: string,
  baseServerVersion: number,
  localRevision: number,
  savedAt: string,
): Promise<SyncOperation> {
  const op: SyncOperation = SyncOperationSchema.parse({
    operationId: makeUuid(),
    entityType,
    entityId,
    baseServerVersion,
    localRevision,
    createdAt: savedAt,
    status: 'paused_local_only',
    retryCount: 0,
  });
  await database.syncOperations.put(op);
  return op;
}

async function appendCaseSnapshotInTx(
  database: CaseQuillLocalDB,
  record: LocalCaseRecord,
  options: {
    origin: SnapshotOrigin;
    summaryLabel: string;
    isProtected?: boolean;
    restoredFromSnapshotId?: string | null;
    maxRetention?: number;
    skipDedupe?: boolean;
    createdAt: string;
  },
): Promise<CaseVersionSnapshot> {
  const contentHash = computeCaseContentHash(record);
  const existingForCase = await database.caseSnapshots
    .where('caseId')
    .equals(record.id)
    .toArray();
  existingForCase.sort((a, b) => b.localRevision - a.localRevision || b.createdAt.localeCompare(a.createdAt));

  const latest = existingForCase[0];
  if (
    latest &&
    !options.skipDedupe &&
    options.origin !== 'pre_restore' &&
    options.origin !== 'manual_checkpoint' &&
    latest.contentHash === contentHash
  ) {
    return CaseVersionSnapshotSchema.parse(latest);
  }

  const clonedFacts = cloneFactsWithTimestamps(record.facts, true, options.createdAt);
  const draftSnapshot: CaseVersionSnapshot = CaseVersionSnapshotSchema.parse({
    id: makeLocalId('snap'),
    caseId: record.id,
    caseRef: record.caseRef,
    title: record.title,
    caseStatus: record.status,
    caseType: record.caseType,
    localRevision: record.localRevision,
    facts: clonedFacts,
    contentHash,
    origin: options.origin,
    summaryLabel: options.summaryLabel.slice(0, 200),
    restoredFromSnapshotId: options.restoredFromSnapshotId ?? null,
    isProtected: Boolean(options.isProtected ?? options.origin === 'pre_restore'),
    sizeBytes: utf8ByteLength({ title: record.title, facts: clonedFacts }),
    createdAt: options.createdAt,
  });

  await database.caseSnapshots.put(draftSnapshot);

  // Prune excess non-protected snapshots oldest-first
  const maxRetention = options.maxRetention ?? 10;
  const allAfter = [...existingForCase, draftSnapshot].sort(
    (a, b) => b.localRevision - a.localRevision || b.createdAt.localeCompare(a.createdAt),
  );
  const unprotected = allAfter.filter((s) => !s.isProtected);
  if (allAfter.length > maxRetention && unprotected.length > 0) {
    const excessCount = allAfter.length - maxRetention;
    const oldestUnprotected = [...unprotected].reverse().slice(0, excessCount);
    for (const victim of oldestUnprotected) {
      if (victim.id !== draftSnapshot.id) {
        await database.caseSnapshots.delete(victim.id);
      }
    }
  }

  return draftSnapshot;
}

/**
 * Ensures bundled template definitions are snapshotted in IndexedDB for deterministic offline rendering.
 */
export async function ensureTemplateSnapshots(database: CaseQuillLocalDB = db): Promise<void> {
  const now = new Date().toISOString();
  await withQuotaGuard(() =>
    database.transaction('rw', database.templateSnapshots, async () => {
      for (const tpl of ALL_TEMPLATES) {
        const key = `${tpl.templateId}@v${tpl.version}`;
        const existing = await database.templateSnapshots.get(key);
        if (!existing) {
          await database.templateSnapshots.put({
            key,
            templateId: tpl.templateId,
            version: tpl.version,
            definition: tpl,
            cachedAt: now,
          });
        }
      }
    }),
  );
}

export async function listLocalCases(database: CaseQuillLocalDB = db): Promise<LocalCaseRecord[]> {
  const records = await database.cases.orderBy('updatedAt').reverse().toArray();
  return records.map((rec) => LocalCaseRecordSchema.parse(rec));
}

export async function getLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord | undefined> {
  const record = await database.cases.get(caseId);
  return record ? LocalCaseRecordSchema.parse(record) : undefined;
}

export async function listPendingSyncOperations(
  database: CaseQuillLocalDB = db,
): Promise<SyncOperation[]> {
  const ops = await database.syncOperations.orderBy('createdAt').reverse().toArray();
  return ops.map((op) => SyncOperationSchema.parse(op));
}

export async function createCaseSnapshot(
  caseId: string,
  options?: {
    origin?: SnapshotOrigin;
    summaryLabel?: string;
    isProtected?: boolean;
    restoredFromSnapshotId?: string | null;
    maxRetention?: number;
    skipDedupe?: boolean;
  },
  database: CaseQuillLocalDB = db,
): Promise<CaseVersionSnapshot> {
  const record = await database.cases.get(caseId);
  if (!record) {
    throw new Error(`CASE_NOT_FOUND: ${caseId}`);
  }
  const now = new Date().toISOString();
  return withQuotaGuard(() =>
    database.transaction('rw', database.caseSnapshots, async () =>
      appendCaseSnapshotInTx(database, LocalCaseRecordSchema.parse(record), {
        origin: options?.origin ?? 'manual_checkpoint',
        summaryLabel:
          options?.summaryLabel ?? `Checkpoint at revision v${record.localRevision}`,
        isProtected: options?.isProtected ?? true,
        restoredFromSnapshotId: options?.restoredFromSnapshotId ?? null,
        maxRetention: options?.maxRetention,
        skipDedupe: options?.skipDedupe,
        createdAt: now,
      }),
    ),
  );
}

export async function listCaseSnapshots(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<CaseVersionSnapshot[]> {
  const rows = await database.caseSnapshots.where('caseId').equals(caseId).toArray();
  rows.sort((a, b) => b.localRevision - a.localRevision || b.createdAt.localeCompare(a.createdAt));
  return rows.map((row) => CaseVersionSnapshotSchema.parse(row));
}

export async function toggleSnapshotProtection(
  snapshotId: string,
  isProtected: boolean,
  database: CaseQuillLocalDB = db,
): Promise<CaseVersionSnapshot> {
  const existing = await database.caseSnapshots.get(snapshotId);
  if (!existing) {
    throw new Error(`SNAPSHOT_NOT_FOUND: ${snapshotId}`);
  }
  const updated = CaseVersionSnapshotSchema.parse({
    ...existing,
    isProtected,
  });
  await withQuotaGuard(() => database.caseSnapshots.put(updated));
  return updated;
}

/**
 * Restores a case safely to an earlier version snapshot.
 * Always writes a protected `pre_restore` snapshot of the current state first so restoration is 100% reversible.
 */
export async function restoreCaseFromSnapshot(
  caseId: string,
  snapshotId: string,
  options?: { maxRetention?: number },
  database: CaseQuillLocalDB = db,
): Promise<{ restoredCase: LocalCaseRecord; safetySnapshot: CaseVersionSnapshot }> {
  const existing = await database.cases.get(caseId);
  if (!existing) {
    throw new Error(`CASE_NOT_FOUND: ${caseId}`);
  }
  const target = await database.caseSnapshots.get(snapshotId);
  if (!target || target.caseId !== caseId) {
    throw new Error(`SNAPSHOT_NOT_FOUND: ${snapshotId}`);
  }

  const now = new Date().toISOString();
  const nextRevision = existing.localRevision + 1;
  const restoredFacts = cloneFactsWithTimestamps(target.facts, true, now);

  const restoredCase = LocalCaseRecordSchema.parse({
    ...existing,
    title: target.title,
    status: target.caseStatus,
    saveState: 'saved_on_phone',
    localRevision: nextRevision,
    facts: restoredFacts,
    updatedAt: now,
  });

  let safetySnapshot!: CaseVersionSnapshot;
  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.caseSnapshots,
      database.localRevisions,
      database.syncOperations,
      async () => {
        safetySnapshot = await appendCaseSnapshotInTx(database, existing, {
          origin: 'pre_restore',
          summaryLabel: `Safety snapshot before restoring v${target.localRevision}`,
          isProtected: true,
          maxRetention: options?.maxRetention ?? 20,
          skipDedupe: true,
          createdAt: now,
        });
        await database.cases.put(restoredCase);
        await database.localRevisions.add({
          caseId,
          localRevision: nextRevision,
          changedFieldId: `__restored_from:${target.id}__`,
          savedAt: now,
        });
        await enqueueLocalSyncOperation(
          database,
          'case',
          caseId,
          existing.serverVersion,
          nextRevision,
          now,
        );
        await appendCaseSnapshotInTx(database, restoredCase, {
          origin: 'milestone',
          summaryLabel: `Restored to revision v${target.localRevision}`,
          restoredFromSnapshotId: target.id,
          isProtected: false,
          maxRetention: options?.maxRetention ?? 20,
          skipDedupe: true,
          createdAt: new Date(Date.now() + 1).toISOString(),
        });
      },
    ),
  );

  return { restoredCase, safetySnapshot };
}

/**
 * Creates a brand-new local Medicine Long Case, Short Case, or 90-Second Quick Note.
 * Zero preselected normal findings: facts start empty (all fields resolve to `not_entered`).
 */
export async function createNewLocalCase(
  caseType: CaseType,
  database: CaseQuillLocalDB = db,
  templateId?: string,
): Promise<LocalCaseRecord> {
  const now = new Date().toISOString();
  const template = resolveTemplateForCaseType(caseType, templateId);
  const effectiveCaseType: CaseType = template.caseType;
  const existingRefs = await getExistingCaseRefs(database);

  const record: LocalCaseRecord = LocalCaseRecordSchema.parse({
    id: makeLocalId('case'),
    caseRef: generateCaseRef(effectiveCaseType, existingRefs),
    title: '',
    templateId: template.templateId,
    templateVersion: template.version,
    caseType: effectiveCaseType,
    status: 'draft',
    saveState: 'saved_on_phone',
    isSyntheticSample: false,
    derivedFromSampleId: null,
    localRevision: 1,
    serverVersion: 0,
    facts: {},
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: now,
    updatedAt: now,
  });

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        await database.cases.put(record);
        await database.localRevisions.add({
          caseId: record.id,
          localRevision: 1,
          changedFieldId: '__created__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(database, 'case', record.id, 0, 1, now);
        await appendCaseSnapshotInTx(database, record, {
          origin: 'milestone',
          summaryLabel: 'Initial draft created',
          createdAt: now,
        });
      },
    ),
  );

  return record;
}

/**
 * Clones a synthetic sample (`PRIMARY_SYNTHETIC_CASE` or `SYNTHETIC_SHORT_CASE`) into a separate editable local copy.
 * Never mutates the bundled synthetic fixture.
 */
export async function cloneSyntheticSampleAsLocalCopy(
  sample: LocalCaseRecord = PRIMARY_SYNTHETIC_CASE,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  const now = new Date().toISOString();
  const existingRefs = await getExistingCaseRefs(database);
  const clonedFacts: Record<string, CaseFact> = {};
  for (const [key, fact] of Object.entries(sample.facts)) {
    clonedFacts[key] = CaseFactSchema.parse({
      ...fact,
      value: Array.isArray(fact.value) ? fact.value.map((item) => ({ ...item })) : fact.value,
      source: 'user_manual',
      updatedAt: now,
    });
  }

  const rawTitle = `${sample.title} (Local copy)`.slice(0, 200);

  const copyRecord: LocalCaseRecord = LocalCaseRecordSchema.parse({
    id: makeLocalId('copy'),
    caseRef: generateCaseRef(sample.caseType, existingRefs),
    title: rawTitle,
    templateId: sample.templateId,
    templateVersion: sample.templateVersion,
    caseType: sample.caseType,
    status: 'in_progress',
    saveState: 'saved_on_phone',
    isSyntheticSample: false,
    derivedFromSampleId: sample.id,
    localRevision: 1,
    serverVersion: 0,
    facts: clonedFacts,
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: now,
    updatedAt: now,
  });

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        await database.cases.put(copyRecord);
        await database.localRevisions.add({
          caseId: copyRecord.id,
          localRevision: 1,
          changedFieldId: '__cloned_from_sample__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(database, 'case', copyRecord.id, 0, 1, now);
        await appendCaseSnapshotInTx(database, copyRecord, {
          origin: 'milestone',
          summaryLabel: 'Cloned from guided practice case',
          createdAt: now,
        });
      },
    ),
  );

  return copyRecord;
}

/**
 * Duplicates an existing local user case into a separate editable local copy.
 */
export async function duplicateLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  const source = await database.cases.get(caseId);
  if (!source) {
    throw new Error(`CASE_NOT_FOUND: ${caseId}`);
  }
  const now = new Date().toISOString();
  const existingRefs = await getExistingCaseRefs(database);
  const clonedFacts = cloneFactsWithTimestamps(source.facts, false, now);

  const baseTitle = source.title.trim() || source.caseRef;
  const duplicate: LocalCaseRecord = LocalCaseRecordSchema.parse({
    ...source,
    id: makeLocalId('dup'),
    caseRef: generateCaseRef(source.caseType, existingRefs),
    title: `${baseTitle} (Copy)`.slice(0, 200),
    status: 'in_progress',
    saveState: 'saved_on_phone',
    isSyntheticSample: false,
    localRevision: 1,
    serverVersion: 0,
    facts: clonedFacts,
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: now,
    updatedAt: now,
  });

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        await database.cases.put(duplicate);
        await database.localRevisions.add({
          caseId: duplicate.id,
          localRevision: 1,
          changedFieldId: '__duplicated__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(database, 'case', duplicate.id, 0, 1, now);
        await appendCaseSnapshotInTx(database, duplicate, {
          origin: 'milestone',
          summaryLabel: 'Duplicated from local case',
          createdAt: now,
        });
      },
    ),
  );

  return duplicate;
}

/**
 * V1 Conflict Preservation Policy (PRD Section 7):
 * When optimistic version numbers mismatch, NEVER silently overwrite.
 * Preserve the original case AND save the incoming local revision as a clearly labeled duplicate draft
 * with exact PRD saveState `conflict_saved_as_copy` ("Conflict saved as a copy").
 */
export async function preserveConflictAsDuplicateCopy(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  const source = await database.cases.get(caseId);
  if (!source) {
    throw new Error(`CASE_NOT_FOUND: ${caseId}`);
  }
  const now = new Date().toISOString();
  const existingRefs = await getExistingCaseRefs(database);
  const clonedFacts = cloneFactsWithTimestamps(source.facts, false, now);

  const baseTitle = source.title.trim() || source.caseRef;
  const conflictCopy: LocalCaseRecord = LocalCaseRecordSchema.parse({
    ...source,
    id: makeLocalId('conflict'),
    caseRef: generateCaseRef(source.caseType, existingRefs),
    title: `${baseTitle} [Conflict copy]`.slice(0, 200),
    status: 'in_progress',
    saveState: 'conflict_saved_as_copy',
    isSyntheticSample: false,
    localRevision: 1,
    serverVersion: 0,
    facts: clonedFacts,
    createdAt: now,
    updatedAt: now,
  });

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.caseSnapshots,
      async () => {
        await database.cases.put(conflictCopy);
        await database.localRevisions.add({
          caseId: conflictCopy.id,
          localRevision: 1,
          changedFieldId: '__conflict_saved_as_copy__',
          savedAt: now,
        });
        await appendCaseSnapshotInTx(database, conflictCopy, {
          origin: 'conflict_backup',
          summaryLabel: 'Conflict copy created',
          isProtected: true,
          createdAt: now,
        });
      },
    ),
  );

  return conflictCopy;
}

/**
 * Persists a single clinical fact change immediately to IndexedDB with append-only local revision log
 * and sync queue entry. Always writes explicit `saveState: 'saved_on_phone'`.
 */
export async function updateCaseFact(
  caseId: string,
  fieldId: string,
  nextFact: Omit<CaseFact, 'fieldId' | 'source' | 'updatedAt'>,
  database: CaseQuillLocalDB = db,
  options?: { maxSnapshotRetention?: number },
): Promise<LocalCaseRecord> {
  return withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        const existing = await database.cases.get(caseId);
        if (!existing) {
          throw new Error(`CASE_NOT_FOUND: ${caseId}`);
        }

        const now = new Date().toISOString();
        const validatedFact = CaseFactSchema.parse({
          ...nextFact,
          fieldId,
          source: 'user_manual',
          updatedAt: now,
        });

        const nextRevision = existing.localRevision + 1;
        const nextStatus = existing.status === 'draft' ? 'in_progress' : existing.status;

        const updatedRecord: LocalCaseRecord = LocalCaseRecordSchema.parse({
          ...existing,
          status: nextStatus,
          saveState: 'saved_on_phone',
          localRevision: nextRevision,
          facts: {
            ...existing.facts,
            [fieldId]: validatedFact,
          },
          updatedAt: now,
        });

        await database.cases.put(updatedRecord);
        await database.localRevisions.add({
          caseId,
          localRevision: nextRevision,
          changedFieldId: fieldId,
          savedAt: now,
        });
        await enqueueLocalSyncOperation(
          database,
          'case_fact',
          caseId,
          existing.serverVersion,
          nextRevision,
          now,
        );
        if (nextRevision === 2 || nextRevision % 5 === 0) {
          await appendCaseSnapshotInTx(database, updatedRecord, {
            origin: 'milestone',
            summaryLabel: `Revision v${nextRevision} (${fieldId.split('.').pop() ?? fieldId})`,
            maxRetention: options?.maxSnapshotRetention,
            createdAt: now,
          });
        }

        return updatedRecord;
      },
    ),
  );
}

export async function updateCaseMeta(
  caseId: string,
  patch: Partial<
    Pick<
      LocalCaseRecord,
      'title' | 'status' | 'openedCaseSheet' | 'acknowledgedMissingInfo' | 'exportedOrCopied'
    >
  >,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  return withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        const existing = await database.cases.get(caseId);
        if (!existing) {
          throw new Error(`CASE_NOT_FOUND: ${caseId}`);
        }

        const now = new Date().toISOString();
        const nextRevision = existing.localRevision + 1;
        const safePatch = {
          ...patch,
          ...(typeof patch.title === 'string' ? { title: patch.title.slice(0, 200) } : {}),
        };

        const updatedRecord: LocalCaseRecord = LocalCaseRecordSchema.parse({
          ...existing,
          ...safePatch,
          saveState: 'saved_on_phone',
          localRevision: nextRevision,
          updatedAt: now,
        });

        await database.cases.put(updatedRecord);
        await database.localRevisions.add({
          caseId,
          localRevision: nextRevision,
          changedFieldId: '__meta__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(
          database,
          'case',
          caseId,
          existing.serverVersion,
          nextRevision,
          now,
        );
        if (patch.status === 'archived' || patch.title !== undefined || nextRevision % 5 === 0) {
          await appendCaseSnapshotInTx(database, updatedRecord, {
            origin: 'milestone',
            summaryLabel:
              patch.status === 'archived'
                ? 'Archived case milestone'
                : patch.title !== undefined
                  ? 'Title updated'
                  : `Revision v${nextRevision}`,
            createdAt: now,
          });
        }

        return updatedRecord;
      },
    ),
  );
}

export async function archiveLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  return updateCaseMeta(caseId, { status: 'archived' }, database);
}

export async function restoreLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  return updateCaseMeta(caseId, { status: 'in_progress' }, database);
}

/**
 * Converts a 90-Second Quick Note into a full Medicine Long Case while preserving every entered fact
 * and leaving newly added long-case fields strictly `not_entered`.
 */
export async function convertQuickNoteToLongCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  return withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.caseSnapshots,
      async () => {
        const existing = await database.cases.get(caseId);
        if (!existing) {
          throw new Error(`CASE_NOT_FOUND: ${caseId}`);
        }
        if (existing.caseType === 'long') {
          return LocalCaseRecordSchema.parse(existing);
        }

        const now = new Date().toISOString();
        const nextRevision = existing.localRevision + 1;

        const converted: LocalCaseRecord = LocalCaseRecordSchema.parse({
          ...existing,
          caseType: 'long',
          templateId: MEDICINE_LONG_CASE_V1.templateId,
          templateVersion: MEDICINE_LONG_CASE_V1.version,
          status: existing.status === 'draft' ? 'in_progress' : existing.status,
          saveState: 'saved_on_phone',
          localRevision: nextRevision,
          updatedAt: now,
        });

        await database.cases.put(converted);
        await database.localRevisions.add({
          caseId,
          localRevision: nextRevision,
          changedFieldId: '__converted_to_long_case__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(
          database,
          'case',
          caseId,
          existing.serverVersion,
          nextRevision,
          now,
        );
        await appendCaseSnapshotInTx(database, converted, {
          origin: 'milestone',
          summaryLabel: 'Converted Quick Note to Medicine Long Case',
          isProtected: true,
          createdAt: now,
        });

        return converted;
      },
    ),
  );
}

/**
 * Soft-deletes a local case into `deletedCases` (Trash) for safe recovery before expiry.
 * `getLocalCase(caseId)` immediately returns undefined while Trash recovery preserves the full record and snapshots.
 */
export async function deleteLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
  options?: { recoveryDays?: number; reason?: string },
): Promise<void> {
  const now = new Date();
  const recoveryDays = options?.recoveryDays ?? 30;
  const expiresAt = new Date(now.getTime() + recoveryDays * 86_400_000).toISOString();

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.deletedCases,
      database.syncOperations,
      async () => {
        const existing = await database.cases.get(caseId);
        if (existing) {
          const trashRecord = LocalDeletedCaseSchema.parse({
            caseId: existing.id,
            record: existing,
            deletedAt: now.toISOString(),
            expiresAt,
            deleteReason: (options?.reason ?? 'user_deleted').slice(0, 160),
          });
          await database.deletedCases.put(trashRecord);
        }
        await database.cases.delete(caseId);
        await database.syncOperations.where('entityId').equals(caseId).delete();
      },
    ),
  );
}

export async function listDeletedCases(
  database: CaseQuillLocalDB = db,
): Promise<LocalDeletedCase[]> {
  const nowIso = new Date().toISOString();
  const rows = await database.deletedCases.orderBy('deletedAt').reverse().toArray();
  return rows
    .map((r) => LocalDeletedCaseSchema.parse(r))
    .filter((r) => r.expiresAt > nowIso);
}

export async function restoreDeletedLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  const deleted = await database.deletedCases.get(caseId);
  if (!deleted) {
    throw new Error(`DELETED_CASE_NOT_FOUND: ${caseId}`);
  }
  const now = new Date().toISOString();
  const existingRefs = await getExistingCaseRefs(database);
  const nextCaseRef = existingRefs.has(deleted.record.caseRef)
    ? generateCaseRef(deleted.record.caseType, existingRefs)
    : deleted.record.caseRef;

  const restored = LocalCaseRecordSchema.parse({
    ...deleted.record,
    caseRef: nextCaseRef,
    saveState: 'saved_on_phone',
    localRevision: deleted.record.localRevision + 1,
    updatedAt: now,
  });

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.deletedCases,
      database.localRevisions,
      database.syncOperations,
      async () => {
        await database.cases.put(restored);
        await database.deletedCases.delete(caseId);
        await database.localRevisions.add({
          caseId,
          localRevision: restored.localRevision,
          changedFieldId: '__restored_from_trash__',
          savedAt: now,
        });
        await enqueueLocalSyncOperation(
          database,
          'case',
          caseId,
          restored.serverVersion,
          restored.localRevision,
          now,
        );
      },
    ),
  );

  return restored;
}

export async function permanentlyDeleteLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<void> {
  await database.transaction(
    'rw',
    database.cases,
    database.deletedCases,
    database.caseSnapshots,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.delete(caseId);
      await database.deletedCases.delete(caseId);
      await database.caseSnapshots.where('caseId').equals(caseId).delete();
      await database.localRevisions.where('caseId').equals(caseId).delete();
      await database.syncOperations.where('entityId').equals(caseId).delete();
    },
  );
}

export async function purgeExpiredDeletedCases(
  database: CaseQuillLocalDB = db,
): Promise<number> {
  const nowIso = new Date().toISOString();
  const expired = await database.deletedCases.where('expiresAt').belowOrEqual(nowIso).toArray();
  for (const row of expired) {
    await permanentlyDeleteLocalCase(row.caseId, database);
  }
  return expired.length;
}

function detectDeviceMeta(): { deviceName: string; platform: string; browser: string } {
  if (typeof navigator === 'undefined') {
    return {
      deviceName: 'Local Test Runtime',
      platform: 'Node',
      browser: 'Vitest',
    };
  }
  const ua = navigator.userAgent || '';
  const platform = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'iOS'
      : /Mac OS X/i.test(ua)
        ? 'macOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Browser';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
        ? 'Safari'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : 'Web Browser';
  return {
    deviceName: `${browser} on ${platform}`,
    platform,
    browser,
  };
}

export async function ensureCurrentDevice(
  deviceNameOverride?: string,
  database: CaseQuillLocalDB = db,
): Promise<RegisteredDevice> {
  const now = new Date().toISOString();
  const meta = detectDeviceMeta();

  return await withQuotaGuard(() =>
    database.transaction('rw', database.devices, async () => {
      const all = await database.devices.toArray();
      const activeCurrentRows = all.filter((d) => d.isCurrent && !d.revokedAt);
      const current = activeCurrentRows[0];

      // Clean up any duplicate current-device rows left by concurrent StrictMode calls
      for (const extra of activeCurrentRows.slice(1)) {
        await database.devices.delete(extra.deviceId);
      }

      const updated = RegisteredDeviceSchema.parse({
        deviceId: current?.deviceId ?? `dev-${makeUuid()}`,
        deviceName: deviceNameOverride?.trim() || current?.deviceName || meta.deviceName,
        platform: meta.platform,
        browser: meta.browser,
        lastActiveAt: now,
        isCurrent: true,
        revokedAt: null,
      });

      await database.devices.put(updated);
      return updated;
    }),
  );
}

export async function listLocalDevices(
  database: CaseQuillLocalDB = db,
): Promise<RegisteredDevice[]> {
  const rows = await database.devices.orderBy('lastActiveAt').reverse().toArray();
  return rows.map((r) => RegisteredDeviceSchema.parse(r));
}

export async function revokeLocalDevice(
  deviceId: string,
  database: CaseQuillLocalDB = db,
): Promise<RegisteredDevice | undefined> {
  const existing = await database.devices.get(deviceId);
  if (!existing) return undefined;
  const revoked = RegisteredDeviceSchema.parse({
    ...existing,
    isCurrent: false,
    revokedAt: new Date().toISOString(),
  });
  await database.devices.put(revoked);
  return revoked;
}

export async function inspectLocalStorageFootprint(
  softCaseLimit = 150,
  database: CaseQuillLocalDB = db,
): Promise<LocalStorageFootprint> {
  const [cases, snapshots, deletedCases, revisions, syncOps, consents, feedback, backups] =
    await Promise.all([
      database.cases.toArray(),
      database.caseSnapshots.toArray(),
      database.deletedCases.toArray(),
      database.localRevisions.toArray(),
      database.syncOperations.toArray(),
      database.consentRecords.toArray(),
      database.sectionFeedback.toArray(),
      database.localBackups.toArray(),
    ]);

  const casesBytes = utf8ByteLength(cases);
  const snapshotsBytes = utf8ByteLength(snapshots);
  const deletedBytes = utf8ByteLength(deletedCases);
  const revisionsBytes = utf8ByteLength(revisions);
  const otherBytes = utf8ByteLength({ syncOps, consents, feedback, backups });
  const totalUsedBytes = casesBytes + snapshotsBytes + deletedBytes + revisionsBytes + otherBytes;

  let browserUsageBytes: number | null = null;
  let browserQuotaBytes: number | null = null;
  let isPersistentStorage: boolean | null = null;

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      browserUsageBytes = typeof est.usage === 'number' ? est.usage : null;
      browserQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      isPersistentStorage = await navigator.storage.persisted();
    }
  } catch {
    // Graceful degradation when Storage API is restricted
  }

  const userCases = cases.filter((c) => !c.isSyntheticSample);
  const draftCaseCount = userCases.filter((c) => c.status !== 'archived').length;
  const archivedCaseCount = userCases.filter((c) => c.status === 'archived').length;

  const isApproachingSoftLimit = userCases.length >= Math.round(softCaseLimit * 0.85);
  const isNearlyFullQuota =
    browserUsageBytes !== null && browserQuotaBytes !== null && browserQuotaBytes > 0
      ? browserUsageBytes / browserQuotaBytes >= 0.8
      : false;

  return {
    activeCaseCount: userCases.length,
    draftCaseCount,
    archivedCaseCount,
    deletedCaseCount: deletedCases.length,
    snapshotCount: snapshots.length,
    pendingSyncCount: syncOps.filter((op) => op.status !== 'synced').length,
    backupHistoryCount: backups.length,
    casesBytes,
    snapshotsBytes,
    deletedBytes,
    revisionsBytes,
    otherBytes,
    totalUsedBytes,
    browserUsageBytes,
    browserQuotaBytes,
    isPersistentStorage,
    softCaseLimit,
    isApproachingSoftLimit,
    isNearlyFullQuota,
  };
}

export async function listConsentRecords(
  database: CaseQuillLocalDB = db,
): Promise<LocalConsentRecord[]> {
  const items = await database.consentRecords.toArray();
  return items.map((item) => LocalConsentRecordSchema.parse(item));
}

export async function saveConsentDecision(
  purpose: ConsentPurpose,
  decision: 'granted' | 'denied' | 'withdrawn',
  noticeVersion = 'privacy-notice-v1.0-draft',
  database: CaseQuillLocalDB = db,
): Promise<LocalConsentRecord> {
  const now = new Date().toISOString();
  const record = LocalConsentRecordSchema.parse({
    purpose,
    noticeVersion,
    decision,
    capturedAt: now,
    withdrawnAt: decision === 'withdrawn' ? now : null,
  });
  await withQuotaGuard(() => database.consentRecords.put(record));
  return record;
}

export async function submitSectionFeedback(
  input: Omit<SectionFeedback, 'id' | 'createdAt'>,
  database: CaseQuillLocalDB = db,
): Promise<SectionFeedback> {
  const entry = SectionFeedbackSchema.parse({
    ...input,
    id: makeLocalId('fb'),
    note: input.note.trim().slice(0, 400),
    createdAt: new Date().toISOString(),
  });
  await withQuotaGuard(() => database.sectionFeedback.put(entry));
  return entry;
}

export async function listSectionFeedback(
  database: CaseQuillLocalDB = db,
): Promise<SectionFeedback[]> {
  const rows = await database.sectionFeedback.orderBy('createdAt').reverse().toArray();
  return rows.map((r) => SectionFeedbackSchema.parse(r));
}

/**
 * Legacy v2 export retained for full compatibility.
 */
export async function exportAllLocalCasesJson(database: CaseQuillLocalDB = db): Promise<string> {
  const [cases, consentRecords, sectionFeedback, pendingSyncOperations] = await Promise.all([
    listLocalCases(database),
    listConsentRecords(database),
    listSectionFeedback(database),
    listPendingSyncOperations(database),
  ]);
  return JSON.stringify(
    {
      schema: 'casequill.local_export.v2',
      exportedAt: new Date().toISOString(),
      notice:
        'Local browser drafts exported from CaseQuill prototype. Verify de-identification before sharing.',
      cases,
      consentRecords,
      sectionFeedback,
      pendingSyncOperationCount: pendingSyncOperations.length,
    },
    null,
    2,
  );
}

/**
 * Portable v3 Backup JSON with SHA-256 tamper verification, Trash items, and Milestone Snapshots.
 * Always free for every user (Zero paywall on export & restore).
 */
export async function exportPortableBackupV3Json(database: CaseQuillLocalDB = db): Promise<{
  json: string;
  metadata: LocalBackupRecord;
}> {
  const [cases, deletedCases, rawSnapshots, consentRecords, sectionFeedback, pendingSyncOperations] =
    await Promise.all([
      listLocalCases(database),
      listDeletedCases(database),
      database.caseSnapshots.orderBy('createdAt').reverse().toArray(),
      listConsentRecords(database),
      listSectionFeedback(database),
      listPendingSyncOperations(database),
    ]);

  const snapshots = rawSnapshots.map((s) => CaseVersionSnapshotSchema.parse(s));
  const integritySha256 = await computeBackupDigestPayload({
    cases,
    deletedCases,
    snapshots,
  });

  const backupId = makeLocalId('bak');
  const exportedAt = new Date().toISOString();

  const payload = LocalBackupExportV3Schema.parse({
    schema: 'casequill.local_export.v3',
    backupId,
    exportedAt,
    integritySha256,
    notice:
      'CaseQuill portable backup (v3, SHA-256 verified). Verify de-identification before sharing.',
    cases,
    deletedCases,
    snapshots,
    consentRecords,
    sectionFeedback,
    pendingSyncOperationCount: pendingSyncOperations.length,
  });

  const json = JSON.stringify(payload, null, 2);
  const metadata: LocalBackupRecord = {
    backupId,
    schema: 'casequill.local_export.v3',
    integritySha256,
    caseCount: cases.length,
    snapshotCount: snapshots.length,
    deletedCount: deletedCases.length,
    sizeBytes: utf8ByteLength(json),
    createdAt: exportedAt,
  };

  await withQuotaGuard(() => database.localBackups.put(metadata));
  return { json, metadata };
}

export async function listLocalBackupHistory(
  database: CaseQuillLocalDB = db,
): Promise<LocalBackupRecord[]> {
  return database.localBackups.orderBy('createdAt').reverse().toArray();
}

export async function previewBackupRestore(
  rawJson: string,
  database: CaseQuillLocalDB = db,
): Promise<ParsedBackupPreview> {
  const existingCases = await listLocalCases(database);
  return parseAndValidateBackupJson(rawJson, existingCases);
}

export async function applyBackupRestoreImport(
  rawJson: string,
  mode: 'import_missing_only' | 'duplicate_conflicts_as_copies',
  database: CaseQuillLocalDB = db,
): Promise<{
  importedCount: number;
  duplicatedConflictCount: number;
  skippedCount: number;
  importedSnapshotsCount: number;
  importedDeletedCount: number;
}> {
  const preview = await previewBackupRestore(rawJson, database);
  if (!preview.valid) {
    throw new Error(preview.errorMessage || 'BACKUP_VALIDATION_FAILED');
  }

  const existingCases = await listLocalCases(database);
  const existingIds = new Set(existingCases.map((c) => c.id));
  const existingRefs = new Set(existingCases.map((c) => c.caseRef));
  const now = new Date().toISOString();

  let importedCount = 0;
  let duplicatedConflictCount = 0;
  let skippedCount = 0;
  let importedSnapshotsCount = 0;
  let importedDeletedCount = 0;

  await withQuotaGuard(() =>
    database.transaction(
      'rw',
      database.cases,
      database.caseSnapshots,
      database.deletedCases,
      database.localRevisions,
      database.syncOperations,
      async () => {
        const idRemap = new Map<string, string>();

        for (const incoming of preview.cases) {
          const isDuplicate = existingIds.has(incoming.id) || existingRefs.has(incoming.caseRef);

          if (!isDuplicate) {
            const safeRecord = LocalCaseRecordSchema.parse({
              ...incoming,
              saveState: 'saved_on_phone',
              serverVersion: 0,
            });
            await database.cases.put(safeRecord);
            existingIds.add(safeRecord.id);
            existingRefs.add(safeRecord.caseRef);
            idRemap.set(incoming.id, safeRecord.id);
            await enqueueLocalSyncOperation(
              database,
              'case',
              safeRecord.id,
              0,
              safeRecord.localRevision,
              now,
            );
            importedCount += 1;
          } else if (mode === 'duplicate_conflicts_as_copies') {
            const freshId = makeLocalId('imp');
            const freshRef = generateCaseRef(incoming.caseType, existingRefs);
            const safeTitle = `${incoming.title.trim() || incoming.caseRef} (Imported copy)`.slice(0, 200);
            const copyRecord = LocalCaseRecordSchema.parse({
              ...incoming,
              id: freshId,
              caseRef: freshRef,
              title: safeTitle,
              saveState: 'saved_on_phone',
              serverVersion: 0,
              localRevision: 1,
              updatedAt: now,
            });
            await database.cases.put(copyRecord);
            existingIds.add(copyRecord.id);
            existingRefs.add(copyRecord.caseRef);
            idRemap.set(incoming.id, copyRecord.id);
            await enqueueLocalSyncOperation(database, 'case', copyRecord.id, 0, 1, now);
            await appendCaseSnapshotInTx(database, copyRecord, {
              origin: 'import',
              summaryLabel: 'Imported as conflict-safe copy',
              createdAt: now,
            });
            duplicatedConflictCount += 1;
          } else {
            skippedCount += 1;
          }
        }

        for (const snap of preview.snapshots) {
          const mappedCaseId = idRemap.get(snap.caseId);
          if (!mappedCaseId) continue;
          const existingSnap = await database.caseSnapshots.get(snap.id);
          if (!existingSnap || mappedCaseId !== snap.caseId) {
            const safeSnap = CaseVersionSnapshotSchema.parse({
              ...snap,
              id: mappedCaseId === snap.caseId ? snap.id : makeLocalId('snap'),
              caseId: mappedCaseId,
            });
            await database.caseSnapshots.put(safeSnap);
            importedSnapshotsCount += 1;
          }
        }

        for (const delItem of preview.deletedCases) {
          if (!(await database.deletedCases.get(delItem.caseId)) && !existingIds.has(delItem.caseId)) {
            await database.deletedCases.put(delItem);
            importedDeletedCount += 1;
          }
        }
      },
    ),
  );

  return {
    importedCount,
    duplicatedConflictCount,
    skippedCount,
    importedSnapshotsCount,
    importedDeletedCount,
  };
}

export async function clearAllLocalCases(database: CaseQuillLocalDB = db): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.cases,
      database.localRevisions,
      database.syncOperations,
      database.consentRecords,
      database.sectionFeedback,
      database.caseSnapshots,
      database.deletedCases,
      database.devices,
      database.localBackups,
    ],
    async () => {
      await database.cases.clear();
      await database.localRevisions.clear();
      await database.syncOperations.clear();
      await database.consentRecords.clear();
      await database.sectionFeedback.clear();
      await database.caseSnapshots.clear();
      await database.deletedCases.clear();
      await database.devices.clear();
      await database.localBackups.clear();
    },
  );
}
