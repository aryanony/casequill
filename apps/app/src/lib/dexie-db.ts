import Dexie, { type Table } from 'dexie';
import { generateCaseRef } from '@casequill/domain';
import {
  CaseFactSchema,
  LocalCaseRecordSchema,
  LocalConsentRecordSchema,
  SectionFeedbackSchema,
  SyncOperationSchema,
  type CaseFact,
  type CaseType,
  type ConsentPurpose,
  type LocalCaseRecord,
  type LocalConsentRecord,
  type SectionFeedback,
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

export class CaseQuillLocalDB extends Dexie {
  cases!: Table<LocalCaseRecord, string>;
  localRevisions!: Table<LocalRevisionRecord, number>;
  templateSnapshots!: Table<TemplateSnapshotRecord, string>;
  syncOperations!: Table<SyncOperation, string>;
  consentRecords!: Table<LocalConsentRecord, ConsentPurpose>;
  sectionFeedback!: Table<SectionFeedback, string>;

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

function resolveTemplateForCaseType(caseType: CaseType): TemplateDefinition {
  if (caseType === 'quick') return MEDICINE_QUICK_NOTE_V1;
  if (caseType === 'short') return MEDICINE_SHORT_CASE_V1;
  return MEDICINE_LONG_CASE_V1;
}

async function getExistingCaseRefs(database: CaseQuillLocalDB): Promise<Set<string>> {
  const existing = await database.cases.toArray();
  return new Set(existing.map((c) => c.caseRef));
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

/**
 * Ensures bundled template definitions are snapshotted in IndexedDB for deterministic offline rendering.
 */
export async function ensureTemplateSnapshots(database: CaseQuillLocalDB = db): Promise<void> {
  const now = new Date().toISOString();
  await database.transaction('rw', database.templateSnapshots, async () => {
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
  });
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

/**
 * Creates a brand-new local Medicine Long Case, Short Case, or 90-Second Quick Note.
 * Zero preselected normal findings: facts start empty (all fields resolve to `not_entered`).
 */
export async function createNewLocalCase(
  caseType: CaseType,
  database: CaseQuillLocalDB = db,
): Promise<LocalCaseRecord> {
  const now = new Date().toISOString();
  const template = resolveTemplateForCaseType(caseType);
  const existingRefs = await getExistingCaseRefs(database);

  const record: LocalCaseRecord = LocalCaseRecordSchema.parse({
    id: makeLocalId('case'),
    caseRef: generateCaseRef(caseType, existingRefs),
    title: '',
    templateId: template.templateId,
    templateVersion: template.version,
    caseType,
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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.put(record);
      await database.localRevisions.add({
        caseId: record.id,
        localRevision: 1,
        changedFieldId: '__created__',
        savedAt: now,
      });
      await enqueueLocalSyncOperation(database, 'case', record.id, 0, 1, now);
    },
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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.put(copyRecord);
      await database.localRevisions.add({
        caseId: copyRecord.id,
        localRevision: 1,
        changedFieldId: '__cloned_from_sample__',
        savedAt: now,
      });
      await enqueueLocalSyncOperation(database, 'case', copyRecord.id, 0, 1, now);
    },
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
  const clonedFacts: Record<string, CaseFact> = {};
  for (const [key, fact] of Object.entries(source.facts)) {
    clonedFacts[key] = CaseFactSchema.parse({
      ...fact,
      value: Array.isArray(fact.value) ? fact.value.map((item) => ({ ...item })) : fact.value,
      updatedAt: now,
    });
  }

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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.put(duplicate);
      await database.localRevisions.add({
        caseId: duplicate.id,
        localRevision: 1,
        changedFieldId: '__duplicated__',
        savedAt: now,
      });
      await enqueueLocalSyncOperation(database, 'case', duplicate.id, 0, 1, now);
    },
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
  const clonedFacts: Record<string, CaseFact> = {};
  for (const [key, fact] of Object.entries(source.facts)) {
    clonedFacts[key] = CaseFactSchema.parse({
      ...fact,
      value: Array.isArray(fact.value) ? fact.value.map((item) => ({ ...item })) : fact.value,
      updatedAt: now,
    });
  }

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

  await database.transaction('rw', database.cases, database.localRevisions, async () => {
    await database.cases.put(conflictCopy);
    await database.localRevisions.add({
      caseId: conflictCopy.id,
      localRevision: 1,
      changedFieldId: '__conflict_saved_as_copy__',
      savedAt: now,
    });
  });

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
): Promise<LocalCaseRecord> {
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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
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
    },
  );

  return updatedRecord;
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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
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
    },
  );

  return updatedRecord;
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

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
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
    },
  );

  return converted;
}

export async function deleteLocalCase(
  caseId: string,
  database: CaseQuillLocalDB = db,
): Promise<void> {
  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.delete(caseId);
      await database.localRevisions.where('caseId').equals(caseId).delete();
      await database.syncOperations.where('entityId').equals(caseId).delete();
    },
  );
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
  await database.consentRecords.put(record);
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
  await database.sectionFeedback.put(entry);
  return entry;
}

export async function listSectionFeedback(
  database: CaseQuillLocalDB = db,
): Promise<SectionFeedback[]> {
  const rows = await database.sectionFeedback.orderBy('createdAt').reverse().toArray();
  return rows.map((r) => SectionFeedbackSchema.parse(r));
}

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

export async function clearAllLocalCases(database: CaseQuillLocalDB = db): Promise<void> {
  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    database.consentRecords,
    database.sectionFeedback,
    async () => {
      await database.cases.clear();
      await database.localRevisions.clear();
      await database.syncOperations.clear();
      await database.consentRecords.clear();
      await database.sectionFeedback.clear();
    },
  );
}
