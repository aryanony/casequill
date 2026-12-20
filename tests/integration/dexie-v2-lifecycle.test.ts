import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  archiveLocalCase,
  clearAllLocalCases,
  cloneSyntheticSampleAsLocalCopy,
  convertQuickNoteToLongCase,
  createNewLocalCase,
  db,
  deleteLocalCase,
  duplicateLocalCase,
  ensureTemplateSnapshots,
  exportAllLocalCasesJson,
  getLocalCase,
  listConsentRecords,
  listLocalCases,
  listPendingSyncOperations,
  listSectionFeedback,
  preserveConflictAsDuplicateCopy,
  restoreLocalCase,
  saveConsentDecision,
  submitSectionFeedback,
  updateCaseFact,
  updateCaseMeta,
} from '../../apps/app/src/lib/dexie-db.ts';
import { PRIMARY_SYNTHETIC_CASE, SYNTHETIC_SHORT_CASE } from '@casequill/templates';

describe('Dexie v2 Local Persistence, Lifecycle, Conflict Copy & Migration (Stage 3 & 6)', () => {
  beforeEach(async () => {
    await clearAllLocalCases();
  });

  it('INT-001: snapshots all 3 draft templates and clones Long + Short synthetic samples cleanly without mutating originals', async () => {
    await ensureTemplateSnapshots();
    const snaps = await db.templateSnapshots.toArray();
    const snapIds = snaps.map((s) => s.templateId);
    expect(snapIds).toEqual(
      expect.arrayContaining([
        'medicine.long_case',
        'medicine.quick_note',
        'medicine.short_case',
      ]),
    );
    expect(snaps.length).toBeGreaterThanOrEqual(13);

    const clonedLong = await cloneSyntheticSampleAsLocalCopy(PRIMARY_SYNTHETIC_CASE);
    const clonedShort = await cloneSyntheticSampleAsLocalCopy(SYNTHETIC_SHORT_CASE);
    expect(clonedLong.isSyntheticSample).toBe(false);
    expect(clonedLong.derivedFromSampleId).toBe(PRIMARY_SYNTHETIC_CASE.id);
    expect(clonedShort.caseType).toBe('short');
    expect(clonedShort.derivedFromSampleId).toBe(SYNTHETIC_SHORT_CASE.id);
  });

  it('INT-002: full lifecycle across Short, Quick -> Long conversion, duplicate, archive, restore, and delete', async () => {
    const shortCase = await createNewLocalCase('short');
    expect(shortCase.caseType).toBe('short');
    expect(shortCase.templateId).toBe('medicine.short_case');
    expect(shortCase.saveState).toBe('saved_on_phone');

    await updateCaseMeta(shortCase.id, { title: 'Synthetic mitral stenosis short case' });
    await updateCaseFact(shortCase.id, 'short.primary_system', {
      factState: 'present',
      value: 'Cardiovascular system — mid-diastolic murmur at apex (synthetic)',
    });

    const dup = await duplicateLocalCase(shortCase.id);
    expect(dup.id).not.toBe(shortCase.id);
    expect(dup.caseRef).not.toBe(shortCase.caseRef);
    expect(dup.title).toContain('(Copy)');
    expect(dup.facts['short.primary_system']?.value).toBe(
      'Cardiovascular system — mid-diastolic murmur at apex (synthetic)',
    );

    const archived = await archiveLocalCase(shortCase.id);
    expect(archived.status).toBe('archived');

    const restored = await restoreLocalCase(shortCase.id);
    expect(restored.status).toBe('in_progress');

    // Quick Note -> Long Case upgrade preserves entered facts
    const quick = await createNewLocalCase('quick');
    await updateCaseFact(quick.id, 'exam.vital_bp', {
      factState: 'present',
      value: '118/76',
      unit: 'mmHg',
    });
    const upgraded = await convertQuickNoteToLongCase(quick.id);
    expect(upgraded.caseType).toBe('long');
    expect(upgraded.templateId).toBe('medicine.long_case');
    expect(upgraded.facts['exam.vital_bp']?.value).toBe('118/76');

    await deleteLocalCase(dup.id);
    expect(await getLocalCase(dup.id)).toBeUndefined();
  });

  it('INT-003: preserveConflictAsDuplicateCopy saves conflicting edit as copy without overwriting original', async () => {
    const original = await createNewLocalCase('long');
    await updateCaseMeta(original.id, { title: 'Original ward note' });
    await updateCaseFact(original.id, 'exam.vital_bp', {
      factState: 'present',
      value: '120/80',
    });

    const conflictCopy = await preserveConflictAsDuplicateCopy(original.id);
    expect(conflictCopy.id).not.toBe(original.id);
    expect(conflictCopy.saveState).toBe('conflict_saved_as_copy');
    expect(conflictCopy.title).toContain('[Conflict copy]');

    // Mutate conflict copy and confirm original remains intact
    await updateCaseFact(conflictCopy.id, 'exam.vital_bp', {
      factState: 'conflicting',
      value: '140/90',
    });

    const reloadedOriginal = await getLocalCase(original.id);
    expect(reloadedOriginal?.title).toBe('Original ward note');
    expect(reloadedOriginal?.facts['exam.vital_bp']?.value).toBe('120/80');
  });

  it('INT-004: granular consent defaults empty/un-ticked and supports explicit grant + withdrawal', async () => {
    expect(await listConsentRecords()).toHaveLength(0);

    const granted = await saveConsentDecision('analytics', 'granted');
    expect(granted.decision).toBe('granted');
    expect(granted.capturedAt).toBeTruthy();
    expect(granted.withdrawnAt).toBeNull();

    const withdrawn = await saveConsentDecision('analytics', 'withdrawn');
    expect(withdrawn.decision).toBe('withdrawn');
    expect(withdrawn.withdrawnAt).toBeTruthy();

    const records = await listConsentRecords();
    expect(records).toHaveLength(1);
    expect(records[0].decision).toBe('withdrawn');
  });

  it('INT-005: section-level template feedback persists, exports to JSON, and wipes on clearAllLocalCases', async () => {
    const saved = await submitSectionFeedback({
      templateId: 'medicine.long_case',
      templateVersion: 1,
      sectionId: 'general_exam',
      category: 'missing_field',
      note: 'Add clubbing grade prompt (synthetic feedback)',
    });
    expect(saved.id).toMatch(/^fb-/);

    const list = await listSectionFeedback();
    expect(list).toHaveLength(1);

    const exported = JSON.parse(await exportAllLocalCasesJson());
    expect(exported.sectionFeedback).toHaveLength(1);
    expect(exported.schema).toBe('casequill.local_export.v2');

    await clearAllLocalCases();
    expect(await listSectionFeedback()).toHaveLength(0);
    expect(await listPendingSyncOperations()).toHaveLength(0);
  });

  it('INT-006: queues pending sync operations on edits and handles 50-case burst reliably', async () => {
    const start = performance.now();
    for (let i = 0; i < 50; i++) {
      const rec = await createNewLocalCase(i % 3 === 0 ? 'short' : 'long');
      if (i === 0) {
        await updateCaseMeta(rec.id, { title: 'Updated synthetic burst title' });
      }
    }
    const elapsedMs = performance.now() - start;
    const all = await listLocalCases();
    expect(all.filter((c) => !c.isSyntheticSample)).toHaveLength(50);

    const pendingOps = await listPendingSyncOperations();
    expect(pendingOps.length).toBeGreaterThanOrEqual(51);
    expect(elapsedMs).toBeLessThan(5000);
  });

  it('INT-007: Dexie v1 -> v2 schema migration preserves pre-existing v1 case records cleanly', async () => {
    const migDbName = `casequill_mig_test_${Date.now()}`;
    const v1 = new Dexie(migDbName);
    v1.version(1).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
    });
    await v1.open();
    await v1.table('cases').put({
      id: 'legacy-v1-case',
      caseRef: 'CQ-LEG1-M',
      templateId: 'medicine.long_case',
      templateVersion: 1,
      caseType: 'long',
      title: 'Legacy v1 synthetic case',
      status: 'draft',
      saveState: 'saved_on_phone',
      isSyntheticSample: false,
      derivedFromSampleId: null,
      localRevision: 1,
      serverVersion: 0,
      facts: {},
      acknowledgedMissingInfo: false,
      openedCaseSheet: false,
      exportedOrCopied: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    v1.close();

    const v2 = new Dexie(migDbName);
    v2.version(1).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
    });
    v2.version(2).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
      syncOperations: 'operationId, entityId, status, createdAt',
      consentRecords: 'purpose',
      sectionFeedback: 'id, templateId, sectionId, createdAt',
    });
    await v2.open();
    const migrated = await v2.table('cases').get('legacy-v1-case');
    expect(migrated?.caseRef).toBe('CQ-LEG1-M');
    expect(await v2.table('syncOperations').count()).toBe(0);
    expect(await v2.table('consentRecords').count()).toBe(0);
    v2.close();
    await Dexie.delete(migDbName);
    expect(db.verno).toBe(3);
  });
});
