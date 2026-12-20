import React, { useCallback, useEffect, useState } from 'react';
import type { CaseVersionSnapshot, LocalCaseRecord } from '@casequill/schemas';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  History,
  Pin,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createCaseSnapshot,
  listCaseSnapshots,
  restoreCaseFromSnapshot,
  toggleSnapshotProtection,
} from '../lib/dexie-db.ts';
import { formatStorageBytes } from '../lib/pwa-capabilities.ts';

export interface CaseHistoryDrawerProps {
  open: boolean;
  record: LocalCaseRecord;
  onClose: () => void;
  onCaseRestored: (restoredCase: LocalCaseRecord) => void;
}

const ORIGIN_LABELS: Record<CaseVersionSnapshot['origin'], string> = {
  autosave: 'Autosave',
  milestone: 'Milestone',
  manual_checkpoint: 'Saved Checkpoint',
  pre_restore: 'Safety Pre-Restore',
  conflict_backup: 'Conflict Copy',
  import: 'Restored / Imported',
};

export const CaseHistoryDrawer: React.FC<CaseHistoryDrawerProps> = ({
  open,
  record,
  onClose,
  onCaseRestored,
}) => {
  const [snapshots, setSnapshots] = useState<CaseVersionSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  const loadSnapshots = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listCaseSnapshots(record.id);
      setSnapshots(list);
    } finally {
      setLoading(false);
    }
  }, [record.id]);

  useEffect(() => {
    if (open && !record.isSyntheticSample) {
      void loadSnapshots();
    }
  }, [open, record.id, record.localRevision, record.isSyntheticSample, loadSnapshots]);

  if (!open) return null;

  const handleSaveCheckpoint = async () => {
    const snap = await createCaseSnapshot(record.id, {
      origin: 'manual_checkpoint',
      summaryLabel: `Manual checkpoint (v${record.localRevision})`,
      isProtected: true,
      skipDedupe: true,
    });
    await loadSnapshots();
    setStatusMsg(`Saved pinned checkpoint at revision v${snap.localRevision}.`);
  };

  const handleRestore = async (snapshot: CaseVersionSnapshot) => {
    const { restoredCase, safetySnapshot } = await restoreCaseFromSnapshot(record.id, snapshot.id);
    setConfirmRestoreId(null);
    await loadSnapshots();
    onCaseRestored(restoredCase);
    setStatusMsg(
      `Restored revision v${snapshot.localRevision}. Safety backup saved at v${safetySnapshot.localRevision}.`,
    );
  };

  const handleTogglePin = async (snapshot: CaseVersionSnapshot) => {
    await toggleSnapshotProtection(snapshot.id, !snapshot.isProtected);
    await loadSnapshots();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B171D]/55 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Case Version History and Safe Restore"
      data-testid="case-history-drawer"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#112028] border-l border-[#DFE7E7] dark:border-[#263B46] h-full flex flex-col shadow-2xl">
        <header className="px-5 py-4 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <History className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                Version History · {record.caseRef}
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Current → Previous → Older · Every restore saves a safety snapshot first
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            data-testid="close-case-history-btn"
            className="min-h-[38px] min-w-[38px] rounded-lg inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto cq-scroller-y p-5 space-y-4">
          {record.isSyntheticSample ? (
            <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04] p-4 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
              Guided synthetic samples are read-only templates. Make a local copy to record and
              restore personal version milestones.
            </div>
          ) : (
            <>
              {/* Current Live State */}
              <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/55 border border-[#0F6B66]/40 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Current Live Version (v{record.localRevision})</span>
                  </div>
                  <div className="text-xs text-[#172B36] dark:text-[#E2ECEF] truncate mt-0.5">
                    {record.title.trim() || 'Untitled draft'} · {Object.keys(record.facts).length} recorded facts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSaveCheckpoint()}
                  data-testid="save-manual-checkpoint-btn"
                  className="min-h-[36px] px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Checkpoint</span>
                </button>
              </div>

              {statusMsg && (
                <p
                  role="status"
                  data-testid="case-history-status"
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] bg-[#E6F3F1]/60 dark:bg-[#084E4A]/35 rounded-lg px-3 py-2"
                >
                  {statusMsg}
                </p>
              )}

              {/* Timeline List */}
              {loading ? (
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">Loading milestones…</p>
              ) : snapshots.length === 0 ? (
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  No earlier milestones saved yet. Click &ldquo;Save Checkpoint&rdquo; above anytime
                  to pin a restore point.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {snapshots.map((snap, idx) => {
                    const isConfirming = confirmRestoreId === snap.id;
                    const factCount = Object.keys(snap.facts).length;
                    return (
                      <article
                        key={snap.id}
                        data-testid={`history-snapshot-${snap.localRevision}`}
                        className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                                v{snap.localRevision}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-[10px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                                {idx === 0 ? 'Previous · ' : ''}
                                {ORIGIN_LABELS[snap.origin]}
                              </span>
                              {snap.isProtected && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[10px] font-semibold text-[#084E4A] dark:text-[#D2F2EE]">
                                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                  Pinned
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                              {snap.summaryLabel}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              <span>{snap.createdAt.slice(0, 19).replace('T', ' ')}</span>
                              <span>· {factCount} items</span>
                              <span>· {formatStorageBytes(snap.sizeBytes)}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleTogglePin(snap)}
                            aria-label={snap.isProtected ? 'Unpin milestone' : 'Pin milestone'}
                            className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                              snap.isProtected
                                ? 'border-[#0F6B66] text-[#0F6B66] dark:text-[#72C8C0] bg-white dark:bg-[#112028]'
                                : 'border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                            }`}
                          >
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>{snap.isProtected ? 'Pinned' : 'Pin'}</span>
                          </button>
                        </div>

                        {isConfirming ? (
                          <div className="rounded-lg bg-white dark:bg-[#112028] border border-[#0F6B66]/45 p-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-[#172B36] dark:text-[#E2ECEF]">
                              Restore v{snap.localRevision}? Your current draft will be preserved
                              automatically as a safety snapshot first.
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(null)}
                                className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRestore(snap)}
                                data-testid={`confirm-restore-snapshot-${snap.localRevision}`}
                                className="min-h-[32px] px-2.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm Restore
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setConfirmRestoreId(snap.id)}
                              data-testid={`restore-snapshot-btn-${snap.localRevision}`}
                              className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>Restore to v{snap.localRevision}</span>
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
