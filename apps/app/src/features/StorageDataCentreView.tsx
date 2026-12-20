import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  convertDynamicPlanToLegacyDefinition,
  formatInr,
  formatStorageQuotaLabel,
  type PlanTierId,
} from '@casequill/config';
import type { BillingInterval, LocalDeletedCase, RegisteredDevice } from '@casequill/schemas';
import {
  AlertTriangle,
  ArchiveRestore,
  CheckCircle2,
  CloudOff,
  CreditCard,
  Download,
  ExternalLink,
  FileJson,
  HardDrive,
  Laptop,
  Lock,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  applyBackupRestoreImport,
  ensureCurrentDevice,
  exportPortableBackupV3Json,
  inspectLocalStorageFootprint,
  listDeletedCases,
  listLocalBackupHistory,
  listLocalDevices,
  permanentlyDeleteLocalCase,
  previewBackupRestore,
  restoreDeletedLocalCase,
  revokeLocalDevice,
  type LocalBackupRecord,
  type LocalStorageFootprint,
} from '../lib/dexie-db.ts';
import type { ParsedBackupPreview } from '../lib/backup-crypto.ts';
import { usePublishedPricingState } from '../lib/pricing-store.ts';
import {
  getSyncQueueSummary,
  prepareFreeToCloudUpgradePreview,
  type FreeUpgradePreview,
  type SyncQueueSummary,
} from '../lib/sync-engine.ts';
import { formatStorageBytes, requestPersistentStorage } from '../lib/pwa-capabilities.ts';

export interface StorageDataCentreViewProps {
  localCaseCount: number;
  pendingSyncCount: number;
  currentPlanTier?: PlanTierId;
  onCasesMutated: () => Promise<void> | void;
  onNotify?: (message: string, category?: 'success' | 'warning' | 'error' | 'info' | 'sync') => void;
  onOpenUpgrade?: (
    planTier?: PlanTierId,
    interval?: BillingInterval,
    mode?: 'checkout' | 'manage_subscription',
  ) => void;
  onOpenPricingPage?: () => void;
}

export const StorageDataCentreView: React.FC<StorageDataCentreViewProps> = ({
  localCaseCount,
  pendingSyncCount,
  currentPlanTier,
  onCasesMutated,
  onNotify,
  onOpenUpgrade,
  onOpenPricingPage,
}) => {
  const { catalogue, subscription } = usePublishedPricingState();
  const [footprint, setFootprint] = useState<LocalStorageFootprint | null>(null);
  const [deletedCases, setDeletedCases] = useState<LocalDeletedCase[]>([]);
  const [devices, setDevices] = useState<RegisteredDevice[]>([]);
  const [backupHistory, setBackupHistory] = useState<LocalBackupRecord[]>([]);
  const [syncSummary, setSyncSummary] = useState<SyncQueueSummary | null>(null);
  const [upgradePreview, setUpgradePreview] = useState<FreeUpgradePreview | null>(null);

  const [restoreJsonRaw, setRestoreJsonRaw] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<ParsedBackupPreview | null>(null);
  const [restoreStatusMsg, setRestoreStatusMsg] = useState<string | null>(null);
  const [confirmPermDeleteId, setConfirmPermDeleteId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showUpgradePreview, setShowUpgradePreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTier = currentPlanTier ?? subscription.planTier;
  const activeDynamicPlan =
    catalogue.plans.find((p) => p.id === activeTier) ??
    catalogue.plans.find((p) => p.id === 'free') ??
    catalogue.plans[0];
  const currentPlan = convertDynamicPlanToLegacyDefinition(activeDynamicPlan);

  const refreshData = useCallback(async () => {
    try {
      await ensureCurrentDevice();
      const [fp, trash, devs, baks, queue, upg] = await Promise.all([
        inspectLocalStorageFootprint(currentPlan.maxLocalCasesSoftLimit),
        listDeletedCases(),
        listLocalDevices(),
        listLocalBackupHistory(),
        getSyncQueueSummary(),
        prepareFreeToCloudUpgradePreview(),
      ]);
      setFootprint(fp);
      setDeletedCases(trash);
      setDevices(devs);
      setBackupHistory(baks);
      setSyncSummary(queue);
      setUpgradePreview(upg);
    } catch {
      // Keep UI resilient if IndexedDB is temporarily locked
    }
  }, [currentPlan.maxLocalCasesSoftLimit]);

  useEffect(() => {
    void refreshData();
  }, [refreshData, localCaseCount, pendingSyncCount]);

  const handleExportV3Backup = async () => {
    setBusyAction('export_v3');
    try {
      const { json, metadata } = await exportPortableBackupV3Json();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `casequill-backup-v3-${metadata.createdAt.slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      await refreshData();
      onNotify?.(
        `Exported SHA-256 verified backup (${metadata.caseCount} cases, ${metadata.snapshotCount} snapshots).`,
        'success',
      );
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Backup export failed.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleBackupFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setRestoreStatusMsg(null);
    try {
      const text = await file.text();
      const preview = await previewBackupRestore(text);
      setRestoreJsonRaw(text);
      setRestorePreview(preview);
      if (!preview.valid) {
        onNotify?.(preview.errorMessage ?? 'Backup file validation failed.', 'error');
      }
    } catch {
      setRestoreStatusMsg('Could not read the selected file.');
    } finally {
      event.target.value = '';
    }
  };

  const handleApplyRestore = async (
    mode: 'import_missing_only' | 'duplicate_conflicts_as_copies',
  ) => {
    if (!restoreJsonRaw) return;
    setBusyAction('apply_restore');
    try {
      const result = await applyBackupRestoreImport(restoreJsonRaw, mode);
      await onCasesMutated();
      await refreshData();
      setRestoreJsonRaw(null);
      setRestorePreview(null);
      const msg = `Restored ${result.importedCount} missing cases${
        result.duplicatedConflictCount > 0
          ? `, ${result.duplicatedConflictCount} as safe copies`
          : ''
      }${result.skippedCount > 0 ? ` (${result.skippedCount} existing kept untouched)` : ''}.`;
      setRestoreStatusMsg(msg);
      onNotify?.(msg, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Restore failed without modifying existing cases.';
      setRestoreStatusMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreFromTrash = async (caseId: string) => {
    setBusyAction(`restore_${caseId}`);
    try {
      const restored = await restoreDeletedLocalCase(caseId);
      await onCasesMutated();
      await refreshData();
      onNotify?.(`Restored ${restored.caseRef} cleanly to your active drafts.`, 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Could not restore case from Trash.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePermanentDelete = async (caseId: string) => {
    setBusyAction(`perm_${caseId}`);
    try {
      await permanentlyDeleteLocalCase(caseId);
      setConfirmPermDeleteId(null);
      await refreshData();
      onNotify?.('Permanently removed draft from this browser.', 'info');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestPersistence = async () => {
    const res = await requestPersistentStorage();
    await refreshData();
    onNotify?.(
      res.granted
        ? 'Browser persistent storage protection granted.'
        : 'Browser kept best-effort storage. Download JSON backups periodically for extra safety.',
      res.granted ? 'success' : 'info',
    );
  };

  return (
    <section
      aria-label="Storage, backups, trash recovery, and plan details"
      data-testid="storage-data-centre"
      className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-[240px]">
          <HardDrive
            className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1 flex-1 min-w-0">
            <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Storage, Backup, Recovery &amp; Plan Centre
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Your notes are saved offline-first on this device. Export SHA-256 verified backups,
              preview and restore JSON files, or recover recently deleted drafts anytime — always free.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleExportV3Backup()}
          disabled={busyAction === 'export_v3'}
          data-testid="sdc-export-v3-btn"
          className="cq-press min-h-[42px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{busyAction === 'export_v3' ? 'Exporting…' : 'Export Verified Backup (JSON)'}</span>
        </button>
      </div>

      {/* Quota Warning Banner (Non-destructive) */}
      {(footprint?.isApproachingSoftLimit || footprint?.isNearlyFullQuota) && (
        <div
          role="alert"
          data-testid="sdc-quota-warning"
          className="rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04] border border-[#C98A2B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#6B4208] dark:text-[#FFF4DF]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <span className="font-semibold">Storage nearly full:</span>{' '}
            {footprint.isNearlyFullQuota
              ? 'Browser storage quota is above 80%.'
              : `You have ${footprint.activeCaseCount} of ${footprint.softCaseLimit} recommended local drafts.`}{' '}
            No existing drafts were touched. Download a verified JSON backup or empty old Trash items to free space.
          </div>
        </div>
      )}

      {/* Golden-Ratio Metric Grid: Local Storage Health vs Account Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Local IndexedDB Card */}
        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              On This Device (IndexedDB)
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-[11px] font-semibold text-[#172B36] dark:text-[#E2ECEF]">
              {footprint?.isPersistentStorage ? 'Persistent Storage' : 'Standard Browser Storage'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <div className="text-[#526571] dark:text-[#A3B4BE]">Drafts / Archived</div>
              <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                {footprint?.draftCaseCount ?? localCaseCount} / {footprint?.archivedCaseCount ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[#526571] dark:text-[#A3B4BE]">Case Footprint</div>
              <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                {footprint ? formatStorageBytes(footprint.totalUsedBytes) : '—'}
              </div>
            </div>
            <div>
              <div className="text-[#526571] dark:text-[#A3B4BE]">History Snapshots</div>
              <div className="font-mono-code text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                {footprint?.snapshotCount ?? 0} ({formatStorageBytes(footprint?.snapshotsBytes ?? 0)})
              </div>
            </div>
            <div>
              <div className="text-[#526571] dark:text-[#A3B4BE]">Browser Quota</div>
              <div className="font-mono-code text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                {footprint?.browserQuotaBytes ? formatStorageBytes(footprint.browserQuotaBytes) : 'Adaptive'}
              </div>
            </div>
          </div>

          {!footprint?.isPersistentStorage && (
            <button
              type="button"
              onClick={() => void handleRequestPersistence()}
              data-testid="sdc-request-persistence-btn"
              className="self-start min-h-[36px] px-3 rounded-lg border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
            >
              Protect browser storage against eviction
            </button>
          )}
        </div>

        {/* Plan & Cloud Sync Boundary Card */}
        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              Active Plan &amp; Sync Boundary
            </span>
            <span
              data-testid="sdc-plan-badge"
              className="px-2 py-0.5 rounded-md bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE]"
            >
              {currentPlan.shortLabel} ({subscription.status.replace(/_/g, ' ')})
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-[#172B36] dark:text-[#E2ECEF] font-semibold tabular-nums">
            <span>Active Case Allowance</span>
            <span className="font-mono-code">
              {footprint?.activeCaseCount ?? localCaseCount} / {currentPlan.maxActiveCases.toLocaleString('en-IN')}
            </span>
          </div>

          {!currentPlan.cloudSyncEnabled ? (
            <div className="space-y-2 text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              <div className="flex items-center gap-2 font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                <CloudOff className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>100% Local-Only Privacy Mode</span>
              </div>
              <p>
                Free accounts never upload cases to any server. Local editing, milestone snapshots,
                Trash recovery, and JSON backup/restore remain completely free forever.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {onOpenUpgrade && (
                  <button
                    type="button"
                    onClick={() => onOpenUpgrade('plus', 'monthly', 'checkout')}
                    data-testid="sdc-upgrade-plan-btn"
                    className="min-h-[36px] px-3.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upgrade Cloud Plan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowUpgradePreview((v) => !v)}
                  data-testid="sdc-upgrade-preview-btn"
                  className="min-h-[36px] px-3 rounded-lg border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showUpgradePreview ? 'Hide Upload Preview' : 'Preview Sync Migration'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-[#172B36] dark:text-[#E2ECEF] font-semibold">
                <span>Cloud Storage Allowance</span>
                <span className="font-mono-code tabular-nums">
                  {formatStorageQuotaLabel(currentPlan.cloudStorageQuotaBytes)}
                </span>
              </div>
              <div className="text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                Pending queue: {syncSummary?.pendingCount ?? pendingSyncCount} • Conflicts:{' '}
                {syncSummary?.conflictCopyCount ?? 0} • Backups retained {currentPlan.backupRetentionDays}d
              </div>
              {onOpenUpgrade && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenUpgrade(currentPlan.id, subscription.billingInterval, 'manage_subscription')
                  }
                  data-testid="sdc-manage-subscription-btn"
                  className="min-h-[34px] px-3 rounded-lg border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Manage / Cancel Subscription</span>
                </button>
              )}
            </div>
          )}

          {showUpgradePreview && upgradePreview && (
            <div
              data-testid="sdc-upgrade-preview-panel"
              className="rounded-lg bg-white dark:bg-[#112028] border border-[#0F6B66]/30 p-3 text-xs space-y-1"
            >
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Free → Cloud Sync Preview (Non-destructive)
              </div>
              <p className="text-[#526571] dark:text-[#A3B4BE]">
                Ready to sync cleanly if you upgrade later: <strong>{upgradePreview.eligibleLocalCases}</strong> local
                cases and <strong>{upgradePreview.totalSnapshots}</strong> snapshots (~
                {upgradePreview.estimatedUploadLabel}). Your phone keeps every draft safely even if a
                sync pauses mid-transfer.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sandbox Billing Receipts */}
      {subscription.invoices.length > 0 && (
        <div
          data-testid="sdc-invoices-section"
          className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Billing Receipts &amp; Sandbox Invoices ({subscription.invoices.length})
            </h3>
          </div>
          <div className="space-y-1.5">
            {subscription.invoices.slice(0, 5).map((inv) => (
              <div
                key={inv.invoiceId}
                className="rounded-lg bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
              >
                <div>
                  <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {inv.invoiceNumber}
                  </span>{' '}
                  · <span className="font-semibold">{inv.planName}</span> ({inv.billingInterval})
                </div>
                <div className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {formatInr(inv.totalInr)} (GST {formatInr(inv.taxInr)}) · {inv.issuedAt.slice(0, 10)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Restore Backup File + SHA-256 Preview */}
      <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileJson className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Restore from Portable Backup (v1, v2, or v3 JSON)
            </h3>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleBackupFileSelected(e)}
              data-testid="sdc-restore-file-input"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              data-testid="sdc-choose-backup-btn"
              className="min-h-[38px] px-3.5 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#112028] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview Backup File…</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
          Every v3 backup includes a SHA-256 integrity seal. Tampered or corrupted files are rejected
          before modifying a single draft.
        </p>

        {restorePreview && (
          <div
            data-testid="sdc-restore-preview-card"
            className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${
              restorePreview.valid
                ? 'bg-white dark:bg-[#112028] border-[#0F6B66]/45'
                : 'bg-[#FCEDEA] dark:bg-[#5C1C18]/50 border-[#B64A42]/45 text-[#8C261F] dark:text-[#FECACA]'
            }`}
          >
            {restorePreview.valid ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                    Valid Backup ({restorePreview.schemaVersion})
                  </span>
                  <span className="font-mono-code text-[11px] text-[#0F6B66] dark:text-[#72C8C0]">
                    {restorePreview.integrityVerified ? 'SHA-256 Verified' : 'Legacy Schema (No Hash)'}
                  </span>
                </div>
                <div className="text-[#526571] dark:text-[#A3B4BE]">
                  Found <strong>{restorePreview.cases.length}</strong> cases (
                  <strong>{restorePreview.newCaseCount}</strong> new,{' '}
                  <strong>{restorePreview.duplicateCaseCount}</strong> matching existing drafts) &amp;{' '}
                  <strong>{restorePreview.snapshots.length}</strong> version snapshots.
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyAction === 'apply_restore'}
                    onClick={() => void handleApplyRestore('import_missing_only')}
                    data-testid="sdc-import-missing-btn"
                    className="min-h-[38px] px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-semibold cursor-pointer"
                  >
                    Import Missing Only ({restorePreview.newCaseCount})
                  </button>
                  {restorePreview.duplicateCaseCount > 0 && (
                    <button
                      type="button"
                      disabled={busyAction === 'apply_restore'}
                      onClick={() => void handleApplyRestore('duplicate_conflicts_as_copies')}
                      data-testid="sdc-import-copies-btn"
                      className="min-h-[38px] px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-[#0F6B66] dark:text-[#72C8C0] font-semibold cursor-pointer"
                    >
                      Import All (Keep Matches as Copies)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRestorePreview(null);
                      setRestoreJsonRaw(null);
                    }}
                    className="min-h-[38px] px-3 rounded-lg text-[#526571] dark:text-[#A3B4BE] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">Backup Rejected Safely</div>
                  <div>{restorePreview.errorMessage}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {restoreStatusMsg && (
          <p role="status" className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
            {restoreStatusMsg}
          </p>
        )}

        {backupHistory.length > 0 && (
          <div className="pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              Recent Local Backup Exports ({backupHistory.length})
            </div>
            <div className="space-y-1">
              {backupHistory.slice(0, 3).map((b) => (
                <div
                  key={b.backupId}
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]"
                >
                  <span>
                    {b.createdAt.slice(0, 16).replace('T', ' ')} · {b.caseCount} cases
                  </span>
                  <span>SHA-256: {b.integritySha256.slice(0, 12)}…</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recently Deleted Trash Recovery */}
      <div
        data-testid="sdc-trash-section"
        className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-[#7A4B06] dark:text-[#FDE68A]" aria-hidden="true" />
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Recently Deleted Drafts ({deletedCases.length})
            </h3>
          </div>
          <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
            Retained {currentPlan.deletedRecoveryDays} days
          </span>
        </div>

        {deletedCases.length === 0 ? (
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Trash is empty. When you delete a draft, it stays recoverable here for{' '}
            {currentPlan.deletedRecoveryDays} days before automatic expiry.
          </p>
        ) : (
          <div className="space-y-2">
            {deletedCases.map((item) => (
              <div
                key={item.caseId}
                data-testid={`sdc-trash-item-${item.record.caseRef}`}
                className="rounded-lg bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                    {item.record.caseRef}
                  </div>
                  <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {item.record.title.trim() || 'Untitled draft'}
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    Deleted {item.deletedAt.slice(0, 10)} · Expires {item.expiresAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyAction === `restore_${item.caseId}`}
                    onClick={() => void handleRestoreFromTrash(item.caseId)}
                    data-testid={`sdc-restore-trash-${item.record.caseRef}`}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </button>
                  {confirmPermDeleteId === item.caseId ? (
                    <button
                      type="button"
                      onClick={() => void handlePermanentDelete(item.caseId)}
                      data-testid={`sdc-confirm-perm-delete-${item.record.caseRef}`}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#B64A42] text-white font-semibold cursor-pointer"
                    >
                      Confirm Wipe
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmPermDeleteId(item.caseId)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#B64A42]/35 text-[#8C261F] dark:text-[#FECACA] font-semibold cursor-pointer"
                    >
                      Erase Forever
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connected Devices */}
      <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Registered Device Sessions ({devices.filter((d) => !d.revokedAt).length} /{' '}
              {currentPlan.maxActiveDevices})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {devices.map((dev) => (
            <div
              key={dev.deviceId}
              className="rounded-lg bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Laptop className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {dev.deviceName}{' '}
                    {dev.isCurrent && (
                      <span className="text-[11px] font-mono-code text-[#0F6B66] dark:text-[#72C8C0]">
                        (This device)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                    {dev.platform} · {dev.browser} · Active {dev.lastActiveAt.slice(0, 10)}
                    {dev.revokedAt ? ' · Revoked' : ''}
                  </div>
                </div>
              </div>
              {!dev.isCurrent && !dev.revokedAt && (
                <button
                  type="button"
                  onClick={() => void revokeLocalDevice(dev.deviceId).then(() => refreshData())}
                  className="min-h-[32px] px-2.5 rounded-lg border border-[#B64A42]/35 text-[#8C261F] dark:text-[#FECACA] font-semibold cursor-pointer"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Live Dynamic Plan Matrix (Free / Starter / Plus / Pro + Future Institution Placeholder) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            CaseQuill Storage &amp; Sync Plans (Live Catalogue v{catalogue.version})
          </h3>
          {onOpenPricingPage && (
            <button
              type="button"
              onClick={onOpenPricingPage}
              data-testid="sdc-open-public-pricing-btn"
              className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>Full Comparison &amp; FAQs</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {[...catalogue.plans]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((dynPlan) => {
              const plan = convertDynamicPlanToLegacyDefinition(dynPlan);
              const isCurrent = plan.id === currentPlan.id;
              const isFuture = !plan.isEnabledInMvp;
              return (
                <div
                  key={plan.id}
                  data-testid={`sdc-plan-card-${plan.id}`}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 text-xs ${
                    isCurrent
                      ? 'bg-[#E6F3F1]/70 dark:bg-[#084E4A]/45 border-[#0F6B66] dark:border-[#72C8C0]'
                      : isFuture
                        ? 'bg-[#F7F9F8]/60 dark:bg-[#0B171D]/60 border-dashed border-[#DFE7E7] dark:border-[#263B46] opacity-85'
                        : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                        {plan.shortLabel}
                      </span>
                      {isCurrent && (
                        <CheckCircle2 className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                      )}
                      {isFuture && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[10px] font-bold text-[#526571] dark:text-[#A3B4BE]">
                          <Lock className="w-3 h-3" aria-hidden="true" /> FUTURE
                        </span>
                      )}
                    </div>
                    {!isFuture && (
                      <div className="font-mono-code font-bold text-sm text-[#0F6B66] dark:text-[#72C8C0] tabular-nums">
                        {dynPlan.pricing.monthlyPriceInr === 0
                          ? '₹0 forever'
                          : `${formatInr(dynPlan.pricing.monthlyPriceInr)}/mo`}
                      </div>
                    )}
                    <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                      {plan.tagline}
                    </p>
                    <ul className="space-y-1 pt-1 text-[11px] text-[#172B36] dark:text-[#E2ECEF]">
                      {plan.highlights.slice(0, 3).map((hl) => (
                        <li key={hl} className="leading-snug">
                          • {hl}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 space-y-2">
                    <div className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                      {isFuture
                        ? 'Roadmap (Disabled in MVP)'
                        : plan.cloudSyncEnabled
                          ? `${formatStorageQuotaLabel(plan.cloudStorageQuotaBytes)} · ${plan.maxActiveDevices} dev · ${plan.backupRetentionDays}d`
                          : `${plan.maxActiveCases} cases · Local-only`}
                    </div>
                    {!isFuture && plan.id !== 'free' && !isCurrent && onOpenUpgrade && (
                      <button
                        type="button"
                        onClick={() => onOpenUpgrade(plan.id, 'monthly', 'checkout')}
                        data-testid={`sdc-select-plan-btn-${plan.id}`}
                        className="w-full min-h-[32px] rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-[11px] font-bold cursor-pointer"
                      >
                        Choose {plan.shortLabel}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </section>
  );
};
