import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CaseQuillLocalDB,
  LocalStorageQuotaError,
  applyBackupRestoreImport,
  clearAllLocalCases,
  createCaseSnapshot,
  createNewLocalCase,
  db,
  deleteLocalCase,
  ensureCurrentDevice,
  exportPortableBackupV3Json,
  getLocalCase,
  inspectLocalStorageFootprint,
  isQuotaExceededError,
  listCaseSnapshots,
  listDeletedCases,
  listLocalBackupHistory,
  listLocalCases,
  listLocalDevices,
  permanentlyDeleteLocalCase,
  previewBackupRestore,
  purgeExpiredDeletedCases,
  restoreCaseFromSnapshot,
  restoreDeletedLocalCase,
  revokeLocalDevice,
  toggleSnapshotProtection,
  updateCaseFact,
  updateCaseMeta,
} from '../../apps/app/src/lib/dexie-db.ts';

describe('Stage 2-3: Dexie v3 History Snapshots, Safe Restore, Trash, Device Registry & Backups', () => {
  beforeEach(async () => {
    await clearAllLocalCases();
  });

  it('upgrades existing Dexie v2 data cleanly into v3 without losing cases', async () => {
    const migName = `casequill_v2_v3_${Date.now()}`;
    const v2Db = new Dexie(migName);
    v2Db.version(1).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
    });
    v2Db.version(2).stores({
      cases: 'id, caseRef, caseType, status, updatedAt',
      localRevisions: '++id, caseId, localRevision, savedAt',
      templateSnapshots: 'key, templateId, version',
      syncOperations: 'operationId, entityId, status, createdAt',
      consentRecords: 'purpose',
      sectionFeedback: 'id, templateId, sectionId, createdAt',
    });
    await v2Db.open();
    await v2Db.table('cases').put({
      id: 'case-v2-existing',
      caseRef: 'CQ-V2OK-M',
      title: 'Existing v2 Ward Case',
      templateId: 'medicine.long_case',
      templateVersion: 1,
      caseType: 'long',
      status: 'in_progress',
      saveState: 'saved_on_phone',
      isSyntheticSample: false,
      derivedFromSampleId: null,
      localRevision: 4,
      serverVersion: 0,
      facts: {},
      openedCaseSheet: false,
      acknowledgedMissingInfo: false,
      exportedOrCopied: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    });
    v2Db.close();

    const upgradedDb = new CaseQuillLocalDB(migName);
    await upgradedDb.open();
    expect(upgradedDb.verno).toBe(3);
    const preserved = await upgradedDb.cases.get('case-v2-existing');
    expect(preserved?.title).toBe('Existing v2 Ward Case');
    expect(await upgradedDb.caseSnapshots.count()).toBe(0);
    expect(await upgradedDb.deletedCases.count()).toBe(0);
    upgradedDb.close();
    await Dexie.delete(migName);
  });

  it('deduplicates identical snapshot content hashes and always saves a protected pre_restore snapshot on restore', async () => {
    const rec = await createNewLocalCase('long');
    await updateCaseMeta(rec.id, { title: 'Step 1: Ward admission draft' });
    await updateCaseFact(rec.id, 'exam.vital_bp', {
      factState: 'present',
      value: '110/70',
      unit: 'mmHg',
    });

    const manual1 = await createCaseSnapshot(rec.id, {
      origin: 'milestone',
      summaryLabel: 'Baseline vitals',
      skipDedupe: false,
    });
    // Saving a non-manual milestone with unchanged content deduplicates cleanly
    const deduped = await createCaseSnapshot(rec.id, {
      origin: 'milestone',
      summaryLabel: 'Duplicate attempt',
      skipDedupe: false,
    });
    expect(deduped.id).toBe(manual1.id);

    // Mutate title and BP further
    await updateCaseMeta(rec.id, { title: 'Step 2: Updated clinical title' });
    await updateCaseFact(rec.id, 'exam.vital_bp', {
      factState: 'present',
      value: '150/95',
      unit: 'mmHg',
    });

    // Restore back to manual1 snapshot
    const { restoredCase, safetySnapshot } = await restoreCaseFromSnapshot(rec.id, manual1.id);
    expect(restoredCase.title).toBe('Step 1: Ward admission draft');
    expect(restoredCase.facts['exam.vital_bp']?.value).toBe('110/70');
    expect(safetySnapshot.origin).toBe('pre_restore');
    expect(safetySnapshot.isProtected).toBe(true);
    expect(safetySnapshot.title).toBe('Step 2: Updated clinical title');

    // Pin/unpin milestone protection works
    const pinned = await toggleSnapshotProtection(manual1.id, true);
    expect(pinned.isProtected).toBe(true);

    const history = await listCaseSnapshots(rec.id);
    expect(history.length).toBeGreaterThanOrEqual(4);
    expect(history.some((s) => s.origin === 'pre_restore')).toBe(true);
  });

  it('soft-deletes cases into Trash for recovery and supports permanent deletion & expiry cleanup', async () => {
    const c1 = await createNewLocalCase('short');
    await updateCaseMeta(c1.id, { title: 'Trash recovery test case' });

    await deleteLocalCase(c1.id);
    expect(await getLocalCase(c1.id)).toBeUndefined();

    const trash = await listDeletedCases();
    expect(trash).toHaveLength(1);
    expect(trash[0].caseId).toBe(c1.id);
    expect(trash[0].record.title).toBe('Trash recovery test case');

    const restored = await restoreDeletedLocalCase(c1.id);
    expect(restored.title).toBe('Trash recovery test case');
    expect(await listDeletedCases()).toHaveLength(0);
    expect((await getLocalCase(c1.id))?.title).toBe('Trash recovery test case');

    // Permanent delete removes case + snapshots + trash
    await deleteLocalCase(c1.id);
    await permanentlyDeleteLocalCase(c1.id);
    expect(await listDeletedCases()).toHaveLength(0);
    expect(await listCaseSnapshots(c1.id)).toHaveLength(0);

    // Expired trash purge
    const c2 = await createNewLocalCase('quick');
    await deleteLocalCase(c2.id, db, { recoveryDays: -1 });
    const purgedCount = await purgeExpiredDeletedCases();
    expect(purgedCount).toBe(1);
  });

  it('exports SHA-256 verified v3 JSON backup, rejects tampered files, and restores conflicts safely as copies', async () => {
    const c1 = await createNewLocalCase('long');
    await updateCaseMeta(c1.id, { title: 'Verified Ward Draft' });
    await updateCaseFact(c1.id, 'exam.vital_hr', { factState: 'present', value: 88, unit: 'bpm' });

    const { json, metadata } = await exportPortableBackupV3Json();
    expect(metadata.integritySha256).toHaveLength(64);
    expect(metadata.caseCount).toBe(1);

    const backupHistory = await listLocalBackupHistory();
    expect(backupHistory).toHaveLength(1);

    // Tamper test: alter title in JSON string without updating SHA-256
    const tampered = json.replace('Verified Ward Draft', 'Tampered Ward Draft');
    const tamperedPreview = await previewBackupRestore(tampered);
    expect(tamperedPreview.valid).toBe(false);
    expect(tamperedPreview.integrityVerified).toBe(false);
    await expect(applyBackupRestoreImport(tampered, 'import_missing_only')).rejects.toThrow();

    // Valid preview detects 1 duplicate when case already exists locally
    const dupPreview = await previewBackupRestore(json);
    expect(dupPreview.valid).toBe(true);
    expect(dupPreview.integrityVerified).toBe(true);
    expect(dupPreview.duplicateCaseCount).toBe(1);
    expect(dupPreview.newCaseCount).toBe(0);

    // Duplicate conflicts as copies preserves both without overwriting
    const dupImport = await applyBackupRestoreImport(json, 'duplicate_conflicts_as_copies');
    expect(dupImport.duplicatedConflictCount).toBe(1);
    const allCases = await listLocalCases();
    expect(allCases).toHaveLength(2);
    expect(allCases.some((c) => c.title.includes('(Imported copy)'))).toBe(true);

    // Clear and restore into clean database
    await clearAllLocalCases();
    const cleanPreview = await previewBackupRestore(json);
    expect(cleanPreview.newCaseCount).toBe(1);
    expect(cleanPreview.duplicateCaseCount).toBe(0);
    const cleanImport = await applyBackupRestoreImport(json, 'import_missing_only');
    expect(cleanImport.importedCount).toBe(1);
    expect((await listLocalCases())[0].facts['exam.vital_hr']?.value).toBe(88);
  });

  it('tracks registered device identity, local storage footprint, and QuotaExceededError detection', async () => {
    const dev = await ensureCurrentDevice('Pixel 8a Ward Phone');
    expect(dev.deviceId).toMatch(/^dev-/);
    expect(dev.isCurrent).toBe(true);

    const devices = await listLocalDevices();
    expect(devices).toHaveLength(1);

    await revokeLocalDevice(dev.deviceId);
    const afterRevoke = await listLocalDevices();
    expect(afterRevoke[0].revokedAt).toBeTruthy();

    await createNewLocalCase('long');
    const footprint = await inspectLocalStorageFootprint(150);
    expect(footprint.activeCaseCount).toBe(1);
    expect(footprint.totalUsedBytes).toBeGreaterThan(100);
    expect(footprint.softCaseLimit).toBe(150);

    expect(isQuotaExceededError(new LocalStorageQuotaError())).toBe(false); // Custom error wraps DOM QuotaExceededError
    expect(isQuotaExceededError({ name: 'QuotaExceededError', message: 'Quota exceeded' })).toBe(true);
    expect(isQuotaExceededError({ inner: { name: 'QuotaExceededError' } })).toBe(true);
  });
});
