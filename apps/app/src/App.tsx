import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CaseFact,
  CaseType,
  ConsentPurpose,
  LocalCaseRecord,
  LocalConsentRecord,
  SectionFeedback,
} from '@casequill/schemas';
import {
  getTemplateById,
  PRIMARY_SYNTHETIC_CASE,
  SYNTHETIC_CASES,
} from '@casequill/templates';
import { DeIdConfirmModal, SkeletonBlock } from '@casequill/ui';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FilePlus2,
  FileStack,
  Globe,
  Home,
  Keyboard,
  LifeBuoy,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { AdminApp } from '../../admin/src/AdminApp.tsx';
import { KnowledgeHubApp } from '../../site/src/KnowledgeHubApp.tsx';
import { PublicSiteApp } from '../../site/src/PublicSiteApp.tsx';
import { OnboardingGuideModal } from './components/OnboardingGuideModal.tsx';
import { PrintDocument, type PrintMode } from './components/PrintDocument.tsx';
import { PwaInstallGuideModal } from './components/PwaInstallGuideModal.tsx';
import {
  SYSTEM_HTTP_ERRORS,
  SystemStateCard,
  SystemStatesShowcaseApp,
} from './components/SystemStatesLibrary.tsx';
import { AccountPrivacyView } from './features/AccountPrivacyView.tsx';
import { CasesListView } from './features/CasesListView.tsx';
import { CaseWorkspace } from './features/CaseWorkspace.tsx';
import { LearnView } from './features/LearnView.tsx';
import { TodayView } from './features/TodayView.tsx';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import { useServiceWorkerUpdate } from './hooks/useServiceWorkerUpdate.ts';
import { useTheme } from './hooks/useTheme.ts';
import {
  archiveLocalCase,
  clearAllLocalCases,
  cloneSyntheticSampleAsLocalCopy,
  convertQuickNoteToLongCase,
  createNewLocalCase,
  deleteLocalCase,
  duplicateLocalCase,
  ensureTemplateSnapshots,
  exportAllLocalCasesJson,
  listConsentRecords,
  listLocalCases,
  listPendingSyncOperations,
  restoreLocalCase,
  saveConsentDecision,
  submitSectionFeedback,
  updateCaseFact,
  updateCaseMeta,
} from './lib/dexie-db.ts';
import {
  capturePublicAcquisitionIfConsented,
  initGoogleConsentModeDefault,
  initWebVitalsObserver,
  readAnalyticsConsentPreferences,
  recordDeviceDiagnosticSnapshot,
  saveAnalyticsConsentPreferences,
  syncDocumentSeoAndVerification,
  syncGoogleConsentModeAndTags,
  trackAnalyticsEvent,
  type AnalyticsSurface,
} from './lib/analytics-engine.ts';
import { detectLiveDeviceIntelligence } from './lib/device-intelligence.ts';
import { syncRouteSeoHead } from './lib/seo-head-sync.ts';
import {
  CommandPaletteModal,
  type CommandPaletteItem,
} from './components/interactions/CommandPaletteModal.tsx';
import { InteractionHintBanner } from './components/interactions/InteractionHintBanner.tsx';
import { ShortcutsGesturesModal } from './components/interactions/ShortcutsGesturesModal.tsx';
import { useInteractionPreferences } from './hooks/useInteractionPreferences.ts';
import {
  formatShortcutForPlatform,
  getActiveComboForAction,
  matchShortcutAction,
  triggerHapticFeedback,
} from './lib/interaction-manager.ts';

type PrimaryNavTab = 'today' | 'cases' | 'learn' | 'account';
type AppSurface = 'clinical' | 'site' | 'docs' | 'states' | 'admin' | 'not_found';

interface PendingCopyRequest {
  actionTitle: string;
  text: string;
}

function detectInitialSurface(): { surface: AppSurface; unknownValue?: string } {
  if (typeof window === 'undefined') return { surface: 'clinical' };
  const params = new URLSearchParams(window.location.search);
  const surfaceParam = params.get('surface');
  if (surfaceParam) {
    if (
      surfaceParam === 'clinical' ||
      surfaceParam === 'site' ||
      surfaceParam === 'docs' ||
      surfaceParam === 'states' ||
      surfaceParam === 'admin'
    ) {
      return { surface: surfaceParam };
    }
    return { surface: 'not_found', unknownValue: surfaceParam };
  }
  if (window.location.hash.startsWith('#/admin')) {
    return { surface: 'admin' };
  }
  return { surface: 'clinical' };
}

export default function App() {
  const { theme, setTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();
  const swUpdate = useServiceWorkerUpdate();

  const initialDetected = useMemo(() => detectInitialSurface(), []);
  const [surface, setSurface] = useState<AppSurface>(initialDetected.surface);
  const [unknownSurfaceParam, setUnknownSurfaceParam] = useState<string | undefined>(
    initialDetected.unknownValue,
  );
  const [siteTargetPath, setSiteTargetPath] = useState<string>('/');
  const [docsTargetPath, setDocsTargetPath] = useState<string>('/docs');
  const [navTab, setNavTab] = useState<PrimaryNavTab>('today');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [undoEntry, setUndoEntry] = useState<{
    label: string;
    undo: () => Promise<void> | void;
  } | null>(null);
  const {
    caps: interactionCaps,
    prefs: interactionPrefs,
    updatePrefs: updateInteractionPrefs,
    dismissHint: dismissInteractionHint,
    resetHints: resetInteractionHints,
  } = useInteractionPreferences();

  const [localCases, setLocalCases] = useState<LocalCaseRecord[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [consentRecords, setConsentRecords] = useState<LocalConsentRecord[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingCopy, setPendingCopy] = useState<PendingCopyRequest | null>(null);
  const [printMode, setPrintMode] = useState<PrintMode>('case_sheet');

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 4200);
  }, []);

  // Open a case while pushing clean browser history state so Android/iOS/browser Back returns to list
  const openCaseWithHistory = useCallback((caseId: string) => {
    setActiveCaseId(caseId);
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState({ casequillCaseId: caseId }, '');
      } catch {
        // Safe no-op if history pushState is restricted
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (commandPaletteOpen) {
        setCommandPaletteOpen(false);
        return;
      }
      if (shortcutsModalOpen) {
        setShortcutsModalOpen(false);
        return;
      }
      if (activeCaseId) {
        setActiveCaseId(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeCaseId, commandPaletteOpen, shortcutsModalOpen]);

  const switchSurface = useCallback((next: AppSurface, targetPath?: string) => {
    setSurface((prev) => {
      if (prev !== next && prev !== 'not_found' && next !== 'not_found') {
        trackAnalyticsEvent('surface_switch', prev === 'admin' ? 'clinical' : prev, {
          fromSurface: prev,
          toSurface: next,
        });
      }
      return next;
    });
    setUnknownSurfaceParam(undefined);
    if (next === 'site' && targetPath) setSiteTargetPath(targetPath);
    if (next === 'docs' && targetPath) setDocsTargetPath(targetPath);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'clinical') {
        url.searchParams.delete('surface');
        if (url.hash.startsWith('#/admin')) {
          url.hash = '';
        }
      } else if (next !== 'not_found') {
        url.searchParams.set('surface', next);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const refreshLocalState = useCallback(async () => {
    try {
      const [records, ops, consents] = await Promise.all([
        listLocalCases(),
        listPendingSyncOperations(),
        listConsentRecords(),
      ]);
      setLocalCases(records);
      setPendingSyncCount(ops.length);
      setConsentRecords(consents);
      setStorageError(null);
    } catch {
      setStorageError(
        'Local browser storage (IndexedDB) could not be read. Check browser storage permissions or private-browsing quota.',
      );
    }
  }, []);

  // Initial load + manifest shortcut handling (?action=new-long, ?action=new-quick, ?tab=cases)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await ensureTemplateSnapshots();
        const [records, ops, consents] = await Promise.all([
          listLocalCases(),
          listPendingSyncOperations(),
          listConsentRecords(),
        ]);
        if (!active) return;
        setLocalCases(records);
        setPendingSyncCount(ops.length);
        setConsentRecords(consents);
        setStorageError(null);

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const tabParam = params.get('tab');
          const actionParam = params.get('action');
          if (tabParam === 'cases' || tabParam === 'learn' || tabParam === 'account') {
            setNavTab(tabParam);
          } else if (actionParam === 'new-long' || actionParam === 'new-quick') {
            const type: CaseType = actionParam === 'new-quick' ? 'quick' : 'long';
            const created = await createNewLocalCase(type);
            if (active && created) {
              setLocalCases((prev) => [created, ...prev]);
              setActiveCaseId(created.id);
              const url = new URL(window.location.href);
              url.searchParams.delete('action');
              window.history.replaceState({}, '', url.toString());
            }
          }
        }
      } catch {
        if (active) {
          setStorageError(
            'Local browser storage (IndexedDB) is unavailable or quota-limited. Bundled synthetic samples remain readable.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // iOS-safe foreground refresh triggers (never relies on unsupported Web Background Sync on iOS)
  useEffect(() => {
    const handleForeground = () => {
      if (document.visibilityState === 'visible') {
        void refreshLocalState();
      }
    };
    const handleOnline = () => {
      void refreshLocalState();
    };
    document.addEventListener('visibilitychange', handleForeground);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleForeground);
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshLocalState]);

  // Stage 12 & 13: Initialize Consent Mode v2 (default denied), SEO/JSON-LD head boundaries, live Device Intelligence & Web Vitals
  useEffect(() => {
    initGoogleConsentModeDefault();
    const activeSurface: AnalyticsSurface = surface === 'not_found' ? 'states' : surface;
    syncDocumentSeoAndVerification(activeSurface);
    if (activeSurface !== 'site' && activeSurface !== 'docs') {
      syncRouteSeoHead(activeSurface);
    }
    syncGoogleConsentModeAndTags(readAnalyticsConsentPreferences(), activeSurface);
    if (activeSurface === 'site' || activeSurface === 'docs') {
      capturePublicAcquisitionIfConsented(activeSurface);
    }
  }, [surface]);

  useEffect(() => {
    let active = true;
    void detectLiveDeviceIntelligence().then((snap) => {
      if (!active) return;
      recordDeviceDiagnosticSnapshot(snap);
      if (snap.pwa.isStandalone) {
        trackAnalyticsEvent('pwa_standalone_launched', 'clinical', {
          displayMode: snap.pwa.displayMode,
          osName: snap.identity.osName,
          browserName: snap.identity.browserName,
        });
      }
      for (const fb of snap.unsupportedFeatures) {
        trackAnalyticsEvent('compatibility_fallback_active', 'clinical', {
          featureId: fb.featureId,
          browserName: snap.identity.browserName,
          osName: snap.identity.osName,
        });
      }
    });

    const stopVitals = initWebVitalsObserver(() =>
      surface === 'not_found' ? 'states' : surface,
    );

    const onWindowError = (ev: ErrorEvent) => {
      const activeSurface: AnalyticsSurface = surface === 'not_found' ? 'states' : surface;
      trackAnalyticsEvent('client_error_scrubbed', activeSurface, {
        errorKind: ev.error?.name || 'RuntimeError',
        surface: activeSurface,
      });
    };
    const onOffline = () => {
      trackAnalyticsEvent('offline_mode_entered', 'clinical', { surface: 'clinical' });
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('offline', onOffline);
    return () => {
      active = false;
      stopVitals();
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('offline', onOffline);
    };
  }, [surface]);

  const activeRecord = useMemo<LocalCaseRecord | null>(() => {
    if (!activeCaseId) return null;
    const synthetic = SYNTHETIC_CASES.find((s) => s.id === activeCaseId);
    if (synthetic) return synthetic;
    return localCases.find((c) => c.id === activeCaseId) ?? null;
  }, [activeCaseId, localCases]);

  const activeTemplate = useMemo(
    () => (activeRecord ? getTemplateById(activeRecord.templateId) : null),
    [activeRecord],
  );

  // Desktop top-bar live global search across local drafts + bundled synthetic samples
  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const pool = [...localCases, ...SYNTHETIC_CASES];
    return pool
      .filter(
        (c) =>
          c.caseRef.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.caseType.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [globalSearch, localCases]);

  const runSafeStorageWrite = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    try {
      const res = await fn();
      setStorageError(null);
      return res;
    } catch {
      setStorageError(
        'Could not save change to IndexedDB. Your browser storage may be full or restricted.',
      );
      return null;
    }
  };

  const handleCreateCase = async (type: CaseType) => {
    const created = await runSafeStorageWrite(() => createNewLocalCase(type));
    if (!created) return;
    await refreshLocalState();
    setActiveCaseId(created.id);
    const label =
      type === 'quick'
        ? '90-second Quick Note'
        : type === 'short'
          ? 'Medicine Short Case'
          : 'Medicine Long Case';
    showToast(`Created ${label} (${created.caseRef}) — Saved on this device`);
    trackAnalyticsEvent('case_created_type', 'clinical', {
      caseType: type,
      origin: 'manual_new',
    });
  };

  const handleCloneSyntheticSample = async (sampleId?: string) => {
    const sample =
      SYNTHETIC_CASES.find((s) => s.id === sampleId) ?? PRIMARY_SYNTHETIC_CASE;
    const copy = await runSafeStorageWrite(() => cloneSyntheticSampleAsLocalCopy(sample));
    if (!copy) return;
    await refreshLocalState();
    setActiveCaseId(copy.id);
    showToast(`Created editable local copy (${copy.caseRef}) — Saved on this device`);
  };

  const handleDuplicateCase = async (caseId: string) => {
    const dup = await runSafeStorageWrite(() => duplicateLocalCase(caseId));
    if (!dup) return;
    await refreshLocalState();
    showToast(`Duplicated as ${dup.caseRef} — Saved on this device`);
  };

  const handleArchiveCase = async (caseId: string) => {
    const archived = await runSafeStorageWrite(() => archiveLocalCase(caseId));
    if (!archived) return;
    await refreshLocalState();
    setUndoEntry({
      label: `Undo archive (${archived.caseRef})`,
      undo: async () => {
        const restored = await runSafeStorageWrite(() => restoreLocalCase(archived.id));
        if (!restored) return;
        await refreshLocalState();
        setUndoEntry(null);
        showToast(`Restored ${restored.caseRef} to active drafts`);
      },
    });
    showToast(`Archived ${archived.caseRef}`);
  };

  const handleRestoreCase = async (caseId: string) => {
    const restored = await runSafeStorageWrite(() => restoreLocalCase(caseId));
    if (!restored) return;
    await refreshLocalState();
    showToast(`Restored ${restored.caseRef} to active drafts`);
  };

  const handleUpdateFact = async (
    fieldId: string,
    nextFact: Omit<CaseFact, 'fieldId' | 'source' | 'updatedAt'>,
  ) => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const prevFact = activeRecord.facts[fieldId];
    const targetCaseId = activeRecord.id;
    const updated = await runSafeStorageWrite(() =>
      updateCaseFact(activeRecord.id, fieldId, nextFact),
    );
    if (!updated) return;
    setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
    setPendingSyncCount((c) => c + 1);
    setUndoEntry({
      label: `Undo last entry change`,
      undo: async () => {
        const reverted = await runSafeStorageWrite(() =>
          updateCaseFact(targetCaseId, fieldId, {
            factState: prevFact?.factState ?? 'not_entered',
            value: prevFact?.value ?? null,
            detailNote: prevFact?.detailNote,
            unit: prevFact?.unit,
          }),
        );
        if (!reverted) return;
        setLocalCases((prev) => [reverted, ...prev.filter((c) => c.id !== reverted.id)]);
        setUndoEntry(null);
        showToast('Reverted last clinical field entry safely');
      },
    });
  };

  const handleUpdateTitle = async (title: string) => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() => updateCaseMeta(activeRecord.id, { title }));
    if (!updated) return;
    setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
  };

  const handleMarkOpenedCaseSheet = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, { openedCaseSheet: true }),
    );
    if (!updated) return;
    setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
  };

  const handleToggleAcknowledgedMissingInfo = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, {
        acknowledgedMissingInfo: !activeRecord.acknowledgedMissingInfo,
      }),
    );
    if (!updated) return;
    setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
  };

  const handleToggleReadyStatus = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const nextStatus = activeRecord.status === 'ready' ? 'in_progress' : 'ready';
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, { status: nextStatus }),
    );
    if (!updated) return;
    setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
    showToast(
      nextStatus === 'ready'
        ? `${updated.caseRef} marked Ready — Saved on this device`
        : `${updated.caseRef} returned to In progress`,
    );
  };

  const handleConvertQuickToLong = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const converted = await runSafeStorageWrite(() => convertQuickNoteToLongCase(activeRecord.id));
    if (!converted) return;
    setLocalCases((prev) => [converted, ...prev.filter((c) => c.id !== converted.id)]);
    showToast(`Converted ${converted.caseRef} to Medicine Long Case — all entered facts preserved`);
  };

  const handleSubmitSectionFeedback = async (
    input: Omit<SectionFeedback, 'id' | 'createdAt'>,
  ) => {
    const saved = await runSafeStorageWrite(() => submitSectionFeedback(input));
    if (!saved) return;
    showToast('Section template feedback saved locally (for clinician review)');
  };

  const handleSaveConsent = async (
    purpose: ConsentPurpose,
    decision: 'granted' | 'denied' | 'withdrawn',
  ) => {
    const saved = await runSafeStorageWrite(() => saveConsentDecision(purpose, decision));
    if (!saved) return;
    const activeSurface: AnalyticsSurface = surface === 'not_found' ? 'states' : surface;
    if (purpose === 'public_analytics') {
      saveAnalyticsConsentPreferences({ public_analytics: decision }, activeSurface);
    } else if (purpose === 'analytics') {
      saveAnalyticsConsentPreferences({ product_telemetry: decision }, activeSurface);
    }
    await refreshLocalState();
    showToast(`Updated ${purpose} preference (${decision})`);
  };

  const handleDeleteCase = async (caseId: string) => {
    await runSafeStorageWrite(() => deleteLocalCase(caseId));
    if (activeCaseId === caseId) {
      setActiveCaseId(null);
    }
    await refreshLocalState();
    showToast('Draft removed from this browser');
  };

  const handleConfirmDeIdCopy = async () => {
    if (!pendingCopy) return;
    const { actionTitle, text } = pendingCopy;
    setPendingCopy(null);

    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (activeRecord && !activeRecord.isSyntheticSample && !activeRecord.exportedOrCopied) {
      const updated = await runSafeStorageWrite(() =>
        updateCaseMeta(activeRecord.id, { exportedOrCopied: true }),
      );
      if (updated) {
        setLocalCases((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
      }
    }

    showToast(
      copied
        ? `Copied ${actionTitle} to clipboard`
        : `De-ID confirmed for ${actionTitle} — use Ctrl/Cmd+C if browser blocks clipboard`,
    );
    trackAnalyticsEvent('export_action_completed', 'clinical', {
      exportFormat: 'clipboard_deid_text',
    });
  };

  const triggerPrint = (mode: PrintMode) => {
    setPrintMode(mode);
    trackAnalyticsEvent('export_action_completed', 'clinical', {
      exportFormat: `print_${mode}`,
    });
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleDownloadLocalBackup = async () => {
    const json = await exportAllLocalCasesJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `casequill-local-drafts-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Downloaded local drafts JSON backup');
  };

  const handleClearAllLocalData = async () => {
    await runSafeStorageWrite(() => clearAllLocalCases());
    setActiveCaseId(null);
    await refreshLocalState();
    showToast('Cleared all locally saved drafts and preferences from this browser');
  };

  const navItems: Array<{
    id: PrimaryNavTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'today', label: 'Today', Icon: Home },
    { id: 'cases', label: 'Cases', Icon: FileStack },
    { id: 'learn', label: 'Learn', Icon: BookOpen },
    { id: 'account', label: 'Account', Icon: UserCheck },
  ];

  const runSafeUndo = useCallback(() => {
    if (!undoEntry) {
      showToast('Nothing recent to undo');
      return;
    }
    triggerHapticFeedback('light', interactionPrefs);
    void undoEntry.undo();
  }, [undoEntry, interactionPrefs, showToast]);

  // Global Keyboard Shortcut Manager across Clinical Workspace, Public Site, Knowledge Hub & Admin
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const action = matchShortcutAction(e, e.target, interactionCaps, interactionPrefs);
      if (!action) return;

      if (action === 'command_palette') {
        e.preventDefault();
        setShortcutsModalOpen(false);
        setCommandPaletteOpen((open) => !open);
        return;
      }

      if (action === 'shortcut_help') {
        e.preventDefault();
        setCommandPaletteOpen(false);
        setShortcutsModalOpen((open) => !open);
        return;
      }

      if (action === 'close_overlay') {
        if (commandPaletteOpen) {
          e.preventDefault();
          setCommandPaletteOpen(false);
        } else if (shortcutsModalOpen) {
          e.preventDefault();
          setShortcutsModalOpen(false);
        } else if (tourOpen) {
          e.preventDefault();
          setTourOpen(false);
        } else if (installGuideOpen) {
          e.preventDefault();
          setInstallGuideOpen(false);
        } else if (pendingCopy) {
          e.preventDefault();
          setPendingCopy(null);
        }
        return;
      }

      if (action === 'save_checkpoint') {
        e.preventDefault();
        triggerHapticFeedback('success', interactionPrefs);
        void refreshLocalState().then(() => {
          showToast(
            activeRecord
              ? `Verified local save for ${activeRecord.caseRef} on this device`
              : 'All local drafts verified safe in browser IndexedDB storage',
          );
        });
        return;
      }

      if (action === 'new_case' && surface === 'clinical') {
        e.preventDefault();
        void handleCreateCase('long');
        return;
      }

      if (action === 'primary_context_action' && surface === 'clinical') {
        e.preventDefault();
        if (activeRecord) {
          window.dispatchEvent(new CustomEvent('casequill:workspace-primary-action'));
        } else if (localCases[0]) {
          openCaseWithHistory(localCases[0].id);
        } else {
          openCaseWithHistory(PRIMARY_SYNTHETIC_CASE.id);
        }
        return;
      }

      if (action === 'undo_action' && surface === 'clinical' && undoEntry) {
        e.preventDefault();
        runSafeUndo();
        return;
      }

      if (surface === 'clinical' && !activeRecord) {
        if (action === 'nav_today') {
          e.preventDefault();
          setNavTab('today');
        } else if (action === 'nav_cases') {
          e.preventDefault();
          setNavTab('cases');
        } else if (action === 'nav_learn') {
          e.preventDefault();
          setNavTab('learn');
        } else if (action === 'nav_account') {
          e.preventDefault();
          setNavTab('account');
        }
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [
    interactionCaps,
    interactionPrefs,
    commandPaletteOpen,
    shortcutsModalOpen,
    tourOpen,
    installGuideOpen,
    pendingCopy,
    surface,
    activeRecord,
    localCases,
    undoEntry,
    refreshLocalState,
    showToast,
    openCaseWithHistory,
    runSafeUndo,
  ]);

  const commandPaletteItems = useMemo<CommandPaletteItem[]>(() => {
    const items: CommandPaletteItem[] = [
      {
        id: 'new-long-case',
        label: 'New Medicine Long Case',
        subtitle: 'Create a fresh local Draft v1 Long Case on this device',
        group: 'Quick Actions',
        keywords: ['create', 'medicine', 'long', 'draft'],
        shortcutActionId: 'new_case',
        onSelect: () => {
          switchSurface('clinical');
          void handleCreateCase('long');
        },
      },
      {
        id: 'new-short-case',
        label: 'New Medicine Short Case',
        subtitle: 'Fast bedside examination format',
        group: 'Quick Actions',
        keywords: ['create', 'short', 'exam'],
        onSelect: () => {
          switchSurface('clinical');
          void handleCreateCase('short');
        },
      },
      {
        id: 'new-quick-note',
        label: 'New 90-Second Quick Note',
        subtitle: 'Rapid bedside ward capture for CRRI & rounds',
        group: 'Quick Actions',
        keywords: ['quick', 'crri', 'ward', '90'],
        onSelect: () => {
          switchSurface('clinical');
          void handleCreateCase('quick');
        },
      },
      {
        id: 'verify-local-save',
        label: 'Verify Safe Local Save Checkpoint',
        subtitle: 'Confirm IndexedDB drafts and sync queue status',
        group: 'Quick Actions',
        keywords: ['save', 'checkpoint', 'offline', 'indexeddb'],
        shortcutActionId: 'save_checkpoint',
        onSelect: () => {
          void refreshLocalState().then(() =>
            showToast('All local drafts verified safe on this device'),
          );
        },
      },
      ...(undoEntry
        ? [
            {
              id: 'undo-last-action',
              label: undoEntry.label,
              subtitle: 'Safely reverse your last archive or entry change',
              group: 'Quick Actions' as const,
              keywords: ['undo', 'restore', 'revert'],
              shortcutActionId: 'undo_action' as const,
              onSelect: () => runSafeUndo(),
            },
          ]
        : []),
      ...localCases.slice(0, 6).map((c) => ({
        id: `case-${c.id}`,
        label: `${c.caseRef} — ${c.title.trim() || 'Untitled draft'}`,
        subtitle: `${c.caseType.toUpperCase()} · ${c.status === 'archived' ? 'Archived' : 'Saved on device'}`,
        group: 'Your Cases & Samples' as const,
        keywords: [c.caseRef, c.title, c.caseType],
        onSelect: () => {
          switchSurface('clinical');
          openCaseWithHistory(c.id);
        },
      })),
      ...SYNTHETIC_CASES.map((s) => ({
        id: `sample-${s.id}`,
        label: `${s.caseRef} — ${s.title}`,
        subtitle: 'SYNTHETIC — Read-only practice sample',
        group: 'Your Cases & Samples' as const,
        keywords: ['synthetic', 'sample', 'demo', s.caseRef, s.title],
        onSelect: () => {
          switchSurface('clinical');
          openCaseWithHistory(s.id);
        },
      })),
      {
        id: 'nav-today',
        label: 'Go to Today Desk',
        group: 'Navigate',
        shortcutActionId: 'nav_today',
        onSelect: () => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('today');
        },
      },
      {
        id: 'nav-cases',
        label: 'Go to Your Cases',
        group: 'Navigate',
        shortcutActionId: 'nav_cases',
        onSelect: () => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('cases');
        },
      },
      {
        id: 'nav-learn',
        label: 'Go to Learn & Practice Guides',
        group: 'Navigate',
        shortcutActionId: 'nav_learn',
        onSelect: () => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('learn');
        },
      },
      {
        id: 'nav-account',
        label: 'Go to Account, Privacy & Shortcut Settings',
        group: 'Navigate',
        shortcutActionId: 'nav_account',
        onSelect: () => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('account');
        },
      },
      {
        id: 'surface-docs',
        label: 'Open Visual Knowledge Hub (/docs)',
        group: 'Navigate',
        keywords: ['help', 'docs', 'guides'],
        onSelect: () => switchSurface('docs', '/docs'),
      },
      {
        id: 'surface-site',
        label: 'Open Public Website (casequill.in)',
        group: 'Navigate',
        keywords: ['website', 'public', 'landing'],
        onSelect: () => switchSurface('site', '/'),
      },
      {
        id: 'surface-admin',
        label: 'Open Admin Control Centre',
        group: 'Navigate',
        keywords: ['admin', 'rbac', 'seo', 'analytics'],
        onSelect: () => switchSurface('admin'),
      },
      {
        id: 'open-shortcuts-guide',
        label: 'Shortcuts & Gestures Help Screen',
        subtitle: 'Search shortcuts, customize bindings, or practice touch gestures',
        group: 'Help & Preferences',
        keywords: ['shortcuts', 'gestures', 'keyboard', 'touch', 'help'],
        shortcutActionId: 'shortcut_help',
        onSelect: () => setShortcutsModalOpen(true),
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to Ward Light Mode' : 'Switch to Night Dark Mode',
        group: 'Help & Preferences',
        keywords: ['dark', 'light', 'ward', 'theme', 'appearance'],
        onSelect: () => setTheme(theme === 'dark' ? 'ward' : 'dark'),
      },
      {
        id: 'download-backup',
        label: 'Download Local JSON Backup',
        group: 'Help & Preferences',
        keywords: ['export', 'backup', 'json'],
        onSelect: () => void handleDownloadLocalBackup(),
      },
    ];
    return items;
  }, [
    localCases,
    undoEntry,
    theme,
    switchSurface,
    openCaseWithHistory,
    refreshLocalState,
    showToast,
    runSafeUndo,
    setTheme,
  ]);

  const globalInteractionOverlays = (
    <>
      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        items={commandPaletteItems}
        caps={interactionCaps}
        prefs={interactionPrefs}
      />
      <ShortcutsGesturesModal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
        caps={interactionCaps}
        prefs={interactionPrefs}
        onUpdatePrefs={updateInteractionPrefs}
        onResetHints={resetInteractionHints}
      />
    </>
  );

  // Multi-Surface Routing (Public Site, Visual Knowledge Hub, System States, Admin, 404)
  if (surface === 'admin') {
    return (
      <>
        <AdminApp onReturnToClinicalApp={() => switchSurface('clinical')} />
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'site') {
    return (
      <>
        <PublicSiteApp
          initialPath={siteTargetPath}
          onLaunchClinicalApp={() => switchSurface('clinical')}
          onOpenKnowledgeHub={(docPath) => switchSurface('docs', docPath ?? '/docs')}
          onOpenSystemStates={() => switchSurface('states')}
          onOpenAdmin={() => switchSurface('admin')}
        />
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'docs') {
    return (
      <>
        <KnowledgeHubApp
          initialDocPath={docsTargetPath}
          onLaunchClinicalApp={() => switchSurface('clinical')}
          onOpenPublicSite={(p) => switchSurface('site', p ?? '/')}
          onOpenSystemStates={() => switchSurface('states')}
        />
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'states') {
    return (
      <>
        <SystemStatesShowcaseApp
          onReturnToApp={() => switchSurface('clinical')}
          onOpenPublicSite={(p) => switchSurface('site', p ?? '/')}
          onOpenKnowledgeHub={() => switchSurface('docs', '/docs')}
        />
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'not_found') {
    const err404 = SYSTEM_HTTP_ERRORS.find((e) => e.code === '404') ?? SYSTEM_HTTP_ERRORS[3];
    return (
      <div
        data-testid="client-404-surface"
        className="min-h-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] flex items-center justify-center p-4 sm:p-8"
      >
        <div className="max-w-2xl w-full">
          <SystemStateCard
            error={err404}
            requestedPath={`?surface=${unknownSurfaceParam ?? 'unknown'}`}
            onPrimaryAction={() => switchSurface('clinical')}
            onSecondaryAction={() => switchSurface('site', '/sitemap')}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        id="casequill-app-shell"
        className="min-h-app-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] transition-colors"
      >
        {storageError && (
          <div
            role="alert"
            data-testid="storage-error-banner"
            className="bg-[#FCEDEA] dark:bg-[#7A2822] text-[#7A2822] dark:text-[#FCEDEA] px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border-b border-[#B64A42]/30"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{storageError}</span>
          </div>
        )}

        {/* Safe Non-Destructive Service Worker Update Banner */}
        {swUpdate.updateAvailable && (
          <div
            role="status"
            data-testid="sw-update-banner"
            className="bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 border-b border-[#0F6B66]/25"
          >
            <span>
              A newer offline shell update is ready. Your local drafts stay safe in IndexedDB.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => swUpdate.applyUpdateSafely(Boolean(activeRecord))}
                className="min-h-[32px] px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Update now</span>
              </button>
              <button
                type="button"
                onClick={swUpdate.dismissUpdateNotice}
                className="min-h-[32px] px-2.5 rounded-lg border border-current/25 text-xs font-semibold"
              >
                Later
              </button>
            </div>
          </div>
        )}

        {/* Subtle Non-Blocking iOS Home Screen Hint (ONLY shown on 2nd+ visit in iOS Safari tab) */}
        {!activeRecord && pwa.showSubtleIosHint && (
          <div
            role="region"
            aria-label="iPhone Home Screen installation tip"
            data-testid="ios-subtle-install-hint"
            className="bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-[#C98A2B]/30"
          >
            <span>
              Add CaseQuill to your iPhone Home Screen for full-screen bedside capture and dedicated offline storage.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInstallGuideOpen(true)}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#6B4208] text-white text-xs font-semibold"
              >
                See 5 steps
              </button>
              <button
                type="button"
                onClick={pwa.dismissIosHint}
                aria-label="Dismiss iPhone install hint"
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg hover:bg-black/10"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Focused Task Mode: Case Workspace (Hides Mobile Bottom Navigation per PRD & Stitch) */}
        {activeRecord && activeTemplate ? (
          <CaseWorkspace
            record={activeRecord}
            template={activeTemplate}
            onBack={() => setActiveCaseId(null)}
            onUpdateFact={handleUpdateFact}
            onUpdateTitle={handleUpdateTitle}
            onMarkOpenedCaseSheet={handleMarkOpenedCaseSheet}
            onToggleAcknowledgedMissingInfo={handleToggleAcknowledgedMissingInfo}
            onToggleReadyStatus={handleToggleReadyStatus}
            onCloneSyntheticSample={() => void handleCloneSyntheticSample(activeRecord.id)}
            onConvertQuickToLong={handleConvertQuickToLong}
            onSubmitSectionFeedback={handleSubmitSectionFeedback}
            onRequestDeIdCopy={(actionTitle, text) => setPendingCopy({ actionTitle, text })}
            onPrintCaseSheet={() => triggerPrint('case_sheet')}
            onPrintCueCard={() => triggerPrint('cue_card')}
          />
        ) : (
          <div className="min-h-app-screen md:flex">
            {/* Tablet (md+) Collapsible Rail & Desktop (lg+) Collapsible Sidebar */}
            <aside
              aria-label="Workspace sidebar"
              className={`hidden md:flex flex-col justify-between bg-white dark:bg-[#112028] border-r border-[#DFE7E7] dark:border-[#263B46] sticky top-0 h-[100dvh] shrink-0 transition-all ${
                sidebarCollapsed ? 'w-[76px] p-3' : 'w-[228px] lg:w-[248px] p-4'
              }`}
            >
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-headline font-bold text-sm flex items-center justify-center shrink-0">
                      CQ
                    </div>
                    {!sidebarCollapsed && (
                      <div className="min-w-0">
                        <div className="font-headline text-base font-bold leading-none text-[#172B36] dark:text-[#E2ECEF] truncate">
                          CaseQuill
                        </div>
                        <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 truncate">
                          Saved on this phone
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((c) => !c)}
                    aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    data-testid="toggle-sidebar-collapse"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] shrink-0"
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <nav aria-label="Primary navigation" className="flex flex-col gap-1">
                  {navItems.map(({ id, label, Icon }) => {
                    const active = navTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNavTab(id)}
                        data-testid={`desktop-nav-${id}`}
                        aria-current={active ? 'page' : undefined}
                        title={sidebarCollapsed ? label : undefined}
                        className={`cq-press min-h-[44px] px-3 rounded-[10px] text-sm font-semibold flex items-center gap-3 transition-colors ${
                          active
                            ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE]'
                            : 'text-[#526571] dark:text-[#A3B4BE] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {!sidebarCollapsed && <span className="truncate">{label}</span>}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="flex flex-col gap-2">
                {!sidebarCollapsed && (
                  <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs text-[#526571] dark:text-[#A3B4BE] space-y-1">
                    <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                      Manual-First · Zero AI
                    </div>
                    <p className="leading-snug">
                      Practice safely. Your drafts save right on this device.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => switchSurface('site', '/')}
                  data-testid="sidebar-site-link"
                  title="Open Public Website & Legal Policies"
                  className="min-h-[38px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0F6B66] flex items-center gap-2.5"
                >
                  <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Public Website</span>}
                </button>

                <button
                  type="button"
                  onClick={() => switchSurface('docs', '/docs')}
                  data-testid="sidebar-docs-link"
                  title="Open Visual Knowledge Hub (/docs)"
                  className="min-h-[38px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0F6B66] flex items-center gap-2.5"
                >
                  <LifeBuoy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Knowledge Hub (/docs)</span>}
                </button>

                <button
                  type="button"
                  onClick={() => switchSurface('admin')}
                  data-testid="sidebar-admin-link"
                  title="Open separate Admin Control Centre"
                  className="min-h-[38px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0F6B66] flex items-center gap-2.5"
                >
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Admin Control Centre</span>}
                </button>
              </div>
            </aside>

            {/* Top Application Bar + Scrollable Main Area */}
            <div className="flex-1 min-w-0 flex flex-col min-h-app-screen pb-20 md:pb-0">
              {/* Mobile Compact Header (< md) */}
              <header className="md:hidden sticky top-0 z-20 safe-pt bg-[#F7F9F8]/95 dark:bg-[#0B171D]/95 backdrop-blur-xs border-b border-[#DFE7E7] dark:border-[#263B46]">
                <div className="h-14 px-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-headline font-bold text-xs flex items-center justify-center">
                      CQ
                    </div>
                    <span className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      CaseQuill
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCommandPaletteOpen(true)}
                      aria-label="Open Command Palette and quick search"
                      data-testid="mobile-command-palette-btn"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] inline-flex items-center justify-center"
                    >
                      <Search className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShortcutsModalOpen(true)}
                      aria-label="Open Gestures and Shortcuts Guide"
                      data-testid="mobile-shortcuts-btn"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center justify-center"
                    >
                      <Keyboard className="w-4 h-4" aria-hidden="true" />
                    </button>
                    {!pwa.isInstalled && (
                      <button
                        type="button"
                        onClick={() => setInstallGuideOpen(true)}
                        data-testid="mobile-install-guide-trigger"
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#0F6B66]/40 text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Install</span>
                      </button>
                    )}
                    {!isOnline ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B4208] dark:text-[#F0B865]">
                        <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Offline
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE]">
                        Local
                      </span>
                    )}
                  </div>
                </div>
              </header>

              {/* Tablet & Desktop Top Application Bar (md+) with Global Search & Quick Capture */}
              <header className="hidden md:flex sticky top-0 z-20 h-14 px-6 bg-[#F7F9F8]/95 dark:bg-[#0B171D]/95 backdrop-blur-xs border-b border-[#DFE7E7] dark:border-[#263B46] items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="desktop-global-search" className="sr-only">
                    Search local drafts and synthetic sample cases
                  </label>
                  <input
                    id="desktop-global-search"
                    type="search"
                    value={globalSearch}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    placeholder="Jump to case ref or title (e.g. CQ-...)..."
                    data-testid="desktop-global-search"
                    className="w-full min-h-[38px] pl-9 pr-20 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571] focus:outline-none focus:border-[#0F6B66]"
                  />
                  <button
                    type="button"
                    onClick={() => setCommandPaletteOpen(true)}
                    aria-label="Open Command Palette"
                    data-testid="desktop-command-palette-btn"
                    title="Open Command Palette"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[26px] min-w-[44px] px-2 rounded-md border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] font-mono-code text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] hover:border-[#0F6B66] hover:text-[#0F6B66] inline-flex items-center justify-center"
                  >
                    {formatShortcutForPlatform(
                      getActiveComboForAction('command_palette', interactionPrefs),
                      interactionCaps,
                    )}
                  </button>

                  {searchFocused && globalSearch.trim().length > 0 && (
                    <div
                      role="listbox"
                      aria-label="Case search results"
                      className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-lg overflow-hidden z-40"
                    >
                      {globalSearchResults.length === 0 ? (
                        <div className="px-3.5 py-3 text-xs text-[#526571] dark:text-[#A3B4BE]">
                          No matching drafts or synthetic samples.
                        </div>
                      ) : (
                        globalSearchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              openCaseWithHistory(item.id);
                              setGlobalSearch('');
                              setSearchFocused(false);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] flex items-center justify-between gap-2 border-b last:border-b-0 border-[#DFE7E7] dark:border-[#263B46]"
                          >
                            <div className="min-w-0">
                              <div className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                                {item.caseRef}
                              </div>
                              <div className="text-xs text-[#172B36] dark:text-[#E2ECEF] truncate">
                                {item.title || 'Untitled draft'}
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold uppercase text-[#526571] dark:text-[#A3B4BE] shrink-0">
                              {item.isSyntheticSample ? 'Synthetic' : item.caseType}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isOnline && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B4208] dark:text-[#F0B865]">
                      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Offline
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setShortcutsModalOpen(true)}
                    data-testid="topbar-shortcuts-btn"
                    title="Keyboard Shortcuts & Touch Gestures (?)"
                    className="cq-press min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0F6B66] inline-flex items-center gap-1.5"
                  >
                    <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Shortcuts</span>
                    <kbd className="font-mono-code text-[10px] px-1 py-0.5 rounded bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46]">
                      ?
                    </kbd>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTourOpen(true)}
                    data-testid="topbar-tour-btn"
                    className="cq-press min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:border-[#0F6B66] inline-flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tour</span>
                  </button>

                  {!pwa.isInstalled && (
                    <button
                      type="button"
                      onClick={() => setInstallGuideOpen(true)}
                      data-testid="desktop-install-guide-trigger"
                      className="cq-press min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Install App</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCreateCase('long')}
                    data-testid="topbar-new-case-btn"
                    title={`New Long Case (${formatShortcutForPlatform(
                      getActiveComboForAction('new_case', interactionPrefs),
                      interactionCaps,
                    )} or Alt+N)`}
                    className="cq-press min-h-[36px] px-3.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#084E4A]"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Case</span>
                  </button>
                </div>
              </header>

              <main className="flex-1 min-w-0">
                {isLoading ? (
                  <div className="max-w-4xl mx-auto px-4 py-10 space-y-3">
                    <p className="text-sm font-medium text-[#526571] dark:text-[#A3B4BE]">
                      Opening your CaseQuill study desk…
                    </p>
                    <SkeletonBlock rows={4} label="Opening CaseQuill workspace" />
                  </div>
                ) : navTab === 'today' ? (
                  <>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 empty:hidden">
                      <InteractionHintBanner
                        hintId="clinical-home-shortcuts"
                        caps={interactionCaps}
                        prefs={interactionPrefs}
                        onDismiss={dismissInteractionHint}
                        onOpenGuide={() => setShortcutsModalOpen(true)}
                      />
                    </div>
                    <TodayView
                      localCases={localCases}
                      isOnline={isOnline}
                      pendingSyncCount={pendingSyncCount}
                      onCreateCase={handleCreateCase}
                      onOpenCase={(id) => openCaseWithHistory(id)}
                      onOpenSyntheticSample={(sampleId) =>
                        openCaseWithHistory(sampleId ?? PRIMARY_SYNTHETIC_CASE.id)
                      }
                      onCloneSyntheticSample={(sampleId) =>
                        void handleCloneSyntheticSample(sampleId)
                      }
                      onNavigateTab={(tab) => setNavTab(tab)}
                      onOpenTour={() => setTourOpen(true)}
                    />
                  </>
                ) : navTab === 'cases' ? (
                  <CasesListView
                    localCases={localCases}
                    onCreateCase={handleCreateCase}
                    onOpenCase={(id) => openCaseWithHistory(id)}
                    onOpenSyntheticSample={(sampleId) =>
                      openCaseWithHistory(sampleId ?? PRIMARY_SYNTHETIC_CASE.id)
                    }
                    onCloneSyntheticSample={(sampleId) =>
                      void handleCloneSyntheticSample(sampleId)
                    }
                    onDuplicateCase={(id) => void handleDuplicateCase(id)}
                    onArchiveCase={(id) => void handleArchiveCase(id)}
                    onRestoreCase={(id) => void handleRestoreCase(id)}
                    onDeleteCase={(id) => void handleDeleteCase(id)}
                    onRefreshList={refreshLocalState}
                    onOpenShortcutsGuide={() => setShortcutsModalOpen(true)}
                  />
                ) : navTab === 'learn' ? (
                  <LearnView
                    onOpenSyntheticSample={() => openCaseWithHistory(PRIMARY_SYNTHETIC_CASE.id)}
                    onCloneSyntheticSample={() =>
                      void handleCloneSyntheticSample(PRIMARY_SYNTHETIC_CASE.id)
                    }
                    onOpenTour={() => setTourOpen(true)}
                    onOpenKnowledgeHub={() => switchSurface('docs', '/docs')}
                    onOpenPublicSite={() => switchSurface('site', '/')}
                    onSubmitGeneralFeedback={(category, message) =>
                      void handleSubmitSectionFeedback({
                        templateId: 'general-product-feedback',
                        templateVersion: 1,
                        sectionId: category,
                        category:
                          category === 'template'
                            ? 'clinical_suggestion'
                            : category === 'accessibility'
                              ? 'wording_unclear'
                              : 'missing_field',
                        note: `[${category}] ${message}`,
                      })
                    }
                  />
                ) : (
                  <AccountPrivacyView
                    theme={theme}
                    onChangeTheme={setTheme}
                    localCaseCount={localCases.length}
                    pendingSyncCount={pendingSyncCount}
                    consentRecords={consentRecords}
                    onSaveConsent={(purpose, decision) =>
                      void handleSaveConsent(purpose, decision)
                    }
                    onDownloadLocalBackup={() => void handleDownloadLocalBackup()}
                    onClearAllLocalData={() => void handleClearAllLocalData()}
                    onOpenInstallGuide={() => setInstallGuideOpen(true)}
                    onOpenShortcutsGuide={() => setShortcutsModalOpen(true)}
                    onOpenAdmin={() => switchSurface('admin')}
                    onOpenPublicSite={() => switchSurface('site', '/')}
                    onOpenKnowledgeHub={() => switchSurface('docs', '/docs')}
                    onOpenSystemStates={() => switchSurface('states')}
                  />
                )}
              </main>

              {/* 4-Tab Mobile Bottom Navigation (Mobile only < md; hidden inside focused Case Workspace) */}
              <nav
                aria-label="Mobile bottom navigation"
                className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#112028]/95 backdrop-blur-xs border-t border-[#DFE7E7] dark:border-[#263B46] safe-pb"
              >
                <div className="grid grid-cols-4 h-16">
                  {navItems.map(({ id, label, Icon }) => {
                    const active = navTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNavTab(id)}
                        data-testid={`mobile-nav-${id}`}
                        aria-current={active ? 'page' : undefined}
                        className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'text-[#0F6B66] dark:text-[#72C8C0]'
                            : 'text-[#526571] dark:text-[#A3B4BE]'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          </div>
        )}

        {/* Illustrated 5-Step Guided Onboarding Tour (Always Optional, Never Blocking) */}
        <OnboardingGuideModal
          open={tourOpen}
          onClose={() => setTourOpen(false)}
          onTrySampleCase={() => openCaseWithHistory(PRIMARY_SYNTHETIC_CASE.id)}
          onStartNewCase={() => void handleCreateCase('long')}
        />

        {/* Cross-Platform PWA Install Guide Modal (iPhone 5-step Safari guide + Android + Desktop) */}
        <PwaInstallGuideModal
          isOpen={installGuideOpen}
          platform={pwa.platform}
          canPromptInstall={pwa.canPromptInstall}
          onPromptInstall={() => void pwa.promptInstall()}
          onClose={() => setInstallGuideOpen(false)}
        />

        {/* Mandatory De-Identification Confirmation Modal */}
        <DeIdConfirmModal
          isOpen={Boolean(pendingCopy)}
          actionTitle={pendingCopy?.actionTitle ?? ''}
          textToCopy={pendingCopy?.text ?? ''}
          onCancel={() => setPendingCopy(null)}
          onConfirmCopy={() => void handleConfirmDeIdCopy()}
        />

        {/* Universal Command Palette & Shortcuts/Gestures Help Screen */}
        {globalInteractionOverlays}

        {/* Accessible Non-Blocking Status Toast with Safe Undo Action */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            data-testid="status-toast"
            className="no-print fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D] px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-xs sm:text-sm font-medium"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2
                className="w-4 h-4 text-[#72C8C0] dark:text-[#0F6B66] shrink-0"
                aria-hidden="true"
              />
              <span className="leading-snug">{toastMessage}</span>
            </div>
            {undoEntry && (
              <button
                type="button"
                onClick={runSafeUndo}
                data-testid="toast-undo-btn"
                className="min-h-[32px] px-2.5 rounded-lg bg-white/15 dark:bg-[#0F6B66]/15 hover:bg-white/25 text-[#72C8C0] dark:text-[#0F6B66] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dedicated A4 Print Container (hidden on screen, shown on @media print) */}
      <PrintDocument
        record={activeRecord ?? PRIMARY_SYNTHETIC_CASE}
        template={activeTemplate ?? getTemplateById(PRIMARY_SYNTHETIC_CASE.templateId)}
        mode={printMode}
      />
    </>
  );
}
