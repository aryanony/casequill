import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllLocalCases,
  createNewLocalCase,
  getLocalCase,
  listCaseSnapshots,
  listDeletedCases,
  listLocalCases,
  preserveConflictAsDuplicateCopy,
  updateCaseFact,
  updateCaseMeta,
} from '../../apps/app/src/lib/dexie-db.ts';
import {
  computeRetryDelayMs,
  getSyncQueueSummary,
  prepareFreeToCloudUpgradePreview,
  resolveConflictChoice,
  runFreeToPlusMigration,
  runSyncCycle,
} from '../../apps/app/src/lib/sync-engine.ts';

describe('Stage 5-6 Client Sync Engine: Free Local-Only Gate, Backoff, Migration & 4-Choice Conflicts', () => {
  beforeEach(async () => {
    await clearAllLocalCases();
  });

  it('blocks sync network calls completely when planTier is free (100% local-only)', async () => {
    const c = await createNewLocalCase('short');
    await updateCaseMeta(c.id, { title: 'Free Local Draft' });

    const fetchSpy = vi.fn();
    const report = await runSyncCycle({
      apiBaseUrl: 'http://127.0.0.1:9999',
      accessToken: 'tok-free',
      planTier: 'free',
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });

    expect(report.status).toBe('sync_paused');
    expect(report.errorCode).toBe('FREE_PLAN_LOCAL_ONLY');
    expect(fetchSpy).not.toHaveBeenCalled();

    const freeMig = await runFreeToPlusMigration({
      apiBaseUrl: 'http://127.0.0.1:9999',
      accessToken: 'tok-free',
      planTier: 'free',
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });
    expect(freeMig.errorCode).toBe('FREE_PLAN_LOCAL_ONLY');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('computes bounded exponential backoff with jitter and tracks queue telemetry', async () => {
    expect(computeRetryDelayMs(0, 0.5)).toBe(1000);
    expect(computeRetryDelayMs(2, 0.5)).toBe(4000);
    expect(computeRetryDelayMs(8, 0.5)).toBe(60000);
    expect(computeRetryDelayMs(1, 0)).toBe(1700);
    expect(computeRetryDelayMs(1, 1)).toBe(2300);

    const c = await createNewLocalCase('quick');
    await updateCaseFact(c.id, 'chief_complaint', {
      factState: 'present',
      value: 'Dry cough 5 days',
    });

    const failReport = await runSyncCycle({
      apiBaseUrl: 'http://127.0.0.1:9999',
      accessToken: 'tok-plus',
      planTier: 'plus',
      fetchImpl: async () => {
        throw new Error('Network offline');
      },
    });
    expect(failReport.status).toBe('sync_needs_attention');
    expect(failReport.recommendedRetryDelayMs).toBeGreaterThanOrEqual(1700);

    const summary = await getSyncQueueSummary();
    expect(summary.failedCount).toBeGreaterThanOrEqual(1);
    expect(summary.recommendedRetryDelayMs).toBeGreaterThan(0);

    const preview = await prepareFreeToCloudUpgradePreview();
    expect(preview.eligibleLocalCases).toBe(1);
    expect(preview.estimatedUploadBytes).toBeGreaterThan(100);
  });

  it('resolves conflicts safely across all 4 choices: keep_local, keep_cloud, manual_merge, and save_both', async () => {
    // 1. keep_local
    const orig1 = await createNewLocalCase('long');
    await updateCaseMeta(orig1.id, { title: 'Cloud Original 1' });
    await updateCaseFact(orig1.id, 'exam.vital_bp', { factState: 'present', value: '120/80' });
    const copy1 = await preserveConflictAsDuplicateCopy(orig1.id);
    await updateCaseFact(copy1.id, 'exam.vital_bp', { factState: 'present', value: '150/92' });

    const rLocal = await resolveConflictChoice({
      originalCaseId: orig1.id,
      conflictCopyId: copy1.id,
      choice: 'keep_local',
    });
    expect(rLocal.primaryCase.facts['exam.vital_bp']?.value).toBe('150/92');
    expect(await getLocalCase(copy1.id)).toBeUndefined(); // moved to Trash
    expect((await listCaseSnapshots(orig1.id)).some((s) => s.origin === 'pre_restore')).toBe(true);

    // 2. keep_cloud
    const orig2 = await createNewLocalCase('long');
    await updateCaseMeta(orig2.id, { title: 'Cloud Original 2' });
    const copy2 = await preserveConflictAsDuplicateCopy(orig2.id);
    const rCloud = await resolveConflictChoice({
      originalCaseId: orig2.id,
      conflictCopyId: copy2.id,
      choice: 'keep_cloud',
    });
    expect(rCloud.primaryCase.title).toBe('Cloud Original 2');
    expect((await listDeletedCases()).some((d) => d.caseId === copy2.id)).toBe(true);

    // 3. manual_merge preserves clinical fact states (negative/not_examined)
    const orig3 = await createNewLocalCase('short');
    await updateCaseMeta(orig3.id, { title: 'Cloud 3' });
    await updateCaseFact(orig3.id, 'chief_complaint', { factState: 'present', value: 'Fever 5d' });
    const copy3 = await preserveConflictAsDuplicateCopy(orig3.id);
    const mergedFacts = {
      ...orig3.facts,
      short_absent_edema: {
        fieldId: 'short_absent_edema',
        factState: 'negative' as const,
        value: 'No pedal oedema',
        source: 'user_manual' as const,
        updatedAt: new Date().toISOString(),
      },
    };
    const rMerge = await resolveConflictChoice({
      originalCaseId: orig3.id,
      conflictCopyId: copy3.id,
      choice: 'manual_merge',
      mergedTitle: 'Merged Short Case 3',
      mergedFacts,
    });
    expect(rMerge.primaryCase.title).toBe('Merged Short Case 3');
    expect(rMerge.primaryCase.facts['short_absent_edema']?.factState).toBe('negative');

    // 4. save_both keeps both active
    const orig4 = await createNewLocalCase('quick');
    await updateCaseMeta(orig4.id, { title: 'Original Quick 4' });
    const copy4 = await preserveConflictAsDuplicateCopy(orig4.id);
    await resolveConflictChoice({
      originalCaseId: orig4.id,
      conflictCopyId: copy4.id,
      choice: 'save_both',
    });
    const reloadedCopy4 = await getLocalCase(copy4.id);
    expect(reloadedCopy4).toBeDefined();
    expect(reloadedCopy4?.saveState).toBe('saved_on_phone');
    expect((await listLocalCases()).length).toBeGreaterThanOrEqual(5);
  });
});
