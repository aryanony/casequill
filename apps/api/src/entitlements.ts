/**
 * CaseQuill Server-Side Freemium Entitlements, Cloud Quotas, Device Caps,
 * SHA-256 Cloud Backups, Payment Webhook State Transitions, and Admin Cost Ops.
 *
 * Security invariants:
 * - Plan tier is strictly server-authoritative (never trusts client headers).
 * - Free tier cannot upload, sync, or create cloud backups.
 * - Downgraded/payment-failed accounts NEVER lose existing data — reads & exports stay intact.
 * - Admin aggregation exposes ONLY non-PHI counts, byte totals, and cost indicators.
 */

import crypto from 'node:crypto';
import {
  getPlanDefinition,
  type PlanEntitlementDefinition,
  type PlanLimitOverrides,
  type PlanTierId,
} from '@casequill/config';
import type {
  CaseVersionSnapshot,
  LocalCaseRecord,
  LocalDeletedCase,
  RegisteredDevice,
  SubscriptionStatus,
} from '@casequill/schemas';
import type { ServerBillingStore } from './billing-store.ts';

export interface AccountEntitlementRecord {
  ownerId: string;
  planTier: PlanTierId;
  subscriptionStatus: SubscriptionStatus;
  downgradeGraceEndsAt: string | null;
  previewExpiresAt?: string | null;
  previewSourceAttributionId?: string | null;
  updatedAt: string;
}

export interface CloudBackupEntry {
  backupId: string;
  ownerId: string;
  integritySha256: string;
  caseCount: number;
  snapshotCount: number;
  deletedCount: number;
  sizeBytes: number;
  cases: LocalCaseRecord[];
  deletedCases: LocalDeletedCase[];
  snapshots: CaseVersionSnapshot[];
  expiresAt: string;
  createdAt: string;
}

export interface CloudSyncOpsControls {
  pauseCloudSync: boolean;
  pauseCloudUploads: boolean;
  pauseReason: string | null;
  updatedAt: string;
  updatedByHash: string | null;
  planOverrides: Partial<Record<PlanTierId, PlanLimitOverrides>>;
}

export interface StorageSyncMetrics {
  syncSuccessCount: number;
  syncFailureCount: number;
  syncConflictCount: number;
  backupSuccessCount: number;
  backupFailureCount: number;
  backupRestoreDrillCount: number;
  quotaRejectionCount: number;
  deviceCapRejectionCount: number;
  lastBackupCreatedAt: string | null;
}

function canonicalSortValue(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalSortValue(v)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalSortValue(obj[k])}`)
    .join(',')}}`;
}

export function computeServerSha256(payload: unknown): string {
  return crypto.createHash('sha256').update(canonicalSortValue(payload)).digest('hex');
}

export function verifyPaymentWebhookSignature(
  rawPayload: string,
  signatureHex: string | undefined,
  secret: string,
): boolean {
  if (!secret || !signatureHex) return false;
  const normalizedSig = signatureHex.replace(/^sha256=/i, '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normalizedSig)) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(normalizedSig, 'hex'),
    );
  } catch {
    return false;
  }
}

export class AccountEntitlementStore {
  readonly defaultPlanTier: PlanTierId;
  private entitlements = new Map<string, AccountEntitlementRecord>();
  private userUsageBytes = new Map<string, number>();
  private userDevices = new Map<string, Map<string, RegisteredDevice>>();
  private cloudBackups = new Map<string, CloudBackupEntry[]>();
  private processedWebhookEventIds = new Set<string>();

  controls: CloudSyncOpsControls = {
    pauseCloudSync: false,
    pauseCloudUploads: false,
    pauseReason: null,
    updatedAt: new Date().toISOString(),
    updatedByHash: null,
    planOverrides: {},
  };

  metrics: StorageSyncMetrics = {
    syncSuccessCount: 0,
    syncFailureCount: 0,
    syncConflictCount: 0,
    backupSuccessCount: 0,
    backupFailureCount: 0,
    backupRestoreDrillCount: 0,
    quotaRejectionCount: 0,
    deviceCapRejectionCount: 0,
    lastBackupCreatedAt: null,
  };

  constructor(
    defaultPlanTier: PlanTierId = 'free',
    private readonly billingStore?: ServerBillingStore,
  ) {
    this.defaultPlanTier = defaultPlanTier;
  }

  getAccountRecord(userId: string): AccountEntitlementRecord {
    const existing = this.entitlements.get(userId);
    if (existing) return existing;
    const created: AccountEntitlementRecord = {
      ownerId: userId,
      planTier: this.defaultPlanTier,
      subscriptionStatus: 'active',
      downgradeGraceEndsAt: null,
      updatedAt: new Date().toISOString(),
    };
    this.entitlements.set(userId, created);
    return created;
  }

  setAccountPlan(
    userId: string,
    planTier: PlanTierId,
    subscriptionStatus: SubscriptionStatus = 'active',
    downgradeGraceEndsAt: string | null = null,
  ): AccountEntitlementRecord {
    const rec: AccountEntitlementRecord = {
      ownerId: userId,
      planTier,
      subscriptionStatus,
      downgradeGraceEndsAt,
      previewExpiresAt: null,
      previewSourceAttributionId: null,
      updatedAt: new Date().toISOString(),
    };
    this.entitlements.set(userId, rec);
    return rec;
  }

  grantReferralPreview(params: {
    userId: string;
    planTier: PlanTierId;
    expiresAt: string;
    attributionId: string;
  }): AccountEntitlementRecord {
    const rec: AccountEntitlementRecord = {
      ownerId: params.userId,
      planTier: params.planTier,
      subscriptionStatus: 'active',
      downgradeGraceEndsAt: null,
      previewExpiresAt: params.expiresAt,
      previewSourceAttributionId: params.attributionId,
      updatedAt: new Date().toISOString(),
    };
    this.entitlements.set(params.userId, rec);
    return rec;
  }

  getEffectiveEntitlement(userId: string): {
    account: AccountEntitlementRecord;
    limits: PlanEntitlementDefinition;
    readAndExportAllowed: boolean;
  } {
    let account = this.getAccountRecord(userId);
    const nowIso = new Date().toISOString();
    if (account.previewExpiresAt && account.previewExpiresAt <= nowIso) {
      account = {
        ...account,
        planTier: 'free',
        subscriptionStatus: 'expired',
        previewExpiresAt: null,
        updatedAt: nowIso,
      };
      this.entitlements.set(userId, account);
    }

    const dynamicPlans = this.billingStore?.publishedCatalogue.plans;
    const baseLimits = getPlanDefinition(
      account.planTier,
      this.controls.planOverrides,
      dynamicPlans,
    );

    // Downgraded, cancelled-expired, or refunded users NEVER lose read/export access to existing cloud data
    if (
      account.subscriptionStatus === 'downgraded_read_only' ||
      account.subscriptionStatus === 'expired'
    ) {
      return {
        account,
        limits: {
          ...baseLimits,
          cloudSyncEnabled: false,
          cloudBackupEnabled: false,
        },
        readAndExportAllowed: true,
      };
    }

    return {
      account,
      limits: baseLimits,
      readAndExportAllowed: true,
    };
  }

  getCloudUsageBytes(userId: string, casesOwned: LocalCaseRecord[]): number {
    const casesBytes = Buffer.byteLength(JSON.stringify(casesOwned), 'utf8');
    const backupsBytes = (this.cloudBackups.get(userId) ?? []).reduce(
      (sum, b) => sum + b.sizeBytes,
      0,
    );
    const total = casesBytes + backupsBytes;
    this.userUsageBytes.set(userId, total);
    return total;
  }

  checkSyncWriteEligibility(params: {
    userId: string;
    casesOwned: LocalCaseRecord[];
    incomingBytes: number;
    creatingNewCaseCount?: number;
    deviceId?: string;
    deviceName?: string;
    platform?: string;
    browser?: string;
  }): { allowed: true } | { allowed: false; httpStatus: number; code: string; message: string } {
    if (this.controls.pauseCloudSync) {
      return {
        allowed: false,
        httpStatus: 503,
        code: 'CLOUD_SYNC_PAUSED_BY_ADMIN',
        message:
          this.controls.pauseReason ||
          'Cloud sync is temporarily paused by operations. Local saving on your device continues normally.',
      };
    }

    if (this.controls.pauseCloudUploads) {
      return {
        allowed: false,
        httpStatus: 503,
        code: 'CLOUD_UPLOADS_PAUSED_BY_ADMIN',
        message:
          this.controls.pauseReason ||
          'New cloud uploads are temporarily paused for maintenance. Reads and exports remain available.',
      };
    }

    const { account, limits } = this.getEffectiveEntitlement(params.userId);
    if (
      account.subscriptionStatus === 'downgraded_read_only' ||
      account.subscriptionStatus === 'expired'
    ) {
      return {
        allowed: false,
        httpStatus: 403,
        code: 'DOWNGRADED_READ_ONLY',
        message:
          'Your subscription has downgraded to Free read-only mode for prior cloud items. Export your data freely or renew Starter, Plus, or Pro to resume uploading.',
      };
    }

    if (!limits.cloudSyncEnabled) {
      return {
        allowed: false,
        httpStatus: 403,
        code: 'PLAN_SYNC_NOT_INCLUDED',
        message:
          'Free accounts stay 100% local on your device. Upgrade to Starter, Plus, or Pro for encrypted cloud sync.',
      };
    }

    const newCreates = params.creatingNewCaseCount ?? 0;
    if (newCreates > 0) {
      const activeCount = params.casesOwned.filter((c) => c.status !== 'archived').length;
      if (activeCount + newCreates > limits.maxActiveCases) {
        this.metrics.quotaRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: 'CASE_QUOTA_EXCEEDED',
          message: `Active case quota reached (${limits.maxActiveCases} cases on ${limits.shortLabel}). Archive older drafts or upgrade your plan — existing cases remain safe.`,
        };
      }
    }

    // Active device cap enforcement when a device identity is present
    if (params.deviceId) {
      const devicesMap = this.userDevices.get(params.userId) ?? new Map<string, RegisteredDevice>();
      this.userDevices.set(params.userId, devicesMap);

      const existingDev = devicesMap.get(params.deviceId);
      const activeCount = Array.from(devicesMap.values()).filter((d) => !d.revokedAt).length;

      if (existingDev?.revokedAt) {
        this.metrics.deviceCapRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: 'DEVICE_REVOKED',
          message: 'This device session was revoked. Re-authenticate or remove old devices in Storage & Data Centre.',
        };
      }

      if (!existingDev && activeCount >= limits.maxActiveDevices) {
        this.metrics.deviceCapRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: 'DEVICE_LIMIT_REACHED',
          message: `Plan limit reached (${limits.maxActiveDevices} active devices). Revoke an unused device or upgrade your plan.`,
        };
      }

      devicesMap.set(params.deviceId, {
        deviceId: params.deviceId,
        deviceName: (params.deviceName || existingDev?.deviceName || 'Authorized Device').slice(0, 120),
        platform: (params.platform || existingDev?.platform || 'Web').slice(0, 60),
        browser: (params.browser || existingDev?.browser || 'Browser').slice(0, 60),
        lastActiveAt: new Date().toISOString(),
        isCurrent: false,
        revokedAt: null,
      });
    }

    const usedBytes = this.getCloudUsageBytes(params.userId, params.casesOwned);
    if (usedBytes + Math.max(0, params.incomingBytes) > limits.cloudStorageQuotaBytes) {
      this.metrics.quotaRejectionCount += 1;
      return {
        allowed: false,
        httpStatus: 413,
        code: 'STORAGE_QUOTA_EXCEEDED',
        message: 'Cloud storage allowance reached. Export & archive/clean up Trash or upgrade your plan — no existing cases were deleted.',
      };
    }

    return { allowed: true };
  }

  listDevices(userId: string): RegisteredDevice[] {
    const map = this.userDevices.get(userId);
    if (!map) return [];
    return Array.from(map.values()).sort((a, b) =>
      b.lastActiveAt.localeCompare(a.lastActiveAt),
    );
  }

  registerDevice(
    userId: string,
    input: { deviceId: string; deviceName: string; platform: string; browser: string },
  ): { ok: true; device: RegisteredDevice } | { ok: false; code: string; message: string } {
    const { limits } = this.getEffectiveEntitlement(userId);
    if (!limits.cloudSyncEnabled) {
      return {
        ok: false,
        code: 'PLAN_SYNC_NOT_INCLUDED',
        message: 'Cloud device registration requires Starter, Plus, or Pro.',
      };
    }
    const map = this.userDevices.get(userId) ?? new Map<string, RegisteredDevice>();
    this.userDevices.set(userId, map);

    const existing = map.get(input.deviceId);
    const activeCount = Array.from(map.values()).filter((d) => !d.revokedAt).length;
    if (!existing && activeCount >= limits.maxActiveDevices) {
      this.metrics.deviceCapRejectionCount += 1;
      return {
        ok: false,
        code: 'DEVICE_LIMIT_REACHED',
        message: `Maximum active devices (${limits.maxActiveDevices}) reached for your current plan.`,
      };
    }

    const device: RegisteredDevice = {
      deviceId: input.deviceId.slice(0, 80),
      deviceName: input.deviceName.slice(0, 120),
      platform: input.platform.slice(0, 60),
      browser: input.browser.slice(0, 60),
      lastActiveAt: new Date().toISOString(),
      isCurrent: false,
      revokedAt: null,
    };
    map.set(device.deviceId, device);
    return { ok: true, device };
  }

  revokeDevice(userId: string, deviceId: string): RegisteredDevice | null {
    const map = this.userDevices.get(userId);
    const existing = map?.get(deviceId);
    if (!existing || !map) return null;
    const updated: RegisteredDevice = {
      ...existing,
      revokedAt: new Date().toISOString(),
    };
    map.set(deviceId, updated);
    return updated;
  }

  createCloudBackup(params: {
    userId: string;
    casesOwned: LocalCaseRecord[];
    deletedCases?: LocalDeletedCase[];
    snapshots?: CaseVersionSnapshot[];
  }):
    | { ok: true; backup: CloudBackupEntry }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const { limits, account } = this.getEffectiveEntitlement(params.userId);
    if (this.controls.pauseCloudUploads || this.controls.pauseCloudSync) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 503,
        code: 'CLOUD_UPLOADS_PAUSED_BY_ADMIN',
        message: 'Cloud backup creation is temporarily paused by operations.',
      };
    }

    if (account.subscriptionStatus === 'downgraded_read_only' || !limits.cloudBackupEnabled) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 403,
        code: 'PLAN_BACKUP_NOT_INCLUDED',
        message: 'Cloud backups are available on Plus and Pro plans. Free users can always export JSON backups locally.',
      };
    }

    const deletedCases = params.deletedCases ?? [];
    const snapshots = params.snapshots ?? [];
    const payload = {
      cases: params.casesOwned,
      deletedCases,
      snapshots,
    };
    const integritySha256 = computeServerSha256(payload);
    const sizeBytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');

    const usedBytes = this.getCloudUsageBytes(params.userId, params.casesOwned);
    if (usedBytes + sizeBytes > limits.cloudStorageQuotaBytes) {
      this.metrics.quotaRejectionCount += 1;
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 413,
        code: 'STORAGE_QUOTA_EXCEEDED',
        message: 'Cloud backup would exceed your storage quota. Clean old backups or upgrade to Pro.',
      };
    }

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + Math.max(1, limits.backupRetentionDays) * 86_400_000,
    ).toISOString();

    const entry: CloudBackupEntry = {
      backupId: `cbak_${crypto.randomUUID().slice(0, 12)}`,
      ownerId: params.userId,
      integritySha256,
      caseCount: params.casesOwned.length,
      snapshotCount: snapshots.length,
      deletedCount: deletedCases.length,
      sizeBytes,
      cases: params.casesOwned.map((c) => JSON.parse(JSON.stringify(c)) as LocalCaseRecord),
      deletedCases: deletedCases.map((d) => JSON.parse(JSON.stringify(d)) as LocalDeletedCase),
      snapshots: snapshots.map((s) => JSON.parse(JSON.stringify(s)) as CaseVersionSnapshot),
      expiresAt,
      createdAt: now.toISOString(),
    };

    const list = this.cloudBackups.get(params.userId) ?? [];
    list.unshift(entry);
    this.cloudBackups.set(params.userId, list);
    this.metrics.backupSuccessCount += 1;
    this.metrics.lastBackupCreatedAt = entry.createdAt;

    return { ok: true, backup: entry };
  }

  listCloudBackups(userId: string): Array<Omit<CloudBackupEntry, 'cases' | 'deletedCases' | 'snapshots'>> {
    const nowIso = new Date().toISOString();
    const list = (this.cloudBackups.get(userId) ?? []).filter((b) => b.expiresAt > nowIso);
    return list.map(({ cases: _c, deletedCases: _d, snapshots: _s, ...meta }) => meta);
  }

  findOwnedBackupRaw(userId: string, backupId: string): CloudBackupEntry | null {
    const list = this.cloudBackups.get(userId) ?? [];
    return list.find((b) => b.backupId === backupId) ?? null;
  }

  restoreCloudBackup(
    userId: string,
    backupId: string,
  ):
    | { ok: true; backup: CloudBackupEntry }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const found = this.findOwnedBackupRaw(userId, backupId);
    if (!found) {
      return {
        ok: false,
        httpStatus: 404,
        code: 'BACKUP_NOT_FOUND',
        message: 'Cloud backup not found for this account.',
      };
    }

    const verifiedHash = computeServerSha256({
      cases: found.cases,
      deletedCases: found.deletedCases,
      snapshots: found.snapshots,
    });

    if (verifiedHash !== found.integritySha256) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 422,
        code: 'BACKUP_INTEGRITY_FAILED',
        message: 'Backup SHA-256 checksum verification failed; restore aborted safely.',
      };
    }

    this.metrics.backupRestoreDrillCount += 1;
    return { ok: true, backup: found };
  }

  applyPaymentWebhook(input: {
    eventId: string;
    provider: string;
    eventType:
      | 'payment.captured'
      | 'subscription.activated'
      | 'subscription.upgraded'
      | 'subscription.charged'
      | 'subscription.payment_failed'
      | 'subscription.cancelled'
      | 'subscription.expired'
      | 'subscription.downgraded'
      | 'refund.processed';
    userId: string;
    targetPlan?: PlanTierId;
    amountInr?: number;
    refundAmountInr?: number;
  }): { deduplicated: boolean; entitlement: AccountEntitlementRecord } {
    if (this.processedWebhookEventIds.has(input.eventId)) {
      return {
        deduplicated: true,
        entitlement: this.getAccountRecord(input.userId),
      };
    }
    this.processedWebhookEventIds.add(input.eventId);

    const existing = this.getAccountRecord(input.userId);
    const now = new Date();

    if (
      input.eventType === 'payment.captured' ||
      input.eventType === 'subscription.activated' ||
      input.eventType === 'subscription.upgraded' ||
      input.eventType === 'subscription.charged'
    ) {
      const nextPlan: PlanTierId =
        input.targetPlan === 'pro' ||
        input.targetPlan === 'plus' ||
        input.targetPlan === 'starter'
          ? input.targetPlan
          : existing.planTier === 'free'
            ? 'plus'
            : existing.planTier;
      const entitlement = this.setAccountPlan(input.userId, nextPlan, 'active', null);
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: nextPlan,
        status: 'active',
        eventType: input.eventType,
        amountInr: input.amountInr,
        provider: input.provider === 'sandbox_mock' ? 'sandbox_mock' : 'razorpay',
      });
      return { deduplicated: false, entitlement };
    }

    if (input.eventType === 'subscription.payment_failed') {
      const graceEnds = new Date(now.getTime() + 7 * 86_400_000).toISOString();
      const entitlement = this.setAccountPlan(
        input.userId,
        existing.planTier,
        'past_due',
        graceEnds,
      );
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: existing.planTier,
        status: 'past_due',
        eventType: input.eventType,
        amountInr: input.amountInr,
      });
      return { deduplicated: false, entitlement };
    }

    if (input.eventType === 'subscription.expired') {
      const entitlement = this.setAccountPlan(input.userId, 'free', 'expired', null);
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: 'free',
        status: 'expired',
        eventType: input.eventType,
      });
      return { deduplicated: false, entitlement };
    }

    if (input.eventType === 'refund.processed') {
      const entitlement = this.setAccountPlan(
        input.userId,
        'free',
        'downgraded_read_only',
        null,
      );
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: 'free',
        status: 'downgraded_read_only',
        eventType: input.eventType,
        refundAmountInr: input.refundAmountInr,
      });
      return { deduplicated: false, entitlement };
    }

    // `subscription.cancelled` or `subscription.downgraded`:
    // NEVER deletes existing cloud cases or backups — preserves read/export access!
    const entitlement = this.setAccountPlan(
      input.userId,
      'free',
      'downgraded_read_only',
      null,
    );
    this.billingStore?.recordWebhookTransactionEvent({
      userId: input.userId,
      planTier: 'free',
      status: 'downgraded_read_only',
      eventType: input.eventType,
    });
    return {
      deduplicated: false,
      entitlement,
    };
  }

  getAdminStorageOpsSummary(allCases: LocalCaseRecord[]): {
    privacyBoundary: 'AGGREGATED_NON_PHI_METADATA_ONLY';
    planDistribution: Record<PlanTierId, number>;
    totalCloudCases: number;
    totalCloudBackups: number;
    totalCloudStorageBytes: number;
    totalBackupsBytes: number;
    syncMetrics: StorageSyncMetrics;
    controls: CloudSyncOpsControls;
    unitEconomicsEstimate: {
      disclaimer: string;
      currentMonthlyStorageUsdEstimate: number;
      benchmarksMonthlyUsd: Array<{ activeUsers: number; estimatedMonthlyInfraUsd: number; assumedPaidSharePct: number }>;
    };
  } {
    const planDistribution: Record<PlanTierId, number> = {
      free: 0,
      starter: 0,
      plus: 0,
      pro: 0,
      institution_future: 0,
    };
    for (const acc of this.entitlements.values()) {
      planDistribution[acc.planTier] = (planDistribution[acc.planTier] ?? 0) + 1;
    }

    const totalCasesBytes = Buffer.byteLength(JSON.stringify(allCases), 'utf8');
    let totalCloudBackups = 0;
    let totalBackupsBytes = 0;
    for (const list of this.cloudBackups.values()) {
      totalCloudBackups += list.length;
      totalBackupsBytes += list.reduce((s, b) => s + b.sizeBytes, 0);
    }
    const totalCloudStorageBytes = totalCasesBytes + totalBackupsBytes;

    // Conservative storage + WAL/PITR estimate (~$0.125/GB-month DB + backup replication margin)
    const gbUsed = totalCloudStorageBytes / (1024 * 1024 * 1024);
    const currentMonthlyStorageUsdEstimate = Number((gbUsed * 0.25).toFixed(4));

    return {
      privacyBoundary: 'AGGREGATED_NON_PHI_METADATA_ONLY',
      planDistribution,
      totalCloudCases: allCases.length,
      totalCloudBackups,
      totalCloudStorageBytes,
      totalBackupsBytes,
      syncMetrics: { ...this.metrics },
      controls: { ...this.controls },
      unitEconomicsEstimate: {
        disclaimer:
          'Estimated infrastructure cost model (labeled projection; not billed telemetry). Free users incur zero cloud DB storage cost.',
        currentMonthlyStorageUsdEstimate,
        benchmarksMonthlyUsd: [
          { activeUsers: 100, estimatedMonthlyInfraUsd: 25, assumedPaidSharePct: 15 },
          { activeUsers: 1000, estimatedMonthlyInfraUsd: 55, assumedPaidSharePct: 15 },
          { activeUsers: 10000, estimatedMonthlyInfraUsd: 240, assumedPaidSharePct: 15 },
        ],
      },
    };
  }
}
