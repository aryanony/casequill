import 'fake-indexeddb/auto';
import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCaseQuillApiApp, type AuthPrincipal } from '../../apps/api/src/router.ts';
import {
  CaseQuillLocalDB,
  createNewLocalCase,
  getLocalCase,
  listLocalCases,
  updateCaseFact,
} from '../../apps/app/src/lib/dexie-db.ts';
import {
  clearLocalWorkspaceForAccountSwitch,
  inspectAccountSwitchSafety,
  runSyncCycle,
} from '../../apps/app/src/lib/sync-engine.ts';

const USERS: Record<string, AuthPrincipal> = {
  'token-user-a': { userId: '11111111-1111-4111-8111-111111111111', role: 'student', displayName: 'User A' },
  'token-user-b': { userId: '22222222-2222-4222-8222-222222222222', role: 'intern', displayName: 'User B' },
};

describe('Stage 8 — Multi-Device Offline-First Sync & Conflict Preservation (Local HTTP /api/v1)', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: async (token: string) => USERS[token] ?? null,
      defaultPlanTier: 'plus',
      environment: 'staging',
      rateLimitMax: 500,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('Scenario A: Two isolated devices sync create -> pull -> update -> pull cleanly', async () => {
    const deviceA = new CaseQuillLocalDB(`cq_device_a_${Date.now()}`);
    const deviceB = new CaseQuillLocalDB(`cq_device_b_${Date.now()}`);

    try {
      // Device A creates case offline and enters a fact
      const draftA = await createNewLocalCase('long', deviceA);
      expect(draftA.saveState).toBe('saved_on_phone');

      await updateCaseFact(
        draftA.id,
        'chief_complaint',
        { factState: 'present', value: 'Exertional breathlessness for 4 months (Device A)' },
        deviceA,
      );

      // Device A syncs to server
      const pushA = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceA,
      });
      expect(pushA.status).toBe('synced');
      expect(pushA.pushedCount).toBe(1);

      const syncedA = await getLocalCase(draftA.id, deviceA);
      expect(syncedA?.saveState).toBe('synced');
      expect(syncedA?.serverVersion).toBe(1);

      // Device B pulls from server
      const pullB = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceB,
      });
      expect(pullB.status).toBe('synced');
      expect(pullB.pulledCount).toBeGreaterThanOrEqual(1);

      const onDeviceB = await getLocalCase(draftA.id, deviceB);
      expect(onDeviceB?.facts.chief_complaint?.value).toBe(
        'Exertional breathlessness for 4 months (Device A)',
      );
      expect(onDeviceB?.serverVersion).toBe(1);

      // Device B edits fact and syncs
      await updateCaseFact(
        draftA.id,
        'duration_onset',
        { factState: 'present', value: 'Progressive over 4 months with orthopnoea (Device B)' },
        deviceB,
      );

      const pushB = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceB,
      });
      expect(pushB.status).toBe('synced');
      expect((await getLocalCase(draftA.id, deviceB))?.serverVersion).toBe(2);

      // Device A pulls update from Device B
      const pullA = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceA,
      });
      expect(pullA.status).toBe('synced');

      const finalA = await getLocalCase(draftA.id, deviceA);
      expect(finalA?.serverVersion).toBe(2);
      expect(finalA?.facts.duration_onset?.value).toBe(
        'Progressive over 4 months with orthopnoea (Device B)',
      );
    } finally {
      await deviceA.delete();
      await deviceB.delete();
    }
  });

  it('Scenario B: Offline concurrent edits preserve BOTH versions via Conflict saved as a copy', async () => {
    const deviceA = new CaseQuillLocalDB(`cq_conflict_a_${Date.now()}`);
    const deviceB = new CaseQuillLocalDB(`cq_conflict_b_${Date.now()}`);

    try {
      // Seed shared case on server via Device A
      const shared = await createNewLocalCase('short', deviceA);
      await updateCaseFact(
        shared.id,
        'chief_complaint',
        { factState: 'present', value: 'Baseline synthetic complaint' },
        deviceA,
      );
      await runSyncCycle({ apiBaseUrl: baseUrl, accessToken: 'token-user-a', database: deviceA });
      await runSyncCycle({ apiBaseUrl: baseUrl, accessToken: 'token-user-a', database: deviceB });

      // Both devices go offline and edit the SAME case independently at serverVersion 1
      await updateCaseFact(
        shared.id,
        'chief_complaint',
        { factState: 'present', value: 'Device A offline revision — pedal oedema + ascites' },
        deviceA,
      );
      await updateCaseFact(
        shared.id,
        'chief_complaint',
        { factState: 'present', value: 'Device B offline revision — orthopnoea + PND' },
        deviceB,
      );

      // Device A reconnects first -> advances server to v2
      const syncA = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceA,
      });
      expect(syncA.status).toBe('synced');

      // Device B reconnects second with stale baseVersion 1 -> conflict preserved as duplicate copy
      const syncB = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: deviceB,
      });
      expect(syncB.status).toBe('conflict_saved_as_copy');
      expect(syncB.conflictCopyCount).toBe(1);

      const casesOnB = await listLocalCases(deviceB);
      const originalOnB = casesOnB.find((c) => c.id === shared.id);
      const conflictCopyOnB = casesOnB.find((c) => c.saveState === 'conflict_saved_as_copy');

      expect(originalOnB).toBeDefined();
      expect(conflictCopyOnB).toBeDefined();
      expect(originalOnB?.facts.chief_complaint?.value).toBe(
        'Device A offline revision — pedal oedema + ascites',
      );
      expect(conflictCopyOnB?.facts.chief_complaint?.value).toBe(
        'Device B offline revision — orthopnoea + PND',
      );
    } finally {
      await deviceA.delete();
      await deviceB.delete();
    }
  });

  it('Scenario C: Failure recovery (network drop, 500, 401, duplicate idempotency replay) preserves local drafts', async () => {
    const device = new CaseQuillLocalDB(`cq_recovery_${Date.now()}`);

    try {
      const draft = await createNewLocalCase('quick', device);
      await updateCaseFact(
        draft.id,
        'chief_complaint',
        { factState: 'present', value: 'Fever with chills for 3 days (synthetic)' },
        device,
      );

      // 1. Simulated network drop
      const dropReport = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: device,
        fetchImpl: async () => {
          throw new Error('ECONNRESET');
        },
      });
      expect(dropReport.status).toBe('sync_needs_attention');
      expect(dropReport.errorCode).toBe('NETWORK_OR_TIMEOUT');
      expect((await getLocalCase(draft.id, device))?.saveState).toBe('sync_needs_attention');
      expect((await device.syncOperations.toArray()).length).toBeGreaterThan(0);

      // 2. Simulated 500 server error
      const err500Report = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: device,
        fetchImpl: async () => new Response(JSON.stringify({ error: 'internal' }), { status: 500 }),
      });
      expect(err500Report.status).toBe('sync_needs_attention');
      expect(err500Report.errorCode).toBe('SERVER_ERROR');

      // 3. Expired/invalid auth token -> 401 never claims synced
      const err401Report = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'expired-invalid-token',
        database: device,
      });
      expect(err401Report.status).toBe('sync_needs_attention');
      expect(err401Report.errorCode).toBe('AUTH_INVALID');

      // 4. Genuine retry once network + valid token return -> succeeds
      const recovered = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-a',
        database: device,
      });
      expect(recovered.status).toBe('synced');
      expect(recovered.pushedCount).toBe(1);
      expect((await getLocalCase(draft.id, device))?.saveState).toBe('synced');

      // 5. Idempotency replay directly at API layer: identical idempotencyKey returns duplicate_replayed
      const idemKey = '11111111-aaaa-4111-8111-111111111111';
      const opPayload = {
        operations: [
          {
            idempotencyKey: idemKey,
            caseId: draft.id,
            baseVersion: 1,
            operation: 'upsert_case_snapshot',
            payload: { title: 'Idempotent update test' },
          },
        ],
      };

      const firstRes = await fetch(`${baseUrl}/api/v1/sync/operations`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-user-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(opPayload),
      });
      const firstJson = (await firstRes.json()) as { results: Array<{ status: string; newVersion: number }> };
      expect(firstJson.results[0].status).toBe('applied');

      const replayRes = await fetch(`${baseUrl}/api/v1/sync/operations`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-user-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(opPayload),
      });
      const replayJson = (await replayRes.json()) as { results: Array<{ status: string }> };
      expect(replayJson.results[0].status).toBe('duplicate_replayed');
    } finally {
      await device.delete();
    }
  });

  it('Scenario D: Shared-device account switch blocks silent loss of unsynced drafts and isolates User B', async () => {
    const sharedBrowserDb = new CaseQuillLocalDB(`cq_shared_device_${Date.now()}`);

    try {
      // User A creates an unsynced local draft
      const userADraft = await createNewLocalCase('long', sharedBrowserDb);
      await updateCaseFact(
        userADraft.id,
        'chief_complaint',
        { factState: 'present', value: 'User A private unsynced draft' },
        sharedBrowserDb,
      );

      // Inspecting before switching accounts detects unsynced draft
      const safety = await inspectAccountSwitchSafety(sharedBrowserDb);
      expect(safety.hasUnsyncedDrafts).toBe(true);
      expect(safety.unsyncedCaseCount).toBe(1);

      // Attempting switch WITHOUT explicit acknowledgement is blocked
      const blocked = await clearLocalWorkspaceForAccountSwitch(false, sharedBrowserDb);
      expect(blocked.cleared).toBe(false);
      expect(blocked.blockedReason).toContain('Unsynced local drafts exist');
      expect((await listLocalCases(sharedBrowserDb)).length).toBe(1);

      // With explicit acknowledgement, local data is wiped cleanly
      const cleared = await clearLocalWorkspaceForAccountSwitch(true, sharedBrowserDb);
      expect(cleared.cleared).toBe(true);
      expect((await listLocalCases(sharedBrowserDb)).length).toBe(0);

      // User B syncs on the same browser and sees zero User A cases
      const userBSync = await runSyncCycle({
        apiBaseUrl: baseUrl,
        accessToken: 'token-user-b',
        database: sharedBrowserDb,
      });
      expect(userBSync.status).toBe('synced');
      const userBCases = await listLocalCases(sharedBrowserDb);
      expect(userBCases.some((c) => c.id === userADraft.id)).toBe(false);
    } finally {
      await sharedBrowserDb.delete();
    }
  });
});
