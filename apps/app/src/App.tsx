import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DepartmentCaseModal } from './components/DepartmentCaseModal.tsx';
import { ActivePostingModal } from './components/ActivePostingModal.tsx';
import {
  PRODUCT_ROUTE_REGISTRY,
  mapPostingToDefaultTemplateId,
  mapPostingToTemplateDepartmentSlug,
  type PlanTierId,
} from '@casequill/config';
import type {
  BillingInterval,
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
import {
  AppInitLoader,
  CaseQuillBrandMark,
  CaseQuillSplashScreen,
  DeIdConfirmModal,
  FloatingToastBanner,
  NotificationInboxDrawer,
  OfflineReconnectIndicator,
  RouteProgressBar,
  shouldShowInitialSplash,
  type NotificationCategory,
  type NotificationInboxViewItem,
} from '@casequill/ui';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  FilePlus2,
  FileStack,
  Globe,
  HelpCircle,
  Home,
  Keyboard,
  LifeBuoy,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import type { PrintMode } from './components/PrintDocument.tsx';
import type { CommandPaletteItem } from './components/interactions/CommandPaletteModal.tsx';
import { GlobalSearchBar } from './components/GlobalSearchBar.tsx';
import { TodayView } from './features/TodayView.tsx';
import { useActivePosting } from './hooks/useActivePosting.ts';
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
import { schedulePrimaryRoutePrefetch } from './lib/prefetch.ts';
import { syncRouteSeoHead } from './lib/seo-head-sync.ts';
import { useInteractionPreferences } from './hooks/useInteractionPreferences.ts';

const AdminApp = lazy(() =>
  import('../../admin/src/AdminApp.tsx').then((m) => ({ default: m.AdminApp })),
);
const KnowledgeHubApp = lazy(() =>
  import('../../site/src/KnowledgeHubApp.tsx').then((m) => ({ default: m.KnowledgeHubApp })),
);
const PublicSiteApp = lazy(() =>
  import('../../site/src/PublicSiteApp.tsx').then((m) => ({ default: m.PublicSiteApp })),
);
const ClinicalMentorView = lazy(() =>
  import('./features/ClinicalMentor/ClinicalMentorView.tsx').then((m) => ({
    default: m.ClinicalMentorView,
  })),
);
const SystemStatesShowcaseApp = lazy(() =>
  import('./components/SystemStatesLibrary.tsx').then((m) => ({
    default: m.SystemStatesShowcaseApp,
  })),
);
const ClientNotFoundSurface = lazy(() =>
  import('./components/SystemStatesLibrary.tsx').then((m) => {
    const ErrSurface: React.FC<{
      unknownSurfaceParam?: string;
      onHome: () => void;
      onSitemap: () => void;
    }> = ({ unknownSurfaceParam, onHome, onSitemap }) => {
      const err404 = m.SYSTEM_HTTP_ERRORS.find((e) => e.code === '404') ?? m.SYSTEM_HTTP_ERRORS[3];
      return (
        <div
          data-testid="client-404-surface"
          className="min-h-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] flex items-center justify-center p-4 sm:p-8"
        >
          <div className="max-w-2xl w-full">
            <m.SystemStateCard
              error={err404}
              requestedPath={`?surface=${unknownSurfaceParam ?? 'unknown'}`}
              onPrimaryAction={onHome}
              onSecondaryAction={onSitemap}
            />
          </div>
        </div>
      );
    };
    return { default: ErrSurface };
  }),
);
const OnboardingGuideModal = lazy(() =>
  import('./components/OnboardingGuideModal.tsx').then((m) => ({
    default: m.OnboardingGuideModal,
  })),
);
const PrintDocument = lazy(() =>
  import('./components/PrintDocument.tsx').then((m) => ({ default: m.PrintDocument })),
);
const PwaInstallGuideModal = lazy(() =>
  import('./components/PwaInstallGuideModal.tsx').then((m) => ({ default: m.PwaInstallGuideModal })),
);
const UpgradeCheckoutModal = lazy(() =>
  import('./components/UpgradeCheckoutModal.tsx').then((m) => ({ default: m.UpgradeCheckoutModal })),
);
const AccountPrivacyView = lazy(() =>
  import('./features/AccountPrivacyView.tsx').then((m) => ({ default: m.AccountPrivacyView })),
);
const CasesListView = lazy(() =>
  import('./features/CasesListView.tsx').then((m) => ({ default: m.CasesListView })),
);
const CaseWorkspace = lazy(() =>
  import('./features/CaseWorkspace.tsx').then((m) => ({ default: m.CaseWorkspace })),
);
const LearnView = lazy(() =>
  import('./features/LearnView.tsx').then((m) => ({ default: m.LearnView })),
);
const MedicalLibraryView = lazy(() =>
  import('./features/Library/MedicalLibraryView.tsx').then((m) => ({
    default: m.MedicalLibraryView,
  })),
);
const ReferralsDashboardView = lazy(() =>
  import('./features/ReferralsDashboardView.tsx').then((m) => ({
    default: m.ReferralsDashboardView,
  })),
);
const PricingPageSection = lazy(() =>
  import('../../site/src/components/PricingPageSection.tsx').then((m) => ({
    default: m.PricingPageSection,
  })),
);
const CommandPaletteModal = lazy(() =>
  import('./components/interactions/CommandPaletteModal.tsx').then((m) => ({
    default: m.CommandPaletteModal,
  })),
);
const ShortcutsGesturesModal = lazy(() =>
  import('./components/interactions/ShortcutsGesturesModal.tsx').then((m) => ({
    default: m.ShortcutsGesturesModal,
  })),
);
import {
  matchShortcutAction,
  triggerHapticFeedback,
} from './lib/interaction-manager.ts';
import {
  dispatchNotificationWithSound,
  getCurrentMinutesSinceMidnight,
  isWithinQuietHours,
  readNotificationInbox,
  readNotificationPreferences,
  saveNotificationInbox,
  saveNotificationPreferences,
  sortAndGroupNotifications,
  type AddNotificationInput,
  type CaseQuillNotificationItem,
  type NotificationUserPreferences,
} from './lib/notification-center.ts';
import { updateSafeAppBadge } from './lib/notifications.ts';
import { usePublishedPricingState } from './lib/pricing-store.ts';
import {
  capturePendingReferralFromQuery,
  readGrowthState,
  writeGrowthState,
} from './lib/growth-store.ts';
import { playInAppNotificationSound } from './lib/sound-engine.ts';
import { SignInModal } from './components/SignInModal.tsx';
import {
  getSupabaseBrowserClient,
  summarizeSession,
  type AuthSessionSummary,
} from './lib/supabase-client.ts';

type PrimaryNavTab = 'today' | 'mentor' | 'library' | 'cases' | 'learn' | 'plans' | 'referrals' | 'account';
type AppSurface = 'clinical' | 'site' | 'docs' | 'states' | 'admin' | 'not_found';

interface PendingCopyRequest {
  actionTitle: string;
  text: string;
}

const PUBLIC_SITE_PATHS = new Set(
  PRODUCT_ROUTE_REGISTRY.filter((r) => r.surface === 'site' && r.path !== '/').map((r) => r.path),
);
const PUBLIC_DOCS_PATHS = new Set(
  PRODUCT_ROUTE_REGISTRY.filter((r) => r.surface === 'docs').map((r) => r.path),
);

function detectInitialSurface(): {
  surface: AppSurface;
  unknownValue?: string;
  initialPath?: string;
} {
  if (typeof window === 'undefined') return { surface: 'clinical' };
  const params = new URLSearchParams(window.location.search);
  const surfaceParam = params.get('surface');
  const pathParam = params.get('path') ?? undefined;
  if (surfaceParam) {
    if (surfaceParam === 'app' || surfaceParam === 'clinical') {
      return { surface: 'clinical', initialPath: pathParam };
    }
    if (
      surfaceParam === 'site' ||
      surfaceParam === 'docs' ||
      surfaceParam === 'states' ||
      surfaceParam === 'admin'
    ) {
      return { surface: surfaceParam, initialPath: pathParam };
    }
    return { surface: 'not_found', unknownValue: surfaceParam };
  }
  if (window.location.hash.startsWith('#/admin')) {
    return { surface: 'admin' };
  }
  if (PUBLIC_SITE_PATHS.has(window.location.pathname)) {
    return { surface: 'site', initialPath: window.location.pathname };
  }
  if (
    PUBLIC_DOCS_PATHS.has(window.location.pathname) ||
    window.location.pathname.startsWith('/docs/')
  ) {
    return { surface: 'docs', initialPath: window.location.pathname };
  }
  return { surface: 'clinical', initialPath: pathParam };
}

export default function App() {
  const { theme, setTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();
  const swUpdate = useServiceWorkerUpdate();
  const pricingState = usePublishedPricingState();

  const initialDetected = useMemo(() => detectInitialSurface(), []);
  const [surface, setSurface] = useState<AppSurface>(initialDetected.surface);
  const [unknownSurfaceParam, setUnknownSurfaceParam] = useState<string | undefined>(
    initialDetected.unknownValue,
  );
  const [siteTargetPath, setSiteTargetPath] = useState<string>(
    initialDetected.surface === 'site' && initialDetected.initialPath
      ? initialDetected.initialPath
      : '/',
  );
  const [docsTargetPath, setDocsTargetPath] = useState<string>(
    initialDetected.surface === 'docs' && initialDetected.initialPath
      ? initialDetected.initialPath
      : '/docs',
  );
  const [navTab, setNavTab] = useState<PrimaryNavTab>('today');
  const [checkoutModal, setCheckoutModal] = useState<{
    open: boolean;
    mode: 'checkout' | 'quota_limit' | 'manage_subscription';
    planTier?: PlanTierId;
    interval?: BillingInterval;
  }>({ open: false, mode: 'checkout', planTier: 'plus', interval: 'monthly' });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMoreOpen, setSidebarMoreOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const helpMenuRef = useRef<HTMLDivElement | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSessionSummary | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [departmentPickerOpen, setDepartmentPickerOpen] = useState(false);
  const [postingModalOpen, setPostingModalOpen] = useState(false);
  const activePosting = useActivePosting();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [splashOpen, setSplashOpen] = useState(() => shouldShowInitialSplash());
  const [routeTransitioning, setRouteTransitioning] = useState(false);
  const [reconnectedRecently, setReconnectedRecently] = useState(false);
  const [undoEntry, setUndoEntry] = useState<{
    label: string;
    undo: () => Promise<void> | void;
  } | null>(null);
  const {
    caps: interactionCaps,
    prefs: interactionPrefs,
    updatePrefs: updateInteractionPrefs,
    resetHints: resetInteractionHints,
  } = useInteractionPreferences();

  const [localCases, setLocalCases] = useState<LocalCaseRecord[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [consentRecords, setConsentRecords] = useState<LocalConsentRecord[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(() => initialDetected.surface === 'clinical');
  const hasHydratedClinicalRef = useRef(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [toastMeta, setToastMeta] = useState<{
    message: string;
    category: NotificationCategory;
  } | null>(null);
  const [pendingCopy, setPendingCopy] = useState<PendingCopyRequest | null>(null);
  const [printMode, setPrintMode] = useState<PrintMode>('case_sheet');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [notifications, setNotifications] = useState<CaseQuillNotificationItem[]>(() =>
    readNotificationInbox(),
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationUserPreferences>(() =>
    readNotificationPreferences(),
  );

  const groupedNotifications = useMemo(
    () => sortAndGroupNotifications(notifications),
    [notifications],
  );
  const unreadNotifCount = groupedNotifications.unreadCount;
  const inQuietHoursNow = isWithinQuietHours(
    getCurrentMinutesSinceMidnight(),
    notifPrefs.quietHours,
  );

  useEffect(() => {
    void updateSafeAppBadge(unreadNotifCount);
  }, [unreadNotifCount]);

  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === 'casequill_notification_inbox_v1') {
        setNotifications(readNotificationInbox());
      } else if (ev.key === 'casequill_notification_prefs_v1') {
        setNotifPrefs(readNotificationPreferences());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toastTimerRef = useRef<number | null>(null);
  const lastToastRef = useRef<{ message: string; at: number } | null>(null);

  const scheduleToast = useCallback((message: string, category: NotificationCategory) => {
    const now = Date.now();
    if (
      lastToastRef.current &&
      lastToastRef.current.message === message &&
      now - lastToastRef.current.at < 2500
    ) {
      return;
    }
    lastToastRef.current = { message, at: now };
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMeta({ message, category });
    toastTimerRef.current = window.setTimeout(() => {
      setToastMeta((prev) => (prev?.message === message ? null : prev));
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, category: NotificationCategory = 'success') => {
      if (!notifPrefs.inAppToastsEnabled || notifPrefs.doNotDisturb) return;
      scheduleToast(message, category);
    },
    [notifPrefs.inAppToastsEnabled, notifPrefs.doNotDisturb, scheduleToast],
  );

  const handleUpdateNotifPrefs = useCallback((next: NotificationUserPreferences) => {
    setNotifPrefs(next);
    saveNotificationPreferences(next);
  }, []);

  const pushInboxNotification = useCallback(
    (input: AddNotificationInput) => {
      setNotifications((prev) => {
        const res = dispatchNotificationWithSound(prev, input, notifPrefs);
        if (res.createdItem && res.showFloatingToast) {
          scheduleToast(res.createdItem.title, res.createdItem.category);
        }
        return res.nextItems;
      });
    },
    [notifPrefs, scheduleToast],
  );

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
      if (inboxOpen) {
        setInboxOpen(false);
        return;
      }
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
  }, [activeCaseId, commandPaletteOpen, inboxOpen, shortcutsModalOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeCaseId, navTab, surface]);

  const switchSurface = useCallback((next: AppSurface, targetPath?: string) => {
    setRouteTransitioning(true);
    window.setTimeout(() => setRouteTransitioning(false), 240);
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
    if (surface !== 'clinical' || hasHydratedClinicalRef.current) return;
    let active = true;
    let cancelIdlePrefetch: (() => void) | undefined;
    let idleTemplateTimer: number | undefined;
    (async () => {
      try {
        const [records, ops, consents] = await Promise.all([
          listLocalCases(),
          listPendingSyncOperations(),
          listConsentRecords(),
        ]);
        if (!active) return;
        hasHydratedClinicalRef.current = true;
        setLocalCases(records);
        setPendingSyncCount(ops.length);
        setConsentRecords(consents);
        setStorageError(null);

        // Background template snapshot caching & primary route prefetch without delaying First Paint
        idleTemplateTimer = window.setTimeout(() => {
          void ensureTemplateSnapshots();
        }, 120);
        cancelIdlePrefetch = schedulePrimaryRoutePrefetch();

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const tabParam = params.get('tab');
          const actionParam = params.get('action');
          const planParam = params.get('plan');
          const intervalParam = params.get('interval');
          const refParam = params.get('ref');
          const cmpParam = params.get('cmp');

          if (refParam) {
            capturePendingReferralFromQuery(refParam, cmpParam);
          }

          if (
            tabParam === 'cases' ||
            tabParam === 'learn' ||
            tabParam === 'referrals' ||
            tabParam === 'account'
          ) {
            setNavTab(tabParam);
          } else if (
            window.location.pathname === '/dashboard/referrals' ||
            window.location.pathname === '/app/referrals'
          ) {
            setNavTab('referrals');
          }

          // Friend preview explicit expiry reminder notification (zero auto-conversion)
          const gState = readGrowthState();
          if (
            gState.activeFriendPreview &&
            !gState.activeFriendPreview.expiryReminderNotified &&
            Date.parse(gState.activeFriendPreview.expiresAt) - Date.now() <= 48 * 3_600_000
          ) {
            writeGrowthState((prev) => ({
              ...prev,
              activeFriendPreview: prev.activeFriendPreview
                ? { ...prev.activeFriendPreview, expiryReminderNotified: true }
                : null,
            }), 'preview_expiry_notified');
            pushInboxNotification({
              category: 'account',
              title: '7-day Plus preview ending soon — no auto-charge',
              message: `Your referral preview (${gState.activeFriendPreview.codeUsed}) ends ${gState.activeFriendPreview.expiresAt.slice(0, 10)} and reverts gently to Free with all drafts preserved.`,
              dedupeKey: 'friend-preview-expiry',
              dedupeWindowMs: 60_000,
              action: { label: 'Open Referrals', targetSurface: 'app', targetNavTab: 'referrals' },
            });
          }

          if (planParam === 'starter' || planParam === 'plus' || planParam === 'pro') {
            setNavTab('account');
            setCheckoutModal({
              open: true,
              mode: 'checkout',
              planTier: planParam,
              interval: intervalParam === 'yearly' ? 'yearly' : 'monthly',
            });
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
      cancelIdlePrefetch?.();
      if (idleTemplateTimer !== undefined) window.clearTimeout(idleTemplateTimer);
    };
  }, [surface]);

  // iOS-safe foreground refresh triggers (never relies on unsupported Web Background Sync on iOS)
  useEffect(() => {
    if (surface !== 'clinical') return;
    const handleForeground = () => {
      if (document.visibilityState === 'visible') {
        void refreshLocalState();
      }
    };
    const handleOnline = () => {
      setReconnectedRecently(true);
      window.setTimeout(() => setReconnectedRecently(false), 4500);
      triggerHapticFeedback('sync_complete', interactionPrefs);
      pushInboxNotification({
        category: 'sync_offline',
        title: 'Connection restored',
        message: 'You are back online. Local drafts stay safe in IndexedDB.',
        dedupeKey: 'net-online',
        dedupeWindowMs: 8000,
        action: { label: 'Storage & Sync', targetSurface: 'app', targetNavTab: 'account' },
      });
      void refreshLocalState();
    };
    document.addEventListener('visibilitychange', handleForeground);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleForeground);
      window.removeEventListener('online', handleOnline);
    };
  }, [surface, refreshLocalState, interactionPrefs, pushInboxNotification]);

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
    let stopVitals: (() => void) | undefined;
    const bootTelemetryTimer = window.setTimeout(() => {
      if (!active) return;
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

      stopVitals = initWebVitalsObserver(() =>
        surface === 'not_found' ? 'states' : surface,
      );
    }, 60);

    const onWindowError = (ev: ErrorEvent) => {
      const activeSurface: AnalyticsSurface = surface === 'not_found' ? 'states' : surface;
      trackAnalyticsEvent('client_error_scrubbed', activeSurface, {
        errorKind: ev.error?.name || 'RuntimeError',
        surface: activeSurface,
      });
    };
    const onOffline = () => {
      trackAnalyticsEvent('offline_mode_entered', 'clinical', { surface: 'clinical' });
      pushInboxNotification({
        category: 'sync_offline',
        title: 'Offline mode active',
        message: 'No connection detected. Bedside notes continue saving locally.',
        deliveryStatus: 'queued_offline',
        dedupeKey: 'net-offline',
        dedupeWindowMs: 8000,
      });
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('offline', onOffline);
    return () => {
      active = false;
      window.clearTimeout(bootTelemetryTimer);
      stopVitals?.();
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('offline', onOffline);
    };
  }, [surface, pushInboxNotification]);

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

  const activeLocalCaseCount = useMemo(
    () => localCases.filter((c) => c.status !== 'archived').length,
    [localCases],
  );

  const handleCreateCase = async (type: CaseType, templateId?: string) => {
    if (activeLocalCaseCount >= pricingState.currentLimits.maxActiveCases) {
      setCheckoutModal({
        open: true,
        mode: 'quota_limit',
        planTier: 'starter',
        interval: 'monthly',
      });
      return;
    }
    const created = await runSafeStorageWrite(() => createNewLocalCase(type, undefined, templateId));
    if (!created) return;
    await refreshLocalState();
    setActiveCaseId(created.id);
    const createdTemplate = getTemplateById(created.templateId);
    const label = createdTemplate ? `${createdTemplate.departmentName} — ${createdTemplate.name}` : type;
    showToast(`Created ${label} (${created.caseRef}) — Saved on this device`);
    trackAnalyticsEvent('case_created_type', 'clinical', {
      caseType: created.caseType,
      origin: 'manual_new',
    });
  };

  const handleCloneSyntheticSample = async (sampleId?: string) => {
    if (activeLocalCaseCount >= pricingState.currentLimits.maxActiveCases) {
      setCheckoutModal({
        open: true,
        mode: 'quota_limit',
        planTier: 'starter',
        interval: 'monthly',
      });
      return;
    }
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

  const upsertLatestCaseRecord = (prev: LocalCaseRecord[], updated: LocalCaseRecord) => {
    const existing = prev.find((c) => c.id === updated.id);
    if (existing && updated.localRevision < existing.localRevision) {
      return prev;
    }
    return [updated, ...prev.filter((c) => c.id !== updated.id)];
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
    setLocalCases((prev) => upsertLatestCaseRecord(prev, updated));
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
        setLocalCases((prev) => upsertLatestCaseRecord(prev, reverted));
        setUndoEntry(null);
        showToast('Reverted last clinical field entry safely');
      },
    });
  };

  const handleUpdateTitle = async (title: string) => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() => updateCaseMeta(activeRecord.id, { title }));
    if (!updated) return;
    setLocalCases((prev) => upsertLatestCaseRecord(prev, updated));
  };

  const handleMarkOpenedCaseSheet = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, { openedCaseSheet: true }),
    );
    if (!updated) return;
    setLocalCases((prev) => upsertLatestCaseRecord(prev, updated));
  };

  const handleToggleAcknowledgedMissingInfo = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, {
        acknowledgedMissingInfo: !activeRecord.acknowledgedMissingInfo,
      }),
    );
    if (!updated) return;
    setLocalCases((prev) => upsertLatestCaseRecord(prev, updated));
  };

  const handleToggleReadyStatus = async () => {
    if (!activeRecord || activeRecord.isSyntheticSample) return;
    const nextStatus = activeRecord.status === 'ready' ? 'in_progress' : 'ready';
    const updated = await runSafeStorageWrite(() =>
      updateCaseMeta(activeRecord.id, { status: nextStatus }),
    );
    if (!updated) return;
    setLocalCases((prev) => upsertLatestCaseRecord(prev, updated));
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
    pushInboxNotification({
      category: decision === 'granted' ? 'account' : 'security',
      title: `Privacy setting updated (${decision})`,
      message: 'Saved browser consent preference without accessing clinical notes.',
      dedupeKey: `consent-${purpose}`,
      dedupeWindowMs: 2500,
      playSound: false,
    });
    showToast(`Updated ${purpose} preference (${decision})`, 'account');
  };

  const handleDeleteCase = async (caseId: string) => {
    await runSafeStorageWrite(() => deleteLocalCase(caseId));
    if (activeCaseId === caseId) {
      setActiveCaseId(null);
    }
    await refreshLocalState();
    showToast('Moved draft to Recently Deleted Trash (recoverable for 30 days)', 'information');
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
    pushInboxNotification({
      category: 'success',
      title: 'Local JSON backup exported',
      message: 'Saved portable drafts archive to your device downloads.',
      dedupeKey: 'export-json',
      dedupeWindowMs: 4000,
    });
    showToast('Downloaded local drafts JSON backup', 'success');
  };

  const handleClearAllLocalData = async () => {
    await runSafeStorageWrite(() => clearAllLocalCases());
    setActiveCaseId(null);
    await refreshLocalState();
    pushInboxNotification({
      category: 'security',
      priority: 'high',
      title: 'Local browser data cleared',
      message: 'All locally saved drafts and preferences were removed from this browser.',
      dedupeKey: 'clear-local',
      dedupeWindowMs: 4000,
    });
    showToast('Cleared all locally saved drafts and preferences from this browser', 'security');
  };

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (active) setAuthSession(summarizeSession(data.session));
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthSession(summarizeSession(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  type MajorNavGroupId = 'today' | 'cases' | 'mentor' | 'study' | 'settings';
  const activeMajorGroup: MajorNavGroupId =
    navTab === 'library' || navTab === 'learn'
      ? 'study'
      : navTab === 'account' || navTab === 'plans' || navTab === 'referrals'
        ? 'settings'
        : navTab;

  const navItems: Array<{
    id: MajorNavGroupId;
    targetTab: PrimaryNavTab;
    label: string;
    mobileLabel: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'today', targetTab: 'today', label: 'Today', mobileLabel: 'Today', Icon: Home },
    { id: 'cases', targetTab: 'cases', label: 'Cases', mobileLabel: 'Cases', Icon: FileStack },
    { id: 'mentor', targetTab: 'mentor', label: 'AI Mentor', mobileLabel: 'Mentor', Icon: Sparkles },
    { id: 'study', targetTab: 'library', label: 'Study', mobileLabel: 'Study', Icon: BookOpen },
    { id: 'settings', targetTab: 'account', label: 'Settings', mobileLabel: 'Settings', Icon: Settings },
  ];

  const mobileNavItems = navItems;

  useEffect(() => {
    if (!helpMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (helpMenuRef.current && !helpMenuRef.current.contains(e.target as Node)) {
        setHelpMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [helpMenuOpen]);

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
        id: 'nav-referrals',
        label: 'Go to Referrals, QR Share Kit & Wallet',
        group: 'Navigate',
        keywords: ['referral', 'wallet', 'affiliate', 'qr', 'ambassador'],
        onSelect: () => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('referrals');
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
        id: 'open-shortcuts-guide',
        label: 'Shortcuts & Gestures Help Screen',
        subtitle: 'Search shortcuts, customize bindings, or practice touch gestures',
        group: 'Help & Preferences',
        keywords: ['shortcuts', 'gestures', 'keyboard', 'touch', 'help'],
        shortcutActionId: 'shortcut_help',
        onSelect: () => setShortcutsModalOpen(true),
      },
      {
        id: 'open-notification-centre',
        label: `Open Notification Centre (${unreadNotifCount} unread)`,
        subtitle: 'Review sync updates, security notices, and sound/DND state',
        group: 'Help & Preferences',
        keywords: ['notifications', 'inbox', 'alerts', 'bell', 'sounds'],
        onSelect: () => setInboxOpen(true),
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
      <RouteProgressBar active={routeTransitioning} />
      {splashOpen && (
        <CaseQuillSplashScreen open={splashOpen} onDismiss={() => setSplashOpen(false)} />
      )}
      {commandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            open={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            items={commandPaletteItems}
            caps={interactionCaps}
            prefs={interactionPrefs}
          />
        </Suspense>
      )}
      {shortcutsModalOpen && (
        <Suspense fallback={null}>
          <ShortcutsGesturesModal
            open={shortcutsModalOpen}
            onClose={() => setShortcutsModalOpen(false)}
            caps={interactionCaps}
            prefs={interactionPrefs}
            onUpdatePrefs={updateInteractionPrefs}
            onResetHints={resetInteractionHints}
          />
        </Suspense>
      )}
      <SignInModal
        open={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
        session={authSession}
        onSessionChange={setAuthSession}
        onOpenPlans={() => {
          switchSurface('clinical');
          setActiveCaseId(null);
          setNavTab('plans');
        }}
        onNotify={(msg) => showToast(msg)}
      />
    </>
  );

  // Multi-Surface Routing (Public Site, Visual Knowledge Hub, System States, Admin, 404)
  if (surface === 'admin') {
    return (
      <>
        <Suspense fallback={<AppInitLoader label="Loading Admin Control Centre…" />}>
          <AdminApp onReturnToClinicalApp={() => switchSurface('clinical')} />
        </Suspense>
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'site') {
    return (
      <>
        <Suspense fallback={<AppInitLoader label="Loading CaseQuill website…" />}>
          <PublicSiteApp
            initialPath={siteTargetPath}
            onLaunchClinicalApp={(selectedPlan) => {
              switchSurface('clinical');
              if (selectedPlan && selectedPlan.planTier !== 'free' && selectedPlan.planTier !== 'institution_future') {
                setActiveCaseId(null);
                setNavTab('account');
                setCheckoutModal({
                  open: true,
                  mode: 'checkout',
                  planTier: selectedPlan.planTier,
                  interval: selectedPlan.interval,
                });
              }
            }}
            onLaunchReferralsHub={() => {
              switchSurface('clinical');
              setActiveCaseId(null);
              setNavTab('referrals');
            }}
            onOpenSignIn={() => setSignInModalOpen(true)}
            onOpenKnowledgeHub={(docPath) => switchSurface('docs', docPath ?? '/docs')}
            onOpenSystemStates={() => switchSurface('states')}
            onOpenAdmin={() => switchSurface('admin')}
          />
        </Suspense>
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'docs') {
    return (
      <>
        <Suspense fallback={<AppInitLoader label="Loading Knowledge Hub…" />}>
          <KnowledgeHubApp
            initialDocPath={docsTargetPath}
            onLaunchClinicalApp={() => switchSurface('clinical')}
            onOpenPublicSite={(p) => switchSurface('site', p ?? '/')}
            onOpenSystemStates={() => switchSurface('states')}
          />
        </Suspense>
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'states') {
    return (
      <>
        <Suspense fallback={<AppInitLoader label="Loading System States…" />}>
          <SystemStatesShowcaseApp
            onReturnToApp={() => switchSurface('clinical')}
            onOpenPublicSite={(p) => switchSurface('site', p ?? '/')}
            onOpenKnowledgeHub={() => switchSurface('docs', '/docs')}
          />
        </Suspense>
        {globalInteractionOverlays}
      </>
    );
  }

  if (surface === 'not_found') {
    return (
      <Suspense fallback={<AppInitLoader label="Loading recovery page…" />}>
        <ClientNotFoundSurface
          unknownSurfaceParam={unknownSurfaceParam}
          onHome={() => switchSurface('clinical')}
          onSitemap={() => switchSurface('site', '/sitemap')}
        />
      </Suspense>
    );
  }

  return (
    <>
      <div
        id="casequill-app-shell"
        className="min-h-app-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] transition-colors"
      >
        <OfflineReconnectIndicator
          isOnline={isOnline}
          reconnectedRecently={reconnectedRecently}
        />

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
          <Suspense fallback={<AppInitLoader label="Opening case workspace…" />}>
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
              conflictPairCase={
                activeRecord.saveState === 'conflict_saved_as_copy'
                  ? localCases.find(
                      (c) =>
                        c.id !== activeRecord.id &&
                        c.saveState !== 'conflict_saved_as_copy' &&
                        (c.title.trim().toLowerCase() ===
                          activeRecord.title
                            .replace(/\s*\[Conflict copy\]$/i, '')
                            .trim()
                            .toLowerCase() ||
                          c.caseRef.toLowerCase() ===
                            activeRecord.caseRef.replace(/-CONFLICT.*$/i, '').toLowerCase()),
                    ) ??
                    localCases.find(
                      (c) => c.id !== activeRecord.id && c.saveState !== 'conflict_saved_as_copy',
                    ) ??
                    null
                  : null
              }
              onCaseUpdated={async (updatedCase) => {
                setLocalCases((prev) => [
                  updatedCase,
                  ...prev.filter((c) => c.id !== updatedCase.id),
                ]);
                setActiveCaseId(updatedCase.id);
                await refreshLocalState();
                showToast(
                  `Updated ${updatedCase.caseRef} (revision v${updatedCase.localRevision}) safely`,
                  'success',
                );
              }}
              onConflictResolved={async ({ primaryCase, choice }) => {
                setActiveCaseId(primaryCase.id);
                await refreshLocalState();
                showToast(
                  `Resolved conflict safely (${choice.replace(/_/g, ' ')}) for ${primaryCase.caseRef}`,
                  'success',
                );
              }}
            />
          </Suspense>
        ) : (
          <div className="min-h-app-screen md:flex">
            {/* Tablet (md+) Collapsible Rail & Desktop (lg+) Collapsible Sidebar */}
            <aside
              aria-label="Workspace sidebar"
              className={`hidden md:flex flex-col justify-between bg-white/95 dark:bg-[#112028]/95 backdrop-blur-md border-r border-[#DFE7E7] dark:border-[#263B46] sticky top-0 h-[100dvh] shrink-0 transition-all duration-200 ${
                sidebarCollapsed ? 'w-[78px] px-2.5 py-3.5 items-center' : 'w-[216px] lg:w-[256px] p-3.5 lg:p-4'
              }`}
            >
              <div className={`flex flex-col gap-4 w-full ${sidebarCollapsed ? 'items-center' : ''}`}>
                <div
                  className={`flex w-full pb-3 border-b border-[#DFE7E7]/80 dark:border-[#263B46]/80 ${
                    sidebarCollapsed
                      ? 'flex-col items-center gap-2.5'
                      : 'items-center justify-between gap-2.5'
                  }`}
                >
                  <div
                    className={`flex items-center min-w-0 ${
                      sidebarCollapsed ? 'justify-center' : 'gap-2.5'
                    }`}
                  >
                    <CaseQuillBrandMark
                      variant="mark"
                      size={sidebarCollapsed ? 'md' : 'sm'}
                      decorative
                    />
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
                    title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    data-testid="toggle-sidebar-collapse"
                    className={`cq-press rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8]/90 dark:bg-[#0B171D]/85 inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] hover:border-[#0EA5A0]/50 shadow-xs shrink-0 transition-all cursor-pointer ${
                      sidebarCollapsed ? 'w-11 h-9' : 'w-9 h-9'
                    }`}
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <nav
                  aria-label="Primary navigation"
                  className={`flex flex-col gap-1.5 w-full ${sidebarCollapsed ? 'items-center' : ''}`}
                >
                  {navItems.map(({ id, targetTab, label, Icon }) => {
                    const active = activeMajorGroup === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNavTab(targetTab)}
                        data-testid={`desktop-nav-${id}`}
                        aria-current={active ? 'page' : undefined}
                        aria-label={sidebarCollapsed ? label : undefined}
                        title={sidebarCollapsed ? label : undefined}
                        className={`cq-press relative rounded-xl border text-sm font-semibold flex items-center transition-all cursor-pointer ${
                          sidebarCollapsed
                            ? 'w-11 h-11 px-0 justify-center'
                            : 'w-full min-h-[44px] px-3 gap-3'
                        } ${
                          active
                            ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E5F6FA] dark:from-[#0C4646]/80 dark:to-[#0E3A4F]/75 text-[#084E4A] dark:text-[#D2F2EE] border-[#0EA5A0]/40 dark:border-[#2DD4BF]/40 shadow-[0_6px_16px_-5px_rgba(14,165,160,0.36)]'
                            : 'border-transparent text-[#526571] dark:text-[#A3B4BE] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                        }`}
                      >
                        {active && !sidebarCollapsed && (
                          <span
                            aria-hidden="true"
                            className="w-1 h-5 rounded-full cq-neon-bar shrink-0 -ml-1"
                          />
                        )}
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            active ? 'text-[#0F6B66] dark:text-[#5EEAD4]' : ''
                          }`}
                          aria-hidden="true"
                        />
                        {!sidebarCollapsed && <span className="truncate">{label}</span>}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div
                className={`flex flex-col gap-1.5 w-full pt-3 border-t border-[#DFE7E7]/80 dark:border-[#263B46]/80 ${
                  sidebarCollapsed ? 'items-center' : ''
                }`}
              >
                {sidebarCollapsed ? (
                  <>
                    <button
                      type="button"
                      onClick={() => switchSurface('site', '/')}
                      data-testid="sidebar-site-link"
                      aria-label="Public Website"
                      title="Open Public Website & Legal Policies"
                      className="cq-press rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8]/90 dark:bg-[#0B171D]/85 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] flex items-center justify-center w-11 h-11 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => switchSurface('docs', '/docs')}
                      data-testid="sidebar-docs-link"
                      aria-label="Knowledge Hub (/docs)"
                      title="Open Visual Knowledge Hub (/docs)"
                      className="cq-press rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8]/90 dark:bg-[#0B171D]/85 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] flex items-center justify-center w-11 h-11 cursor-pointer"
                    >
                      <LifeBuoy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setSidebarMoreOpen((v) => !v)}
                      aria-expanded={sidebarMoreOpen}
                      data-testid="sidebar-more-toggle"
                      className="w-full min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>More · Site &amp; Docs</span>
                      {sidebarMoreOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {sidebarMoreOpen && (
                      <div className="flex flex-col gap-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => switchSurface('site', '/')}
                          data-testid="sidebar-site-link"
                          title="Open Public Website & Legal Policies"
                          className="cq-press rounded-lg border border-transparent hover:border-[#DFE7E7] dark:hover:border-[#263B46] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] text-xs font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] flex items-center w-full min-h-[34px] px-3 gap-2.5 transition-all cursor-pointer"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">Public Website</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => switchSurface('docs', '/docs')}
                          data-testid="sidebar-docs-link"
                          title="Open Visual Knowledge Hub (/docs)"
                          className="cq-press rounded-lg border border-transparent hover:border-[#DFE7E7] dark:hover:border-[#263B46] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] text-xs font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] flex items-center w-full min-h-[34px] px-3 gap-2.5 transition-all cursor-pointer"
                        >
                          <LifeBuoy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">Knowledge Hub</span>
                        </button>
                      </div>
                    )}
                    <div className="px-3 pt-1 flex items-center justify-between gap-2 text-[10px] text-[#7B8D98] dark:text-[#6E8591]">
                      <a
                        href="https://aryanony.pages.dev/"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="sidebar-builder-link"
                        className="hover:text-[#0F6B66] dark:hover:text-[#72C8C0] hover:underline truncate"
                      >
                        By Aaryan Gupta
                      </a>
                      <a
                        href="https://t.me/+yBoyBg8jlf00ZDNl"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="sidebar-telegram-link"
                        className="hover:text-[#0F6B66] dark:hover:text-[#72C8C0] hover:underline shrink-0"
                      >
                        Telegram
                      </a>
                    </div>
                  </>
                )}
              </div>
            </aside>

            {/* Top Application Bar + Scrollable Main Area */}
            <div className="flex-1 min-w-0 flex flex-col min-h-app-screen pb-20 md:pb-0">
              {/* Mobile Compact Header (< md) */}
              <header className="md:hidden sticky top-0 z-20 safe-pt cq-glass-bar border-b border-[#DFE7E7]/85 dark:border-[#263B46]/85">
                <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <CaseQuillBrandMark variant="mark" size="xs" decorative />
                    <span className="font-headline text-[15px] sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                      CaseQuill
                    </span>
                    {activePosting.department && (
                      <button
                        type="button"
                        onClick={() => setPostingModalOpen(true)}
                        data-testid="mobile-active-posting-chip"
                        className="h-7 px-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/90 dark:bg-[#112028] text-[10px] font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1 max-w-[116px] truncate shrink-0 cursor-pointer"
                        title={`Active Posting: ${activePosting.department.name} · Tap to switch`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: activePosting.department.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{activePosting.department.shortName}</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInboxOpen(true)}
                      data-testid="mobile-notifications-btn"
                      className="relative min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/85 dark:bg-[#112028]/85 backdrop-blur-sm text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center cursor-pointer"
                    >
                      <span className="sr-only">Open Notification Centre</span>
                      <Bell className="w-4 h-4" aria-hidden="true" />
                      {unreadNotifCount > 0 && (
                        <span
                          data-testid="mobile-notifications-badge"
                          className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full cq-tab-active cq-badge-glow text-[10px] font-bold font-mono-code tabular-nums flex items-center justify-center"
                        >
                          <span className="sr-only"> (</span>
                          {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                          <span className="sr-only"> unread)</span>
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommandPaletteOpen(true)}
                      aria-label="Open Command Palette and quick search"
                      data-testid="mobile-command-palette-btn"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Search className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignInModalOpen(true)}
                      aria-label={authSession ? 'Open signed in account' : 'Sign in to CaseQuill'}
                      data-testid="mobile-signin-btn"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#0F6B66]/40 dark:border-[#72C8C0]/40 bg-[#E6F3F1] dark:bg-[#084E4A]/45 text-[#084E4A] dark:text-[#D2F2EE] inline-flex items-center justify-center cursor-pointer"
                    >
                      {authSession ? (
                        <UserCheck className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <LogIn className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    {!isOnline && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B4208] dark:text-[#F0B865]">
                        <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>
              </header>

              {/* Tablet & Desktop Top Application Bar (md+) with Global Search & Quick Capture */}
              <header className="hidden md:flex sticky top-0 z-20 h-14 px-3.5 lg:px-6 cq-glass-bar border-b border-[#DFE7E7]/85 dark:border-[#263B46]/85 items-center justify-between gap-2.5 lg:gap-4">
                <GlobalSearchBar
                  localCases={localCases}
                  interactionCaps={interactionCaps}
                  interactionPrefs={interactionPrefs}
                  onSelectCase={openCaseWithHistory}
                  onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                />

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPostingModalOpen(true)}
                    data-testid="topbar-active-posting-btn"
                    title={
                      activePosting.department && activePosting.posting
                        ? `Active Department: ${activePosting.department.name} — ${activePosting.posting.postingUnit}. Click to switch or view posting history.`
                        : 'Set your current department (fixed or custom posting dates)'
                    }
                    className="cq-press h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white/92 dark:bg-[#112028]/92 text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {activePosting.department && activePosting.progress ? (
                      <>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: activePosting.department.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="max-w-[110px] truncate">
                          {activePosting.department.shortName}
                        </span>
                        <span className="hidden xl:inline text-[10px] font-mono-code text-[#0F6B66] dark:text-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A] px-1.5 py-0.5 rounded tabular-nums">
                          {activePosting.progress.shortChipLabel}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-[#0F6B66] shrink-0" aria-hidden="true" />
                        <span>Set Dept</span>
                      </>
                    )}
                  </button>

                  {!isOnline && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B4208] dark:text-[#F0B865]">
                      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Offline
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setInboxOpen(true)}
                    data-testid="desktop-notifications-btn"
                    aria-label="Notification Centre & Alerts"
                    title="Inbox & Alerts"
                    className="cq-press relative w-9 h-9 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/88 dark:bg-[#112028]/88 text-[#172B36] dark:text-[#E2ECEF] hover:text-[#0F6B66] hover:border-[#0EA5A0] inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                    {unreadNotifCount > 0 && (
                      <span
                        data-testid="desktop-notifications-badge"
                        className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full cq-tab-active cq-badge-glow font-mono-code tabular-nums text-[9px] font-bold inline-flex items-center justify-center"
                      >
                        <span className="sr-only"> (</span>
                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                        <span className="sr-only"> unread)</span>
                      </span>
                    )}
                  </button>

                  <div ref={helpMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setHelpMenuOpen((open) => !open)}
                      data-testid="topbar-help-menu-btn"
                      aria-expanded={helpMenuOpen}
                      aria-haspopup="menu"
                      aria-label="Help, shortcuts, tour, and install"
                      title="Help & shortcuts"
                      className="cq-press w-9 h-9 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/88 dark:bg-[#112028]/88 text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:border-[#0EA5A0] inline-flex items-center justify-center cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4" aria-hidden="true" />
                    </button>
                    {helpMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Help and app options"
                        className="absolute right-0 mt-2 w-52 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] shadow-lg p-1.5 z-40 flex flex-col gap-0.5"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          data-testid="topbar-shortcuts-btn"
                          onClick={() => {
                            setHelpMenuOpen(false);
                            setShortcutsModalOpen(true);
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#F1F6F6] dark:hover:bg-[#182A33] inline-flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Keyboard className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#5EEAD4]" aria-hidden="true" />
                            Shortcuts
                          </span>
                          <kbd className="cq-keycap font-mono-code text-[10px] px-1 py-0.5 rounded">?</kbd>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          data-testid="topbar-tour-btn"
                          onClick={() => {
                            setHelpMenuOpen(false);
                            setTourOpen(true);
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#F1F6F6] dark:hover:bg-[#182A33] inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#5EEAD4]" aria-hidden="true" />
                          Quick 1-Min Tour
                        </button>
                        {!pwa.isInstalled && (
                          <button
                            type="button"
                            role="menuitem"
                            data-testid="desktop-install-guide-trigger"
                            onClick={() => {
                              setHelpMenuOpen(false);
                              setInstallGuideOpen(true);
                            }}
                            className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#F1F6F6] dark:hover:bg-[#182A33] inline-flex items-center gap-2 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#5EEAD4]" aria-hidden="true" />
                            Install App
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSignInModalOpen(true)}
                    data-testid="topbar-signin-btn"
                    title={authSession ? `Signed in as ${authSession.emailMasked}` : 'Sign in or create account'}
                    className="cq-press h-9 px-3 rounded-lg border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 bg-[#E6F3F1] dark:bg-[#084E4A]/45 text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE] hover:border-[#0F6B66] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {authSession ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="hidden xl:inline max-w-[120px] truncate">{authSession.emailMasked}</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Sign In</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activePosting.posting) {
                        const tplId = mapPostingToDefaultTemplateId(
                          activePosting.posting.departmentId,
                          'long',
                        );
                        void handleCreateCase('long', tplId);
                      } else {
                        setDepartmentPickerOpen(true);
                      }
                    }}
                    data-testid="topbar-new-case-btn"
                    title="Start a new case straight into inputs"
                    className="cq-press cq-tab-active h-9 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Case</span>
                  </button>
                </div>
              </header>

              <main className="flex-1 min-w-0">
                {!isLoading && activeMajorGroup === 'study' && (
                  <div className="px-4 sm:px-6 lg:px-8 pt-4">
                    <div
                      role="tablist"
                      aria-label="Study sections"
                      data-testid="study-section-tabs"
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F4] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]"
                    >
                      {(
                        [
                          { id: 'library', label: 'Library' },
                          { id: 'learn', label: 'Guides & Viva' },
                        ] as const
                      ).map((tab) => {
                        const active = navTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-testid={`study-tab-${tab.id}`}
                            onClick={() => setNavTab(tab.id)}
                            className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                              active
                                ? 'bg-white dark:bg-[#1A2F3A] text-[#0F6B66] dark:text-[#5EEAD4] shadow-xs'
                                : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!isLoading && activeMajorGroup === 'settings' && (
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
                    <div
                      role="tablist"
                      aria-label="Settings sections"
                      data-testid="settings-section-tabs"
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F4] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]"
                    >
                      {(
                        [
                          { id: 'account', label: 'Account' },
                          { id: 'plans', label: 'Plans' },
                          { id: 'referrals', label: 'Referrals' },
                        ] as const
                      ).map((tab) => {
                        const active = navTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-testid={`settings-section-tab-${tab.id}`}
                            onClick={() => setNavTab(tab.id)}
                            className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                              active
                                ? 'bg-white dark:bg-[#1A2F3A] text-[#0F6B66] dark:text-[#5EEAD4] shadow-xs'
                                : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <AppInitLoader />
                ) : navTab === 'today' ? (
                  <TodayView
                      localCases={localCases}
                      isOnline={isOnline}
                      pendingSyncCount={pendingSyncCount}
                      authEmailMasked={authSession?.emailMasked ?? null}
                      activePosting={activePosting.posting}
                      activePostingDept={activePosting.department}
                      activePostingProgress={activePosting.progress}
                      onOpenSwitchPosting={() => setPostingModalOpen(true)}
                      onOpenSignIn={() => setSignInModalOpen(true)}
                      onOpenMentor={() => setNavTab('mentor')}
                      planQuotaSummary={{
                        planLabel: pricingState.currentLimits.shortLabel,
                        maxActiveCases: pricingState.currentLimits.maxActiveCases,
                        onOpenPricing: () => setNavTab('plans'),
                        onOpenUpgrade: (planTier, interval) =>
                          setCheckoutModal({
                            open: true,
                            mode: 'checkout',
                            planTier: planTier ?? 'plus',
                            interval: interval ?? 'monthly',
                          }),
                      }}
                      onCreateCase={(type) => {
                        if (activePosting.posting) {
                          const tplId = mapPostingToDefaultTemplateId(
                            activePosting.posting.departmentId,
                            type,
                          );
                          void handleCreateCase(type, tplId);
                        } else {
                          void handleCreateCase(type);
                        }
                      }}
                      onOpenDepartmentPicker={() => setDepartmentPickerOpen(true)}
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
                ) : navTab === 'cases' ? (
                  <Suspense fallback={<AppInitLoader label="Loading your cases…" />}>
                    <CasesListView
                      localCases={localCases}
                      onCreateCase={handleCreateCase}
                      onOpenDepartmentPicker={() => setDepartmentPickerOpen(true)}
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
                      onConflictResolved={async ({ primaryCase, choice }) => {
                        await refreshLocalState();
                        showToast(
                          `Conflict resolved safely (${choice.replace(/_/g, ' ')}) — ${primaryCase.caseRef}`,
                          'success',
                        );
                      }}
                      onRefreshList={refreshLocalState}
                      onOpenShortcutsGuide={() => setShortcutsModalOpen(true)}
                    />
                  </Suspense>
                ) : navTab === 'library' ? (
                  <Suspense fallback={<AppInitLoader label="Loading medical library…" />}>
                    <MedicalLibraryView
                      activeSpecialty={activePosting.department?.name}
                      onNotify={(msg) => showToast(msg, 'success')}
                    />
                  </Suspense>
                ) : navTab === 'learn' ? (
                  <Suspense fallback={<AppInitLoader label="Loading practice guides…" />}>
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
                  </Suspense>
                ) : navTab === 'plans' ? (
                  <Suspense fallback={<AppInitLoader label="Loading Pricing & Plans…" />}>
                    <div
                      data-testid="in-app-plans-view"
                      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
                    >
                      <PricingPageSection
                        onSelectPlan={(planTier, interval) => {
                          if (planTier === 'free') {
                            void handleCreateCase('long');
                          } else if (planTier !== 'institution_future') {
                            setCheckoutModal({
                              open: true,
                              mode: 'checkout',
                              planTier,
                              interval,
                            });
                          }
                        }}
                        onTrySyntheticDemo={() =>
                          openCaseWithHistory(PRIMARY_SYNTHETIC_CASE.id)
                        }
                      />
                    </div>
                  </Suspense>
                ) : navTab === 'mentor' ? (
                  <Suspense fallback={<AppInitLoader label="Loading AI Clinical Mentor…" />}>
                    <ClinicalMentorView
                      activePosting={activePosting.posting}
                      onSetActivePosting={(input) => {
                        const saved = activePosting.savePosting(input);
                        showToast(
                          saved.timelineMode === 'dated' && saved.durationDays
                            ? `Active posting set to ${saved.postingUnit} (${saved.durationDays} days)`
                            : `Active department set to ${saved.postingUnit} (Ongoing)`,
                        );
                      }}
                      onOpenSwitchPosting={() => setPostingModalOpen(true)}
                      onNotify={(msg) => showToast(msg)}
                    />
                  </Suspense>
                ) : navTab === 'referrals' ? (
                  <Suspense fallback={<AppInitLoader label="Loading Referrals & Wallet…" />}>
                    <ReferralsDashboardView
                      onOpenPublicGrowthRoute={(path) => switchSurface('site', path)}
                      onOpenUpgradeCheckout={() =>
                        setCheckoutModal({
                          open: true,
                          mode: 'checkout',
                          planTier: 'plus',
                          interval: 'monthly',
                        })
                      }
                      onNotify={(message, category) => showToast(message, category)}
                    />
                  </Suspense>
                ) : (
                  <Suspense fallback={<AppInitLoader label="Loading Account & Privacy…" />}>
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
                      onCasesMutated={refreshLocalState}
                      onNotify={(message, category) => showToast(message, category)}
                      onOpenInstallGuide={() => setInstallGuideOpen(true)}
                      onOpenShortcutsGuide={() => setShortcutsModalOpen(true)}
                      onReplaySplash={() => setSplashOpen(true)}
                      onOpenAdmin={() => switchSurface('admin')}
                      onOpenPublicSite={() => switchSurface('site', '/')}
                      onOpenPricingPage={() => setNavTab('plans')}
                      onOpenUpgrade={(planTier, interval, mode) =>
                        setCheckoutModal({
                          open: true,
                          mode: mode ?? 'checkout',
                          planTier: planTier ?? 'plus',
                          interval: interval ?? 'monthly',
                        })
                      }
                      onOpenKnowledgeHub={() => switchSurface('docs', '/docs')}
                      onOpenSystemStates={() => switchSurface('states')}
                      notifPrefs={notifPrefs}
                      onUpdateNotifPrefs={handleUpdateNotifPrefs}
                      onOpenNotificationInbox={() => setInboxOpen(true)}
                      onTriggerNotificationTest={(kind) => {
                        if (kind === 'retryable_failure') {
                          pushInboxNotification({
                            category: 'sync_offline',
                            priority: 'high',
                            title: 'Queued sync needs manual retry',
                            message: 'One background batch could not confirm delivery. Local drafts remain safe.',
                            deliveryStatus: 'failed_retryable',
                            deliveryNote: 'Tap Retry to re-check delivery',
                          });
                        } else {
                          pushInboxNotification({
                            category: 'reminder',
                            priority: 'normal',
                            title: 'Study viva review checkpoint',
                            message: 'Generic zero-clinical-text study reminder ready in your inbox.',
                            action: {
                              label: 'Open Cases',
                              targetSurface: 'app',
                              targetNavTab: 'cases',
                            },
                          });
                        }
                      }}
                    />
                  </Suspense>
                )}
              </main>

              {/* 5-Tab Mobile Bottom Navigation (Mobile only < md; hidden inside focused Case Workspace) */}
              <nav
                aria-label="Mobile bottom navigation"
                className="md:hidden fixed bottom-0 inset-x-0 z-30 cq-glass-bar border-t border-[#DFE7E7]/85 dark:border-[#263B46]/85 safe-pb"
              >
                <div className="grid grid-cols-5 h-16">
                  {mobileNavItems.map(({ id, targetTab, mobileLabel, Icon }) => {
                    const active = activeMajorGroup === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNavTab(targetTab)}
                        data-testid={`mobile-nav-${id}`}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'text-[#0F6B66] dark:text-[#5EEAD4]'
                            : 'text-[#526571] dark:text-[#A3B4BE]'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 w-9 h-[3px] rounded-full cq-neon-bar"
                          />
                        )}
                        <Icon className="w-5 h-5" aria-hidden="true" />
                        <span>{mobileLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          </div>
        )}

        {/* Illustrated 5-Step Guided Onboarding Tour (Always Optional, Never Blocking) */}
        {tourOpen && (
          <Suspense fallback={null}>
            <OnboardingGuideModal
              open={tourOpen}
              onClose={() => setTourOpen(false)}
              onTrySampleCase={() => openCaseWithHistory(PRIMARY_SYNTHETIC_CASE.id)}
              onStartNewCase={() => void handleCreateCase('long')}
            />
          </Suspense>
        )}

        {/* Cross-Platform PWA Install Guide Modal (iPhone 5-step Safari guide + Android + Desktop) */}
        {installGuideOpen && (
          <Suspense fallback={null}>
            <PwaInstallGuideModal
              isOpen={installGuideOpen}
              platform={pwa.platform}
              canPromptInstall={pwa.canPromptInstall}
              onPromptInstall={() => void pwa.promptInstall()}
              onClose={() => setInstallGuideOpen(false)}
            />
          </Suspense>
        )}

        {/* Mandatory De-Identification Confirmation Modal */}
        <DeIdConfirmModal
          isOpen={Boolean(pendingCopy)}
          actionTitle={pendingCopy?.actionTitle ?? ''}
          textToCopy={pendingCopy?.text ?? ''}
          onCancel={() => setPendingCopy(null)}
          onConfirmCopy={() => void handleConfirmDeIdCopy()}
        />

        {/* Sandbox Plan Checkout, Free Quota Limit & Non-Destructive Cancel Modal */}
        {checkoutModal.open && (
          <Suspense fallback={null}>
            <UpgradeCheckoutModal
              open={checkoutModal.open}
              mode={checkoutModal.mode}
              initialPlanTier={checkoutModal.planTier}
              initialInterval={checkoutModal.interval}
              activeCaseCount={activeLocalCaseCount}
              onClose={() => setCheckoutModal((prev) => ({ ...prev, open: false }))}
              onCompleted={(summary) => {
                pushInboxNotification({
                  category: summary.mode === 'upgraded' ? 'payment_subscription' : 'account',
                  title:
                    summary.mode === 'upgraded'
                      ? `Activated ${summary.planTier.toUpperCase()} (Sandbox ${summary.invoiceNumber ?? ''})`
                      : 'Subscription changed cleanly — drafts preserved',
                  message:
                    summary.mode === 'upgraded'
                      ? 'Cloud allowance updated in sandbox mode. No real debit occurred.'
                      : 'No cases or JSON exports were modified or removed.',
                  dedupeKey: `sub-${summary.mode}-${summary.planTier}`,
                  dedupeWindowMs: 3000,
                });
                showToast(
                  summary.mode === 'upgraded'
                    ? `Activated ${summary.planTier.toUpperCase()} (${summary.invoiceNumber ?? 'Sandbox'})`
                    : 'Updated subscription cleanly without deleting any drafts',
                  'payment_subscription',
                );
              }}
            />
          </Suspense>
        )}

        {/* Universal Command Palette & Shortcuts/Gestures Help Screen */}
        {globalInteractionOverlays}

        {/* CaseQuill Notification Centre Inbox Drawer */}
        <NotificationInboxDrawer
          open={inboxOpen}
          items={[...groupedNotifications.urgentAndHigh, ...groupedNotifications.recentAndStandard]}
          doNotDisturb={notifPrefs.doNotDisturb}
          inQuietHours={inQuietHoursNow}
          onClose={() => setInboxOpen(false)}
          onToggleRead={(id) => {
            setNotifications((prev) => {
              const next = prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n));
              saveNotificationInbox(next);
              return next;
            });
          }}
          onMarkAllRead={() => {
            setNotifications((prev) => {
              const next = prev.map((n) => ({ ...n, read: true }));
              saveNotificationInbox(next);
              return next;
            });
          }}
          onDismissItem={(id) => {
            setNotifications((prev) => {
              const next = prev.filter((n) => n.id !== id);
              saveNotificationInbox(next);
              return next;
            });
          }}
          onClearRead={() => {
            setNotifications((prev) => {
              const next = prev.filter((n) => !n.read);
              saveNotificationInbox(next);
              return next;
            });
          }}
          onToggleDnd={() => {
            handleUpdateNotifPrefs({
              ...notifPrefs,
              doNotDisturb: !notifPrefs.doNotDisturb,
            });
          }}
          onRetryDelivery={(id) => {
            setNotifications((prev) => {
              const next = prev.map((n) =>
                n.id === id
                  ? {
                      ...n,
                      deliveryStatus: 'delivered_in_app' as const,
                      deliveryNote: 'Recovered cleanly after manual retry',
                      read: false,
                    }
                  : n,
              );
              saveNotificationInbox(next);
              return next;
            });
            playInAppNotificationSound('sync_complete', {
              category: 'sync_offline',
              prefs: notifPrefs.sound,
              doNotDisturb: notifPrefs.doNotDisturb,
              inQuietHours: inQuietHoursNow,
            });
            showToast('Delivery check succeeded cleanly', 'success');
          }}
          onAction={(item: NotificationInboxViewItem) => {
            setNotifications((prev) => {
              const next = prev.map((n) => (n.id === item.id ? { ...n, read: true } : n));
              saveNotificationInbox(next);
              return next;
            });
            setInboxOpen(false);
            if (item.action?.targetSurface === 'docs') {
              switchSurface('docs', '/docs');
            } else if (item.action?.targetSurface === 'site') {
              switchSurface('site', '/');
            } else if (item.action?.targetSurface === 'admin') {
              switchSurface('admin');
            } else if (item.action?.targetNavTab) {
              setActiveCaseId(null);
              setNavTab(item.action.targetNavTab);
            }
          }}
          onOpenSettings={() => {
            setInboxOpen(false);
            setActiveCaseId(null);
            setNavTab('account');
          }}
        />

        {/* Accessible Semantic Floating Toast with Safe Undo Action */}
        {toastMeta && (
          <FloatingToastBanner
            message={toastMeta.message}
            category={toastMeta.category}
            onUndo={undoEntry ? runSafeUndo : undefined}
            onDismiss={() => setToastMeta(null)}
          />
        )}
      </div>

      <DepartmentCaseModal
        open={departmentPickerOpen}
        defaultDepartmentSlug={
          activePosting.posting
            ? mapPostingToTemplateDepartmentSlug(activePosting.posting.departmentId)
            : undefined
        }
        onClose={() => setDepartmentPickerOpen(false)}
        onSelectTemplate={(type, templateId) => {
          void handleCreateCase(type, templateId);
        }}
      />

      <ActivePostingModal
        open={postingModalOpen}
        currentPosting={activePosting.posting}
        history={activePosting.history}
        onClose={() => setPostingModalOpen(false)}
        onSave={(input) => {
          const saved = activePosting.savePosting(input);
          showToast(
            saved.timelineMode === 'dated' && saved.durationDays
              ? `Department set to ${saved.postingUnit} (${saved.durationDays} days)`
              : `Department set to ${saved.postingUnit} (Ongoing)`,
          );
        }}
        onArchiveAndClear={() => {
          const entry = activePosting.archiveAndClearPosting();
          showToast(
            entry
              ? `Saved ${entry.postingUnit} (${entry.totalDays} days) to Posting History`
              : 'Posting cleared',
          );
        }}
        onClear={() => {
          activePosting.clearPosting();
          showToast('Cleared default department — choose freely anytime');
        }}
        onRemoveHistoryEntry={(id) => {
          activePosting.removeHistoryEntry(id);
          showToast('Removed entry from Posting History');
        }}
      />

      {/* Dedicated A4 Print Container (hidden on screen, shown on @media print) */}
      {activeRecord && (
        <Suspense fallback={null}>
          <PrintDocument
            record={activeRecord}
            template={activeTemplate ?? getTemplateById(PRIMARY_SYNTHETIC_CASE.templateId)}
            mode={printMode}
          />
        </Suspense>
      )}
    </>
  );
}
