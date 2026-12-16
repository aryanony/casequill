/**
 * CaseQuill Offline-First Multi-Device Sync Engine (PRD §7, Stage 8 §7).
 *
 * Guarantees:
 * - Exact PRD save-state labels: `Saved on this phone`, `Syncing`, `Synced`,
 *   `Sync paused`, `Sync needs attention`, `Conflict saved as a copy`.
 * - `Synced` is written ONLY after genuine HTTP 200/201 server acknowledgement.
 * - On server version conflict (409 / `conflict_saved_as_copy`), NEVER silently overwrites:
 *   preserves BOTH the server version AND the local conflicting revision as a duplicate copy
 *   with `saveState: 'conflict_saved_as_copy'`.
 * - Uses idempotent `operationId` keys so network retries never duplicate or double-apply mutations.
 * - Enforces shared-device account isolation: refuses silent deletion of unsynced drafts when
 *   switching accounts unless the user explicitly acknowledges wiping local browser data.
 */

import { LocalCaseRecordSchema, type LocalCaseRecord } from '@casequill/schemas';
import {
  clearAllLocalCases,
  db,
  type CaseQuillLocalDB,
} from './dexie-db.ts';

export interface SyncTransportOptions {
  apiBaseUrl: string;
  accessToken: string;
  database?: CaseQuillLocalDB;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface SyncCycleReport {
  status: 'synced' | 'conflict_saved_as_copy' | 'sync_needs_attention' | 'sync_paused';
  pushedCount: number;
  pulledCount: number;
  conflictCopyCount: number;
  duplicateReplayedCount: number;
  errorCode?: string;
}

export interface AccountSwitchCheck {
  hasUnsyncedDrafts: boolean;
  unsyncedCaseCount: number;
  pendingOperationCount: number;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs a full Push -> Pull synchronization cycle between a local Dexie database
 * and the versioned `/api/v1` server for the authenticated account.
 */
export async function runSyncCycle(options: SyncTransportOptions): Promise<SyncCycleReport> {
  const database = options.database ?? db;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const baseUrl = options.apiBaseUrl.replace(/\/+$/, '');

  if (!options.accessToken) {
    return {
      status: 'sync_paused',
      pushedCount: 0,
      pulledCount: 0,
      conflictCopyCount: 0,
      duplicateReplayedCount: 0,
      errorCode: 'AUTH_REQUIRED',
    };
  }

  let pushedCount = 0;
  let pulledCount = 0;
  let conflictCopyCount = 0;
  let duplicateReplayedCount = 0;

  const pendingOps = (await database.syncOperations.orderBy('createdAt').toArray()).filter(
    (op) => op.status !== 'synced',
  );

  // Deduplicate by entityId while preserving deterministic earliest pending operationId per push
  const entityOpsMap = new Map<string, typeof pendingOps>();
  for (const op of pendingOps) {
    const arr = entityOpsMap.get(op.entityId) ?? [];
    arr.push(op);
    entityOpsMap.set(op.entityId, arr);
  }

  // Mark local affected cases as `syncing` before network call
  for (const caseId of entityOpsMap.keys()) {
    const localCase = await database.cases.get(caseId);
    if (localCase && !localCase.isSyntheticSample) {
      await database.cases.put({ ...localCase, saveState: 'syncing' });
    }
  }

  // Build idempotent operations batch from latest local state of each dirty case
  const batchOperations: Array<{
    idempotencyKey: string;
    caseId: string;
    baseVersion: number;
    operation: 'create_case' | 'upsert_case_snapshot';
    payload: {
      caseType?: LocalCaseRecord['caseType'];
      caseRef?: string;
      title?: string;
      status?: LocalCaseRecord['status'];
      facts?: LocalCaseRecord['facts'];
    };
  }> = [];

  const opsByIdempotencyKey = new Map<string, string[]>();

  for (const [caseId, ops] of entityOpsMap.entries()) {
    const localCase = await database.cases.get(caseId);
    if (!localCase || localCase.isSyntheticSample) {
      // Case was deleted locally before sync; mark orphaned ops synced/cleared
      for (const o of ops) {
        await database.syncOperations.delete(o.operationId);
      }
      continue;
    }

    const latestOp = ops[ops.length - 1];
    const isOfflineBorn = localCase.serverVersion === 0;
    const idempotencyKey = latestOp.operationId;
    opsByIdempotencyKey.set(
      idempotencyKey,
      ops.map((o) => o.operationId),
    );

    batchOperations.push({
      idempotencyKey,
      caseId: localCase.id,
      baseVersion: localCase.serverVersion,
      operation: isOfflineBorn ? 'create_case' : 'upsert_case_snapshot',
      payload: {
        caseType: isOfflineBorn ? localCase.caseType : undefined,
        caseRef: isOfflineBorn ? localCase.caseRef : undefined,
        title: localCase.title,
        status: localCase.status,
        facts: localCase.facts,
      },
    });
  }

  if (batchOperations.length > 0) {
    let pushRes: Response;
    try {
      pushRes = await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}/api/v1/sync/operations`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${options.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ operations: batchOperations }),
        },
        timeoutMs,
      );
    } catch {
      // Network disconnect or timeout: revert syncing -> saved_on_phone / sync_needs_attention, keep queue intact
      for (const op of pendingOps) {
        await database.syncOperations.put({
          ...op,
          status: 'failed',
          retryCount: Math.min(10, op.retryCount + 1),
        });
      }
      for (const caseId of entityOpsMap.keys()) {
        const localCase = await database.cases.get(caseId);
        if (localCase) {
          await database.cases.put({ ...localCase, saveState: 'sync_needs_attention' });
        }
      }
      return {
        status: 'sync_needs_attention',
        pushedCount: 0,
        pulledCount: 0,
        conflictCopyCount: 0,
        duplicateReplayedCount: 0,
        errorCode: 'NETWORK_OR_TIMEOUT',
      };
    }

    if (pushRes.status === 401 || pushRes.status === 403 || pushRes.status >= 500 || pushRes.status === 429) {
      const errorCode =
        pushRes.status === 401
          ? 'AUTH_INVALID'
          : pushRes.status === 429
            ? 'RATE_LIMITED'
            : 'SERVER_ERROR';
      for (const op of pendingOps) {
        await database.syncOperations.put({
          ...op,
          status: 'failed',
          retryCount: Math.min(10, op.retryCount + 1),
        });
      }
      for (const caseId of entityOpsMap.keys()) {
        const localCase = await database.cases.get(caseId);
        if (localCase) {
          await database.cases.put({ ...localCase, saveState: 'sync_needs_attention' });
        }
      }
      return {
        status: 'sync_needs_attention',
        pushedCount: 0,
        pulledCount: 0,
        conflictCopyCount: 0,
        duplicateReplayedCount: 0,
        errorCode,
      };
    }

    const pushBody = (await pushRes.json()) as {
      results: Array<{
        idempotencyKey: string;
        status: 'applied' | 'duplicate_replayed' | 'conflict_saved_as_copy' | 'error';
        caseId?: string;
        newVersion?: number;
        conflictCopy?: LocalCaseRecord & { version?: number };
        currentCase?: LocalCaseRecord & { version?: number };
        code?: string;
      }>;
    };

    for (const item of pushBody.results ?? []) {
      const coveredOpIds = opsByIdempotencyKey.get(item.idempotencyKey) ?? [];

      if (item.status === 'applied' || item.status === 'duplicate_replayed') {
        if (item.status === 'duplicate_replayed') duplicateReplayedCount += 1;
        pushedCount += 1;
        if (item.caseId && typeof item.newVersion === 'number') {
          const localCase = await database.cases.get(item.caseId);
          if (localCase) {
            await database.cases.put(
              LocalCaseRecordSchema.parse({
                ...localCase,
                serverVersion: item.newVersion,
                saveState: 'synced',
              }),
            );
          }
        }
        for (const opId of coveredOpIds) {
          await database.syncOperations.delete(opId);
        }
      } else if (item.status === 'conflict_saved_as_copy') {
        conflictCopyCount += 1;
        // Preserve BOTH the authoritative server case AND the server-acknowledged conflict copy locally
        if (item.currentCase) {
          const normalizedCurrent = stripServerOnlyFields(item.currentCase, 'synced');
          await database.cases.put(normalizedCurrent);
        }
        if (item.conflictCopy) {
          const normalizedConflict = stripServerOnlyFields(
            item.conflictCopy,
            'conflict_saved_as_copy',
          );
          await database.cases.put(normalizedConflict);
        }
        for (const opId of coveredOpIds) {
          await database.syncOperations.delete(opId);
        }
      } else {
        for (const opId of coveredOpIds) {
          const op = await database.syncOperations.get(opId);
          if (op) {
            await database.syncOperations.put({
              ...op,
              status: 'failed',
              retryCount: Math.min(10, op.retryCount + 1),
            });
          }
        }
      }
    }
  }

  // Pull phase: retrieve remote cases owned by authenticated account
  try {
    const pullRes = await fetchWithTimeout(
      fetchImpl,
      `${baseUrl}/api/v1/cases?includeArchived=true`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${options.accessToken}`,
        },
      },
      timeoutMs,
    );

    if (pullRes.ok) {
      const pullBody = (await pullRes.json()) as {
        cases: Array<LocalCaseRecord & { version?: number; ownerId?: string; deletedAt?: string | null }>;
      };

      const remainingPendingIds = new Set(
        (await database.syncOperations.toArray()).map((o) => o.entityId),
      );

      for (const remote of pullBody.cases ?? []) {
        // Never overwrite a local case that still has unsynced local ops
        if (remainingPendingIds.has(remote.id)) continue;
        const normalized = stripServerOnlyFields(
          remote,
          remote.saveState === 'conflict_saved_as_copy' ? 'conflict_saved_as_copy' : 'synced',
        );
        await database.cases.put(normalized);
        pulledCount += 1;
      }
    } else if (pullRes.status === 401) {
      return {
        status: 'sync_needs_attention',
        pushedCount,
        pulledCount,
        conflictCopyCount,
        duplicateReplayedCount,
        errorCode: 'AUTH_INVALID',
      };
    }
  } catch {
    return {
      status: 'sync_needs_attention',
      pushedCount,
      pulledCount,
      conflictCopyCount,
      duplicateReplayedCount,
      errorCode: 'PULL_NETWORK_ERROR',
    };
  }

  return {
    status: conflictCopyCount > 0 ? 'conflict_saved_as_copy' : 'synced',
    pushedCount,
    pulledCount,
    conflictCopyCount,
    duplicateReplayedCount,
  };
}

function stripServerOnlyFields(
  raw: LocalCaseRecord & { version?: number; ownerId?: string; deletedAt?: string | null },
  saveState: LocalCaseRecord['saveState'],
): LocalCaseRecord {
  return LocalCaseRecordSchema.parse({
    id: raw.id,
    caseRef: raw.caseRef,
    title: raw.title,
    templateId: raw.templateId,
    templateVersion: raw.templateVersion,
    caseType: raw.caseType,
    status: raw.status,
    saveState,
    isSyntheticSample: Boolean(raw.isSyntheticSample),
    derivedFromSampleId: raw.derivedFromSampleId ?? null,
    localRevision: raw.localRevision ?? 1,
    serverVersion: raw.version ?? raw.serverVersion ?? 1,
    facts: raw.facts ?? {},
    openedCaseSheet: Boolean(raw.openedCaseSheet),
    acknowledgedMissingInfo: Boolean(raw.acknowledgedMissingInfo),
    exportedOrCopied: Boolean(raw.exportedOrCopied),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  });
}

/**
 * Inspects local database before switching accounts on a shared device.
 * Detects unsynced drafts so the app NEVER silently destroys User A's unsynced clinical notes.
 */
export async function inspectAccountSwitchSafety(
  database: CaseQuillLocalDB = db,
): Promise<AccountSwitchCheck> {
  const [cases, pendingOps] = await Promise.all([
    database.cases.toArray(),
    database.syncOperations.toArray(),
  ]);
  const unsyncedCases = cases.filter(
    (c) => !c.isSyntheticSample && c.saveState !== 'synced',
  );
  const activeOps = pendingOps.filter((o) => o.status !== 'synced');
  return {
    hasUnsyncedDrafts: unsyncedCases.length > 0 || activeOps.length > 0,
    unsyncedCaseCount: unsyncedCases.length,
    pendingOperationCount: activeOps.length,
  };
}

/**
 * Executes shared-device account cleanup when switching users.
 * Refuses to wipe unsynced local drafts unless `acknowledgeDiscardUnsynced === true`.
 */
export async function clearLocalWorkspaceForAccountSwitch(
  acknowledgeDiscardUnsynced: boolean,
  database: CaseQuillLocalDB = db,
): Promise<{ cleared: boolean; blockedReason?: string; check: AccountSwitchCheck }> {
  const check = await inspectAccountSwitchSafety(database);
  if (check.hasUnsyncedDrafts && !acknowledgeDiscardUnsynced) {
    return {
      cleared: false,
      blockedReason:
        'Unsynced local drafts exist. Sync or export them first, or explicitly acknowledge discarding unsynced local drafts before switching accounts.',
      check,
    };
  }
  await clearAllLocalCases(database);
  return { cleared: true, check };
}
