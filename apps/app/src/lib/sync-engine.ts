/**
 * CaseQuill Offline-First Multi-Device Sync Engine.
 *
 * Guarantees:
 * - Free tier remains 100% local-only (`planTier === 'free'` never uploads or calls sync APIs).
 * - Exact save-state labels: `Saved on this phone`, `Syncing`, `Synced`,
 *   `Sync paused`, `Sync needs attention`, `Conflict saved as a copy`.
 * - `Synced` is written ONLY after genuine HTTP 200/201 server acknowledgement.
 * - On server version conflict (409 / `conflict_saved_as_copy`), NEVER silently overwrites:
 *   preserves BOTH the server version AND the local conflicting revision as a duplicate copy
 *   with `saveState: 'conflict_saved_as_copy'`, then offers 4-choice explicit resolution
 *   (`keep_local`, `keep_cloud`, `manual_merge`, `save_both`) backed by pre-restore snapshots & Trash.
 * - Uses idempotent `operationId` keys + exponential backoff with jitter.
 * - Enforces shared-device account isolation: refuses silent deletion of unsynced drafts when
 *   switching accounts unless the user explicitly acknowledges wiping local browser data.
 */

import { getPlanDefinition, type PlanTierId } from '@casequill/config';
import {
  CaseFactSchema,
  LocalCaseRecordSchema,
  type CaseFact,
  type ConflictResolutionChoice,
  type LocalCaseRecord,
} from '@casequill/schemas';
import {
  clearAllLocalCases,
  createCaseSnapshot,
  db,
  deleteLocalCase,
  updateCaseMeta,
  type CaseQuillLocalDB,
} from './dexie-db.ts';

export interface SyncTransportOptions {
  apiBaseUrl: string;
  accessToken: string;
  planTier?: PlanTierId;
  deviceId?: string;
  database?: CaseQuillLocalDB;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** When true, skips background auto-sync while the document tab is hidden. */
  skipWhenHidden?: boolean;
}

const activeSyncCycles = new Map<string, Promise<SyncCycleReport>>();

export interface SyncCycleReport {
  status: 'synced' | 'conflict_saved_as_copy' | 'sync_needs_attention' | 'sync_paused';
  pushedCount: number;
  pulledCount: number;
  conflictCopyCount: number;
  duplicateReplayedCount: number;
  errorCode?: string;
  recommendedRetryDelayMs?: number;
}

export interface AccountSwitchCheck {
  hasUnsyncedDrafts: boolean;
  unsyncedCaseCount: number;
  pendingOperationCount: number;
}

export interface SyncQueueSummary {
  pendingCount: number;
  failedCount: number;
  pausedCount: number;
  maxRetryCount: number;
  recommendedRetryDelayMs: number;
  conflictCopyCount: number;
}

export interface FreeUpgradePreview {
  eligibleLocalCases: number;
  totalSnapshots: number;
  estimatedUploadBytes: number;
  estimatedUploadLabel: string;
  alreadySyncedCount: number;
}

/**
 * Deterministic bounded exponential backoff with jitter (1s -> 2s -> 4s -> ... capped at 60s).
 */
export function computeRetryDelayMs(retryCount: number, randomFactor = Math.random()): number {
  const clampedRetry = Math.max(0, Math.min(10, Math.floor(retryCount)));
  const baseMs = Math.min(60_000, 1000 * 2 ** clampedRetry);
  const clampedRand = Math.max(0, Math.min(1, randomFactor));
  return Math.round(baseMs * (0.85 + 0.3 * clampedRand));
}

export async function getSyncQueueSummary(
  database: CaseQuillLocalDB = db,
): Promise<SyncQueueSummary> {
  const [ops, cases] = await Promise.all([
    database.syncOperations.toArray(),
    database.cases.toArray(),
  ]);
  const activeOps = ops.filter((o) => o.status !== 'synced');
  const failedOps = activeOps.filter((o) => o.status === 'failed');
  const pausedOps = activeOps.filter((o) => o.status === 'paused_local_only');
  const maxRetryCount = activeOps.reduce((max, op) => Math.max(max, op.retryCount), 0);
  const conflictCopyCount = cases.filter((c) => c.saveState === 'conflict_saved_as_copy').length;

  return {
    pendingCount: activeOps.length,
    failedCount: failedOps.length,
    pausedCount: pausedOps.length,
    maxRetryCount,
    recommendedRetryDelayMs: failedOps.length > 0 ? computeRetryDelayMs(maxRetryCount, 0.5) : 0,
    conflictCopyCount,
  };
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
 *
 * Strictly enforces local-only privacy when `planTier === 'free'` or offline:
 * zero network requests leave the device.
 */
export async function runSyncCycle(options: SyncTransportOptions): Promise<SyncCycleReport> {
  const database = options.database ?? db;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const baseUrl = options.apiBaseUrl.replace(/\/+$/, '');

  // Plan gate: Free accounts and disabled future plans stay strictly local-only.
  if (options.planTier) {
    const plan = getPlanDefinition(options.planTier);
    if (!plan.cloudSyncEnabled) {
      return {
        status: 'sync_paused',
        pushedCount: 0,
        pulledCount: 0,
        conflictCopyCount: 0,
        duplicateReplayedCount: 0,
        errorCode: 'FREE_PLAN_LOCAL_ONLY',
      };
    }
  }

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

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'sync_paused',
      pushedCount: 0,
      pulledCount: 0,
      conflictCopyCount: 0,
      duplicateReplayedCount: 0,
      errorCode: 'OFFLINE_LOCAL_ONLY',
    };
  }

  if (options.skipWhenHidden && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return {
      status: 'sync_paused',
      pushedCount: 0,
      pulledCount: 0,
      conflictCopyCount: 0,
      duplicateReplayedCount: 0,
      errorCode: 'DOCUMENT_HIDDEN_DEFERRED',
    };
  }

  const dedupeKey = `${baseUrl}|${options.deviceId ?? 'default'}|${options.accessToken.slice(-8)}`;
  const existingCycle = activeSyncCycles.get(dedupeKey);
  if (existingCycle && !options.fetchImpl && !options.database) {
    return existingCycle;
  }

  const runPromise = runSyncCycleInternal(options, database, fetchImpl, timeoutMs, baseUrl);
  if (!options.fetchImpl && !options.database) {
    activeSyncCycles.set(dedupeKey, runPromise);
    runPromise.finally(() => {
      activeSyncCycles.delete(dedupeKey);
    });
  }
  return runPromise;
}

async function runSyncCycleInternal(
  options: SyncTransportOptions,
  database: CaseQuillLocalDB,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  baseUrl: string,
): Promise<SyncCycleReport> {

  let pushedCount = 0;
  let pulledCount = 0;
  let conflictCopyCount = 0;
  let duplicateReplayedCount = 0;

  const pendingOps = (await database.syncOperations.orderBy('createdAt').toArray()).filter(
    (op) => op.status !== 'synced',
  );

  // Deduplicate by entityId while preserving deterministic latest pending operationId per push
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
      templateId?: string;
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
        templateId: isOfflineBorn ? localCase.templateId : undefined,
        caseRef: isOfflineBorn ? localCase.caseRef : undefined,
        title: localCase.title,
        status: localCase.status,
        facts: localCase.facts,
      },
    });
  }

  const sharedHeaders: Record<string, string> = {
    Authorization: `Bearer ${options.accessToken}`,
  };
  if (options.deviceId) {
    sharedHeaders['X-Device-Id'] = options.deviceId;
  }

  if (batchOperations.length > 0) {
    let pushRes: Response;
    let maxRetryAfterFail = 0;
    try {
      pushRes = await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}/api/v1/sync/operations`,
        {
          method: 'POST',
          headers: {
            ...sharedHeaders,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ operations: batchOperations }),
        },
        timeoutMs,
      );
    } catch {
      for (const op of pendingOps) {
        const nextRetry = Math.min(10, op.retryCount + 1);
        maxRetryAfterFail = Math.max(maxRetryAfterFail, nextRetry);
        await database.syncOperations.put({
          ...op,
          status: 'failed',
          retryCount: nextRetry,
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
        recommendedRetryDelayMs: computeRetryDelayMs(maxRetryAfterFail),
      };
    }

    if (
      pushRes.status === 401 ||
      pushRes.status === 403 ||
      pushRes.status >= 500 ||
      pushRes.status === 429 ||
      pushRes.status === 413
    ) {
      let bodyCode = '';
      try {
        const errJson = (await pushRes.json()) as { error?: { code?: string } };
        bodyCode = errJson?.error?.code ?? '';
      } catch {
        // ignore JSON parse issues on error responses
      }

      const errorCode =
        bodyCode ||
        (pushRes.status === 401
          ? 'AUTH_INVALID'
          : pushRes.status === 403
            ? 'PLAN_OR_QUOTA_BLOCKED'
            : pushRes.status === 429
              ? 'RATE_LIMITED'
              : pushRes.status === 413
                ? 'STORAGE_QUOTA_EXCEEDED'
                : 'SERVER_ERROR');

      const isPausedError =
        errorCode === 'CLOUD_SYNC_PAUSED_BY_ADMIN' ||
        errorCode === 'PLAN_SYNC_NOT_INCLUDED' ||
        errorCode === 'ACCOUNT_NOT_ELIGIBLE';

      for (const op of pendingOps) {
        const nextRetry = isPausedError ? op.retryCount : Math.min(10, op.retryCount + 1);
        maxRetryAfterFail = Math.max(maxRetryAfterFail, nextRetry);
        await database.syncOperations.put({
          ...op,
          status: isPausedError ? 'paused_local_only' : 'failed',
          retryCount: nextRetry,
        });
      }
      for (const caseId of entityOpsMap.keys()) {
        const localCase = await database.cases.get(caseId);
        if (localCase) {
          await database.cases.put({
            ...localCase,
            saveState: isPausedError ? 'sync_paused' : 'sync_needs_attention',
          });
        }
      }
      return {
        status: isPausedError ? 'sync_paused' : 'sync_needs_attention',
        pushedCount: 0,
        pulledCount: 0,
        conflictCopyCount: 0,
        duplicateReplayedCount: 0,
        errorCode,
        recommendedRetryDelayMs: isPausedError ? undefined : computeRetryDelayMs(maxRetryAfterFail),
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
        headers: sharedHeaders,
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
 * Resolves a conflict safely using one of 4 explicit user choices:
 * - `keep_local`: overwrites original case fields with the conflict copy's values (after saving a protected pre_restore snapshot) and moves the conflict copy to recoverable Trash.
 * - `keep_cloud`: retains the original synced case and moves the conflict copy to recoverable Trash.
 * - `manual_merge`: saves a protected pre_restore snapshot, merges explicitly chosen fields & title onto original case (preserving all 9 clinical fact states), and moves conflict copy to Trash.
 * - `save_both`: promotes the conflict copy into a normal independent local case so both remain active side by side.
 */
export async function resolveConflictChoice(params: {
  originalCaseId: string;
  conflictCopyId: string;
  choice: ConflictResolutionChoice;
  mergedTitle?: string;
  mergedFacts?: Record<string, CaseFact>;
  database?: CaseQuillLocalDB;
}): Promise<{ primaryCase: LocalCaseRecord; conflictCopyHandledAs: string }> {
  const database = params.database ?? db;
  const original = await database.cases.get(params.originalCaseId);
  const conflictCopy = await database.cases.get(params.conflictCopyId);
  if (!conflictCopy) {
    throw new Error(`CONFLICT_COPY_NOT_FOUND: ${params.conflictCopyId}`);
  }

  if (params.choice === 'save_both') {
    const cleanedTitle = conflictCopy.title.replace(/\s*\[Conflict copy\]$/i, ' (Merged copy)').trim();
    const promoted = await updateCaseMeta(
      conflictCopy.id,
      { title: cleanedTitle || conflictCopy.caseRef, status: 'in_progress' },
      database,
    );
    return {
      primaryCase: original ?? promoted,
      conflictCopyHandledAs: 'promoted_to_independent_case',
    };
  }

  if (!original) {
    throw new Error(`ORIGINAL_CASE_NOT_FOUND: ${params.originalCaseId}`);
  }

  if (params.choice === 'keep_cloud') {
    await deleteLocalCase(conflictCopy.id, database, {
      reason: 'conflict_resolved_keep_cloud',
    });
    return {
      primaryCase: original,
      conflictCopyHandledAs: 'moved_to_trash_keep_cloud',
    };
  }

  // `keep_local` or `manual_merge`: save safety snapshot of cloud/original version BEFORE updating!
  await createCaseSnapshot(
    original.id,
    {
      origin: 'pre_restore',
      summaryLabel: `Before conflict resolution (${params.choice})`,
      isProtected: true,
      skipDedupe: true,
    },
    database,
  );

  const now = new Date().toISOString();
  const nextFactsRaw =
    params.choice === 'keep_local'
      ? conflictCopy.facts
      : params.mergedFacts ?? original.facts;
  const validatedFacts: Record<string, CaseFact> = {};
  for (const [k, f] of Object.entries(nextFactsRaw)) {
    validatedFacts[k] = CaseFactSchema.parse(f);
  }

  const nextTitle =
    params.choice === 'keep_local'
      ? conflictCopy.title.replace(/\s*\[Conflict copy\]$/i, '').trim() || original.title
      : (params.mergedTitle ?? original.title).slice(0, 200);

  const nextRev = original.localRevision + 1;
  const updatedPrimary = LocalCaseRecordSchema.parse({
    ...original,
    title: nextTitle,
    facts: validatedFacts,
    localRevision: nextRev,
    saveState: 'saved_on_phone',
    updatedAt: now,
  });

  await database.transaction(
    'rw',
    database.cases,
    database.localRevisions,
    database.syncOperations,
    async () => {
      await database.cases.put(updatedPrimary);
      await database.localRevisions.add({
        caseId: updatedPrimary.id,
        localRevision: nextRev,
        changedFieldId: `__conflict_${params.choice}__`,
        savedAt: now,
      });
      await database.syncOperations.put({
        operationId: crypto.randomUUID(),
        entityType: 'case',
        entityId: updatedPrimary.id,
        baseServerVersion: original.serverVersion,
        localRevision: nextRev,
        createdAt: now,
        status: 'paused_local_only',
        retryCount: 0,
      });
    },
  );

  await deleteLocalCase(conflictCopy.id, database, {
    reason: `conflict_resolved_${params.choice}`,
  });

  return {
    primaryCase: updatedPrimary,
    conflictCopyHandledAs: `merged_into_original_and_archived_copy_to_trash`,
  };
}

/**
 * Inspects local data prior to Free -> Plus/Pro cloud sync migration.
 */
export async function prepareFreeToCloudUpgradePreview(
  database: CaseQuillLocalDB = db,
): Promise<FreeUpgradePreview> {
  const [cases, snapshots] = await Promise.all([
    database.cases.toArray(),
    database.caseSnapshots.toArray(),
  ]);
  const userCases = cases.filter((c) => !c.isSyntheticSample);
  const bytes = new TextEncoder().encode(JSON.stringify(userCases)).length;
  const mb = bytes / (1024 * 1024);
  const label = mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  return {
    eligibleLocalCases: userCases.filter((c) => c.saveState !== 'synced').length,
    totalSnapshots: snapshots.length,
    estimatedUploadBytes: bytes,
    estimatedUploadLabel: label,
    alreadySyncedCount: userCases.filter((c) => c.saveState === 'synced').length,
  };
}

/**
 * Executes a resumable, non-destructive Free -> Paid upgrade upload cycle.
 * Local drafts remain safely in IndexedDB even if interrupted mid-transfer.
 */
export async function runFreeToPlusMigration(
  options: SyncTransportOptions & {
    onProgress?: (report: { completed: number; total: number; status: string }) => void;
  },
): Promise<SyncCycleReport> {
  const plan = options.planTier ? getPlanDefinition(options.planTier) : getPlanDefinition('free');
  if (!plan.cloudSyncEnabled) {
    return {
      status: 'sync_paused',
      pushedCount: 0,
      pulledCount: 0,
      conflictCopyCount: 0,
      duplicateReplayedCount: 0,
      errorCode: 'FREE_PLAN_LOCAL_ONLY',
    };
  }
  const database = options.database ?? db;
  const preview = await prepareFreeToCloudUpgradePreview(database);
  options.onProgress?.({ completed: 0, total: preview.eligibleLocalCases, status: 'starting' });
  const report = await runSyncCycle(options);
  options.onProgress?.({
    completed: report.pushedCount,
    total: preview.eligibleLocalCases,
    status: report.status,
  });
  return report;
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
