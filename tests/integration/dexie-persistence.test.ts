import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CaseQuillLocalDB,
  clearAllLocalCases,
  cloneSyntheticSampleAsLocalCopy,
  convertQuickNoteToLongCase,
  createNewLocalCase,
  ensureTemplateSnapshots,
  exportAllLocalCasesJson,
  getLocalCase,
  listLocalCases,
  updateCaseFact,
  updateCaseMeta,
} from '../../apps/app/src/lib/dexie-db.ts';
import {
  MEDICINE_LONG_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  PRIMARY_SYNTHETIC_CASE,
} from '@casequill/templates';

describe('Dexie IndexedDB local persistence (First Vertical Slice)', () => {
  let testDb: CaseQuillLocalDB;

  beforeEach(async () => {
    testDb = new CaseQuillLocalDB(`casequill_test_${Date.now()}_${Math.random().toString(36).slice(2)}`);
    await ensureTemplateSnapshots(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates a new Medicine Long Case with zero preselected normals and explicit saved_on_phone state', async () => {
    const created = await createNewLocalCase('long', testDb);
    expect(created.caseRef).toMatch(/^CQ-[A-Z0-9]{4}-M$/);
    expect(created.templateId).toBe(MEDICINE_LONG_CASE_V1.templateId);
    expect(created.saveState).toBe('saved_on_phone');
    expect(Object.keys(created.facts)).toHaveLength(0);

    const reloaded = await getLocalCase(created.id, testDb);
    expect(reloaded?.caseRef).toBe(created.caseRef);
    expect(reloaded?.localRevision).toBe(1);
  });

  it('persists clinical fact edits and writes append-only local revisions', async () => {
    const created = await createNewLocalCase('long', testDb);
    const updated = await updateCaseFact(
      created.id,
      'exam.vital_bp',
      { factState: 'present', value: '132/84', unit: 'mmHg' },
      testDb,
    );

    expect(updated.localRevision).toBe(2);
    expect(updated.status).toBe('in_progress');
    expect(updated.saveState).toBe('saved_on_phone');
    expect(updated.facts['exam.vital_bp']?.value).toBe('132/84');

    const revisions = await testDb.localRevisions.where('caseId').equals(created.id).toArray();
    expect(revisions).toHaveLength(2);
    expect(revisions[1].changedFieldId).toBe('exam.vital_bp');
  });

  it('clones the synthetic sample as a separate editable copy without mutating PRIMARY_SYNTHETIC_CASE', async () => {
    const originalCyanosisState = PRIMARY_SYNTHETIC_CASE.facts['exam.sign_cyanosis']?.factState;
    expect(originalCyanosisState).toBe('not_examined');

    const copy = await cloneSyntheticSampleAsLocalCopy(PRIMARY_SYNTHETIC_CASE, testDb);
    expect(copy.id).not.toBe(PRIMARY_SYNTHETIC_CASE.id);
    expect(copy.isSyntheticSample).toBe(false);
    expect(copy.derivedFromSampleId).toBe(PRIMARY_SYNTHETIC_CASE.id);

    const editedCopy = await updateCaseFact(
      copy.id,
      'exam.sign_cyanosis',
      { factState: 'negative', value: 'Negative' },
      testDb,
    );

    expect(editedCopy.facts['exam.sign_cyanosis']?.factState).toBe('negative');
    // Bundled immutable fixture remains untouched
    expect(PRIMARY_SYNTHETIC_CASE.facts['exam.sign_cyanosis']?.factState).toBe('not_examined');
  });

  it('converts a 90-Second Quick Note into a full Medicine Long Case preserving entered facts', async () => {
    const quick = await createNewLocalCase('quick', testDb);
    expect(quick.templateId).toBe(MEDICINE_QUICK_NOTE_V1.templateId);

    await updateCaseFact(
      quick.id,
      'history.hpi_course',
      { factState: 'present', value: 'Acute onset fever with chills for 2 days.' },
      testDb,
    );
    await updateCaseMeta(quick.id, { title: 'Synthetic quick ward admission note' }, testDb);

    const converted = await convertQuickNoteToLongCase(quick.id, testDb);
    expect(converted.caseType).toBe('long');
    expect(converted.templateId).toBe(MEDICINE_LONG_CASE_V1.templateId);
    expect(converted.facts['history.hpi_course']?.value).toBe(
      'Acute onset fever with chills for 2 days.',
    );
    expect(converted.facts['exam.cyanosis']).toBeUndefined();
  });

  it('exports local drafts JSON and clears all local drafts cleanly', async () => {
    await createNewLocalCase('long', testDb);
    await createNewLocalCase('quick', testDb);

    const listed = await listLocalCases(testDb);
    expect(listed).toHaveLength(2);

    const backupJson = await exportAllLocalCasesJson(testDb);
    const parsed = JSON.parse(backupJson) as { cases: unknown[] };
    expect(parsed.cases).toHaveLength(2);

    await clearAllLocalCases(testDb);
    expect(await listLocalCases(testDb)).toHaveLength(0);
  });

  it('preserves both mutations when updateCaseMeta and updateCaseFact execute concurrently', async () => {
    const created = await createNewLocalCase('long', testDb);

    await Promise.all([
      updateCaseMeta(created.id, { title: 'Dyspnoea Stage21 Flush Check' }, testDb),
      updateCaseMeta(created.id, { openedCaseSheet: true }, testDb),
      updateCaseFact(
        created.id,
        'exam.vital_bp',
        { factState: 'present', value: '128/80', unit: 'mmHg' },
        testDb,
      ),
      updateCaseFact(
        created.id,
        'exam.vital_pr',
        { factState: 'present', value: '88', unit: 'bpm' },
        testDb,
      ),
    ]);

    const reloaded = await getLocalCase(created.id, testDb);
    expect(reloaded?.title).toBe('Dyspnoea Stage21 Flush Check');
    expect(reloaded?.openedCaseSheet).toBe(true);
    expect(reloaded?.facts['exam.vital_bp']?.value).toBe('128/80');
    expect(reloaded?.facts['exam.vital_pr']?.value).toBe('88');
    expect(reloaded?.localRevision).toBe(5);
  });
});
