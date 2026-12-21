import React, { useEffect, useState } from 'react';
import { CASEQUILL_TOKENS } from '@casequill/config';
import type { BillingInterval, ConsentPurpose, LocalConsentRecord } from '@casequill/schemas';
import type { PlanTierId } from '@casequill/config';
import type { CaseQuillTheme } from '../hooks/useTheme.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import {
  formatStorageBytes,
  readStorageTelemetry,
  requestPersistentStorage,
  type StorageTelemetry,
} from '../lib/pwa-capabilities.ts';
import {
  inspectNotificationCapabilities,
  requestExplicitNotificationPermission,
  type NotificationCapabilityState,
} from '../lib/notifications.ts';
import {
  getStagingAuthConfig,
  getSupabaseBrowserClient,
  signInWithEmailMagicLink,
  signInWithGoogleOAuth,
  signOutAndRevokeSession,
  summarizeSession,
  type AuthSessionSummary,
} from '../lib/supabase-client.ts';
import {
  getGoogleIntegrationsConfigStatus,
  readAnalyticsConsentPreferences,
  withdrawAndDeleteAllAnalyticsData,
  type AnalyticsConsentPreferences,
} from '../lib/analytics-engine.ts';
import {
  detectLiveDeviceIntelligence,
  requestExplicitCoarseLocation,
  type CoarseLocationResult,
  type DeviceIntelligenceSnapshot,
} from '../lib/device-intelligence.ts';
import {
  Bell,
  BellOff,
  BookOpen,
  CheckCircle2,
  CloudOff,
  Cpu,
  Download,
  HardDrive,
  Keyboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Moon,
  MoonStar,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALL_NOTIFICATION_CATEGORIES,
  detectHapticCapability,
  NotificationCategoryBadge,
  RangeSlider,
  SelectDropdown,
  ToggleSwitch,
  triggerPlatformHaptic,
  type MotionPreferenceMode,
  type NotificationCategory,
} from '@casequill/ui';
import {
  buildDefaultNotificationPrefs,
  getCurrentMinutesSinceMidnight,
  isWithinQuietHours,
  readNotificationPreferences,
  saveNotificationPreferences,
  type NotificationUserPreferences,
} from '../lib/notification-center.ts';
import {
  detectSoundCapabilities,
  playInAppNotificationSound,
  SOUND_LIBRARY,
} from '../lib/sound-engine.ts';
import { useInteractionPreferences } from '../hooks/useInteractionPreferences.ts';

import { AuthStatesView } from './AuthStatesView.tsx';
import { StorageDataCentreView } from './StorageDataCentreView.tsx';
import { AiSettingsView } from './AiSettingsView.tsx';

export interface AccountPrivacyViewProps {
  theme: CaseQuillTheme;
  onChangeTheme: (theme: CaseQuillTheme) => void;
  localCaseCount: number;
  pendingSyncCount: number;
  consentRecords: LocalConsentRecord[];
  onSaveConsent: (purpose: ConsentPurpose, decision: 'granted' | 'denied' | 'withdrawn') => void;
  onDownloadLocalBackup: () => void;
  onClearAllLocalData: () => void;
  onCasesMutated?: () => Promise<void> | void;
  onNotify?: (message: string, category?: NotificationCategory) => void;
  onOpenInstallGuide?: () => void;
  onOpenAdmin?: () => void;
  onOpenPublicSite?: () => void;
  onOpenPricingPage?: () => void;
  onOpenUpgrade?: (
    planTier?: PlanTierId,
    interval?: BillingInterval,
    mode?: 'checkout' | 'manage_subscription',
  ) => void;
  onOpenKnowledgeHub?: () => void;
  onOpenSystemStates?: () => void;
  onOpenShortcutsGuide?: () => void;
  onReplaySplash?: () => void;
  notifPrefs?: NotificationUserPreferences;
  onUpdateNotifPrefs?: (next: NotificationUserPreferences) => void;
  onOpenNotificationInbox?: () => void;
  onTriggerNotificationTest?: (kind: 'success' | 'retryable_failure') => void;
}

const CONSENT_ITEMS: Array<{
  purpose: ConsentPurpose;
  title: string;
  description: string;
  lockedDisabledReason?: string;
}> = [
  {
    purpose: 'public_analytics',
    title: 'Optional Public Website Analytics (GA4 / GTM — Public Site Only)',
    description:
      'Optional aggregated visits, landing pages, and browser stats on the Public Website & Knowledge Hub only. Controlled by Google Consent Mode v2 (default denied). NEVER loads inside your private clinical workspace or Admin.',
  },
  {
    purpose: 'analytics',
    title: 'Optional First-Party Clinical App Telemetry (Allowlisted Only)',
    description:
      'Allowlisted non-PII product events only (template type counts, PWA install health, Web Vitals). Hard-scrubbed to strip any clinical text, case IDs, or identifiers. Declining does not limit any manual feature.',
  },
  {
    purpose: 'notifications',
    title: 'Optional study/sync reminders',
    description:
      'Generic, zero-clinical-text browser reminders when explicitly enabled below. Never includes patient or case details.',
  },
  {
    purpose: 'ai',
    title: 'Optional AI wording assistance (Locked — Gate 0)',
    description:
      'Disabled across the MVP. No case text is ever sent to Gemini or any external AI provider.',
    lockedDisabledReason: 'Locked off until legal, zero-training provider terms, and evaluation gates pass.',
  },
  {
    purpose: 'sharing',
    title: 'Explicit snapshot sharing (Locked — V1)',
    description:
      'Faculty/supervisors can never browse your private notes. Snapshot sharing is disabled in this local prototype.',
    lockedDisabledReason: 'Deferred to a later release after authenticated workspace launch.',
  },
];

export const AccountPrivacyView: React.FC<AccountPrivacyViewProps> = ({
  theme,
  onChangeTheme,
  localCaseCount,
  pendingSyncCount,
  consentRecords,
  onSaveConsent,
  onDownloadLocalBackup,
  onClearAllLocalData,
  onCasesMutated,
  onNotify,
  onOpenInstallGuide,
  onOpenAdmin,
  onOpenPublicSite,
  onOpenPricingPage,
  onOpenUpgrade,
  onOpenKnowledgeHub,
  onOpenSystemStates,
  onOpenShortcutsGuide,
  onReplaySplash,
  notifPrefs: externalNotifPrefs,
  onUpdateNotifPrefs,
  onOpenNotificationInbox,
  onTriggerNotificationTest,
}) => {
  const { canPromptInstall, isInstalled, isIos, platform, promptInstall } = usePWAInstall();
  const {
    caps: interactionCaps,
    prefs: interactionPrefs,
    updatePrefs: updateInteractionPrefs,
    resetHints: resetInteractionHints,
  } = useInteractionPreferences();
  const [settingsTab, setSettingsTab] = useState<'basics' | 'alerts' | 'privacy' | 'advanced'>('basics');
  const [confirmClear, setConfirmClear] = useState(false);
  const stagingConfig = getStagingAuthConfig();
  const [authSession, setAuthSession] = useState<AuthSessionSummary | null>(null);
  const [magicEmail, setMagicEmail] = useState('');
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Stage 9B & Stage 16: Storage telemetry, notification preferences & synthesized Web Audio engine
  const [storageInfo, setStorageInfo] = useState<StorageTelemetry | null>(null);
  const [storageStatusMsg, setStorageStatusMsg] = useState<string | null>(null);
  const [notifInfo, setNotifInfo] = useState<NotificationCapabilityState>(() =>
    inspectNotificationCapabilities(),
  );
  const [notifStatusMsg, setNotifStatusMsg] = useState<string | null>(null);
  const [localNotifPrefs, setLocalNotifPrefs] = useState<NotificationUserPreferences>(() =>
    externalNotifPrefs ?? readNotificationPreferences(),
  );
  const [soundPreviewStatus, setSoundPreviewStatus] = useState<string | null>(null);
  const soundCap = detectSoundCapabilities();

  const activeNotifPrefs = externalNotifPrefs ?? localNotifPrefs;
  const commitNotifPrefs = (updater: (prev: NotificationUserPreferences) => NotificationUserPreferences) => {
    const next = updater(activeNotifPrefs ?? buildDefaultNotificationPrefs());
    if (onUpdateNotifPrefs) {
      onUpdateNotifPrefs(next);
    } else {
      saveNotificationPreferences(next);
      setLocalNotifPrefs(next);
    }
  };
  const inQuietNow = isWithinQuietHours(
    getCurrentMinutesSinceMidnight(),
    activeNotifPrefs.quietHours,
  );

  // Stage 12: Live Device & Browser Intelligence, Consent Mode v2 & Explicit Coarse Location
  const [deviceSnapshot, setDeviceSnapshot] = useState<DeviceIntelligenceSnapshot | null>(null);
  const [analyticsPrefs, setAnalyticsPrefs] = useState<AnalyticsConsentPreferences>(() =>
    readAnalyticsConsentPreferences(),
  );
  const [analyticsMsg, setAnalyticsMsg] = useState<string | null>(null);
  const [locationResult, setLocationResult] = useState<CoarseLocationResult | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const googleStatus = getGoogleIntegrationsConfigStatus();
  const hapticCap = detectHapticCapability();
  const [hapticTestNote, setHapticTestNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void detectLiveDeviceIntelligence().then((snap) => {
      if (active) setDeviceSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setAnalyticsPrefs(readAnalyticsConsentPreferences());
  }, [consentRecords]);

  useEffect(() => {
    let active = true;
    void readStorageTelemetry().then((telemetry) => {
      if (active) setStorageInfo(telemetry);
    });
    return () => {
      active = false;
    };
  }, [localCaseCount]);

  useEffect(() => {
    setNotifInfo(inspectNotificationCapabilities());
  }, [isIos, isInstalled]);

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

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthFeedback(null);
    const { error } = await signInWithGoogleOAuth();
    if (error) setAuthFeedback(error);
    setAuthBusy(false);
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthFeedback(null);
    const { error } = await signInWithEmailMagicLink(magicEmail);
    setAuthFeedback(
      error ?? 'Magic link requested. Open the link from your email on this device to continue.',
    );
    setAuthBusy(false);
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    const { error } = await signOutAndRevokeSession();
    setAuthFeedback(
      error ?? 'Signed out of cloud session. Local browser drafts remain untouched until you clear them below.',
    );
    setAuthSession(null);
    setAuthBusy(false);
  };

  const handleRequestPersistence = async () => {
    const result = await requestPersistentStorage();
    const updated = await readStorageTelemetry();
    setStorageInfo(updated);
    setStorageStatusMsg(
      result.granted
        ? 'Persistent storage protection granted by this browser.'
        : 'Browser kept best-effort storage. Export JSON backups regularly or install to Home Screen.',
    );
  };

  const handleEnableNotifications = async () => {
    const res = await requestExplicitNotificationPermission();
    setNotifInfo(inspectNotificationCapabilities());
    if (res.permission === 'granted') {
      onSaveConsent('notifications', 'granted');
      setNotifStatusMsg(
        'Browser permission granted for generic zero-clinical-text reminders. Server push remains inactive until VAPID staging keys are configured.',
      );
    } else if (res.error) {
      setNotifStatusMsg(res.error);
    } else if (res.permission === 'denied') {
      setNotifStatusMsg(
        'Notification permission is blocked in browser settings. All offline drafting works normally without notifications.',
      );
    } else {
      setNotifStatusMsg('Notification prompt dismissed. You can enable it later anytime.');
    }
  };

  const getConsentDecision = (purpose: ConsentPurpose): 'granted' | 'denied' | 'withdrawn' => {
    const found = consentRecords.find((r) => r.purpose === purpose);
    if (found) return found.decision;
    if (purpose === 'public_analytics') return analyticsPrefs.public_analytics;
    if (purpose === 'analytics') return analyticsPrefs.product_telemetry;
    return 'denied';
  };

  const handleWithdrawAndDeleteAnalytics = () => {
    const nextPrefs = withdrawAndDeleteAllAnalyticsData('clinical');
    setAnalyticsPrefs(nextPrefs);
    onSaveConsent('public_analytics', 'withdrawn');
    onSaveConsent('analytics', 'withdrawn');
    setAnalyticsMsg(
      'Withdrew optional analytics consent, updated Google Consent Mode v2 to denied, and deleted local analytics history.',
    );
  };

  const handleExplicitLocationCheck = async () => {
    setLocationBusy(true);
    const result = await requestExplicitCoarseLocation();
    setLocationResult(result);
    setLocationBusy(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-0.5 flex-1 min-w-0">
          <h1 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Settings
          </h1>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Everything saved locally by default — advanced options tucked neatly into categories.
          </p>
        </div>

        {/* Compact Parent Category Tabs */}
        <div
          role="tablist"
          aria-label="Settings categories"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F4] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] overflow-x-auto cq-scroller-x shrink-0"
        >
          {(
            [
              { id: 'basics', label: 'Basics' },
              { id: 'alerts', label: 'Alerts' },
              { id: 'privacy', label: 'Privacy & Backup' },
              { id: 'advanced', label: 'Advanced' },
            ] as const
          ).map((tab) => {
            const active = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`settings-tab-${tab.id}`}
                onClick={() => setSettingsTab(tab.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1A2F3A] text-[#0F6B66] dark:text-[#72C8C0] shadow-xs'
                    : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Staging Cloud Account & Sync Readiness (Always Visible in Basics) */}
      {settingsTab === 'basics' && (
      <section
        aria-label="Account and cloud sync"
        data-testid="staging-auth-card"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-[220px]">
            <CloudOff
              className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 flex-1 min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Cloud Account &amp; Multi-Device Sync
              </h2>
              {authSession ? (
                <p className="text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]">
                  Signed in as{' '}
                  <span className="font-mono-code font-semibold">{authSession.emailMasked}</span>.
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                  Sign in with Google OAuth or an Email Magic Link to sync private drafts across
                  devices and unlock cloud backup plans.
                </p>
              )}
            </div>
          </div>
          {onOpenPricingPage && (
            <button
              type="button"
              onClick={onOpenPricingPage}
              data-testid="account-view-plans-btn"
              className="cq-press min-h-[38px] px-3.5 rounded-xl border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 bg-[#E6F3F1] dark:bg-[#084E4A]/45 text-xs font-semibold text-[#084E4A] dark:text-[#D2F2EE] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All Plans
            </button>
          )}
        </div>

        {stagingConfig.reasonIfBlocked && !authSession && (
          <p className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/45 border border-[#C98A2B]/40 px-3.5 py-2.5 text-xs text-[#6B4208] dark:text-[#FFF4DF] leading-relaxed">
            {stagingConfig.reasonIfBlocked}
          </p>
        )}

        {authSession ? (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleSignOut()}
              data-testid="staging-sign-out-btn"
              className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-1">
            <div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignIn()}
                data-testid="staging-google-signin-btn"
                className="cq-press min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
            <form onSubmit={(e) => void handleMagicLinkSubmit(e)} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="staging-magic-email" className="sr-only">
                Email address for magic link sign-in
              </label>
              <input
                id="staging-magic-email"
                type="email"
                value={magicEmail}
                onChange={(e) => setMagicEmail(e.target.value)}
                placeholder="you@medicalcollege.edu.in"
                className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm text-[#172B36] dark:text-[#E2ECEF]"
              />
              <button
                type="submit"
                disabled={authBusy}
                data-testid="staging-magic-link-btn"
                className="cq-press min-h-[44px] px-4 rounded-[10px] border border-[#0F6B66] dark:border-[#72C8C0] text-sm font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>Send Magic Link</span>
              </button>
            </form>
          </div>
        )}

        {authFeedback && (
          <p role="status" className="text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0]">
            {authFeedback}
          </p>
        )}
      </section>
      )}

      {/* Display Theme Switcher */}
      {settingsTab === 'basics' && (
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Surface Theme
          </h2>
          <span className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">
            Applies instantly across every screen, case sheet, and desk
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                key: 'ward' as const,
                label: 'Ward Bright',
                desc: 'Crisp high-legibility clinical surface',
                Icon: Sun,
                swatchClass:
                  'bg-[#F7F9F8] border-[#CFE0DF]',
                swatchContent: (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 h-full">
                    <div className="space-y-1 flex-1">
                      <div className="h-1.5 w-3/4 rounded-full bg-[#0F6B66]" />
                      <div className="h-1 w-full rounded-full bg-[#CBD9DB]" />
                      <div className="h-1 w-1/2 rounded-full bg-[#DCE6E8]" />
                    </div>
                    <div className="w-5 h-5 rounded-md bg-[#E6F3F1] border border-[#0F6B66]/25 shrink-0" />
                  </div>
                ),
              },
              {
                key: 'paper' as const,
                label: 'Study Paper',
                desc: 'Handmade khadi & Rx pad feel with serif ink for reading & viva prep',
                Icon: BookOpen,
                swatchClass:
                  'cq-paper-swatch-preview border-[#C2AE8B]',
                swatchContent: (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 h-full">
                    <div className="space-y-1 flex-1">
                      <div className="h-1.5 w-4/5 rounded-sm bg-[#19594D]" />
                      <div className="h-[1px] w-full bg-[#BFA984]" />
                      <div className="h-1 w-2/3 rounded-sm bg-[#6E5D46]/60" />
                      <div className="h-[1px] w-full bg-[#BFA984]/80" />
                    </div>
                    <span
                      aria-hidden="true"
                      className="text-base font-bold leading-none text-[#8F3D2E] shrink-0"
                      style={{ fontFamily: "'Lora', Georgia, serif" }}
                    >
                      ℞
                    </span>
                  </div>
                ),
              },
              {
                key: 'dark' as const,
                label: 'Night Ward Dark',
                desc: 'Low-glare dark mode for night duties',
                Icon: Moon,
                swatchClass:
                  'bg-[#0B171D] border-[#263B46]',
                swatchContent: (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 h-full">
                    <div className="space-y-1 flex-1">
                      <div className="h-1.5 w-3/4 rounded-full bg-[#72C8C0]" />
                      <div className="h-1 w-full rounded-full bg-[#263B46]" />
                      <div className="h-1 w-1/2 rounded-full bg-[#1C2F39]" />
                    </div>
                    <div className="w-5 h-5 rounded-md bg-[#112028] border border-[#72C8C0]/35 shrink-0" />
                  </div>
                ),
              },
            ] as const
          ).map(({ key, label, desc, Icon, swatchClass, swatchContent }) => {
            const active = theme === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeTheme(key)}
                data-testid={`theme-btn-${key}`}
                className={`cq-press min-h-[112px] p-3 rounded-xl border text-left transition-all flex flex-col gap-2.5 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E4F6FA] dark:from-[#0C4646]/75 dark:to-[#0E3A4F]/70 border-[#0EA5A0] dark:border-[#2DD4BF] shadow-[0_4px_16px_-4px_rgba(14,165,160,0.38)]'
                    : 'bg-[#F7F9F8]/85 dark:bg-[#0B171D]/85 border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]/65 dark:hover:border-[#2DD4BF]/65'
                }`}
              >
                <div className={`w-full h-11 rounded-lg border overflow-hidden ${swatchClass}`}>
                  {swatchContent}
                </div>
                <div className="flex items-start gap-2.5 w-full min-w-0">
                  <Icon
                    className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                      {label}
                    </div>
                    <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">
                      {desc}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
      )}

      {/* Cross-Platform PWA Installation & iPhone/Android Readiness (Stage 9B) */}
      {settingsTab === 'basics' && (
      <section
        aria-label="Cross-platform PWA installation"
        data-testid="pwa-install-card"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5"
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3 flex-1 min-w-[240px]">
            <Smartphone
              className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 flex-1 min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Install App (iPhone, iPad, Android &amp; Desktop)
              </h2>
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
                {isInstalled
                  ? 'Running in installed standalone mode with offline IndexedDB drafting.'
                  : isIos
                    ? 'On iPhone/iPad Safari, add CaseQuill to your Home Screen for full-screen offline capture and standalone local storage.'
                    : 'Install CaseQuill for fast app-style launch, bedside offline capture, and keyboard shortcuts.'}
              </p>
              <p className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
                Detected surface: {platform.replace(/_/g, ' ')} • Mode: {isInstalled ? 'Standalone PWA' : 'Browser tab'} • Sync trigger: Foreground + reconnect (iOS-safe)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23856D] dark:text-[#7DD7BB]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Installed
              </span>
            ) : canPromptInstall ? (
              <button
                type="button"
                onClick={() => void promptInstall()}
                data-testid="account-install-pwa-btn"
                className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold"
              >
                Install CaseQuill
              </button>
            ) : null}
            {onOpenInstallGuide && (
              <button
                type="button"
                onClick={onOpenInstallGuide}
                data-testid="open-pwa-guide-btn"
                className="min-h-[44px] px-3.5 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
              >
                {isIos ? 'iPhone Add to Home Screen Guide' : 'Install Guide'}
              </button>
            )}
          </div>
        </div>
      </section>
      )}

      {/* Smart Notifications, Quiet Hours & Web Audio Sound Controls (Zero Clinical Text) */}
      {settingsTab === 'alerts' && (
      <section
        aria-label="Notifications, quiet hours, and sound preferences"
        data-testid="notifications-capability-card"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3 flex-1 min-w-[240px]">
            <Bell className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 flex-1 min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Smart Notifications, Quiet Hours &amp; Sound Library
              </h2>
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                {notifInfo.reasonIfUnavailable ??
                  'Optional generic reminders can be enabled below. Browser Web Push remains disabled by default.'}
              </p>
              <p className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
                Permission: {notifInfo.permission} • Web Push backend: {notifInfo.pushBackendConfigured ? 'Configured' : 'Not configured'} • App Badge API: {notifInfo.supportsAppBadge ? 'Supported' : 'Unsupported'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenNotificationInbox && (
              <button
                type="button"
                onClick={onOpenNotificationInbox}
                data-testid="account-open-inbox-btn"
                className="cq-press cq-tab-active min-h-[40px] px-3.5 rounded-[10px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Notification Centre</span>
              </button>
            )}
            {notifInfo.supported && !notifInfo.requiresIosHomeScreenInstall && notifInfo.permission === 'default' && (
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                data-testid="enable-notifications-btn"
                className="min-h-[40px] px-3.5 rounded-[10px] border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
              >
                Enable generic reminders
              </button>
            )}
          </div>
        </div>

        <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] bg-[#F7F9F8] dark:bg-[#0B171D] rounded-lg px-3 py-2 border border-[#DFE7E7] dark:border-[#263B46]">
          Privacy boundary: Notifications only carry generic text such as “CaseQuill sync complete”. Clinical notes, patient details, case refs (CQ-*), and diagnoses are strictly stripped and never transmitted.
        </p>

        {notifStatusMsg && (
          <p role="status" className="text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0]">
            {notifStatusMsg}
          </p>
        )}

        {/* In-App Alerts, DND & Quiet Hours */}
        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {activeNotifPrefs.doNotDisturb ? (
                <BellOff className="w-4 h-4 text-[#7A4B06] dark:text-[#FDE68A]" aria-hidden="true" />
              ) : (
                <MoonStar className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              )}
              <span>Delivery &amp; Quiet Hours Schedule</span>
            </div>
            {inQuietNow && (
              <span className="text-[11px] font-semibold text-[#7A4B06] dark:text-[#FDE68A]">
                Quiet window currently active
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <ToggleSwitch
              label="Show floating in-app toast banners"
              description="Displays brief accessible notifications for saves, exports, sync updates, and error recovery."
              checked={activeNotifPrefs.inAppToastsEnabled}
              onChange={(checked) =>
                commitNotifPrefs((p) => ({ ...p, inAppToastsEnabled: checked }))
              }
              testId="notif-toggle-toasts"
            />

            <ToggleSwitch
              label="Do Not Disturb (Pause popups & chimes)"
              description="Silences in-app tones and non-urgent banners while still logging updates safely to your Inbox."
              checked={activeNotifPrefs.doNotDisturb}
              onChange={(checked) =>
                commitNotifPrefs((p) => ({ ...p, doNotDisturb: checked }))
              }
              testId="notif-toggle-dnd"
            />

            <ToggleSwitch
              label="Schedule Quiet Hours (Overnight ward-safe window)"
              description="Automatically mutes non-urgent chimes during rest or duty hours."
              checked={activeNotifPrefs.quietHours.enabled}
              onChange={(checked) =>
                commitNotifPrefs((p) => ({
                  ...p,
                  quietHours: { ...p.quietHours, enabled: checked },
                }))
              }
              testId="notif-toggle-quiet-hours"
            />

            {activeNotifPrefs.quietHours.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    Quiet Hours Start
                  </span>
                  <input
                    type="time"
                    value={activeNotifPrefs.quietHours.startHHMM}
                    data-testid="notif-quiet-start"
                    onChange={(e) =>
                      commitNotifPrefs((p) => ({
                        ...p,
                        quietHours: { ...p.quietHours, startHHMM: e.target.value || '22:00' },
                      }))
                    }
                    className="min-h-[40px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    Quiet Hours End
                  </span>
                  <input
                    type="time"
                    value={activeNotifPrefs.quietHours.endHHMM}
                    data-testid="notif-quiet-end"
                    onChange={(e) =>
                      commitNotifPrefs((p) => ({
                        ...p,
                        quietHours: { ...p.quietHours, endHHMM: e.target.value || '07:00' },
                      }))
                    }
                    className="min-h-[40px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF]"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Web Audio Sound Library, Volume Slider & Per-Category Sound Matrix */}
        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeNotifPrefs.sound.masterMuted ? (
                <VolumeX className="w-4 h-4 text-[#7A4B06] dark:text-[#FDE68A]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              )}
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Subtle In-App Sound Library
              </h3>
            </div>
            <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
              {soundCap.supported ? 'Web Audio Synthesized' : 'Audio unavailable'}
            </span>
          </div>

          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {soundCap.osPushSoundNote} Routine typing and background autosave are always silent.
          </p>

          <div className="space-y-3">
            <ToggleSwitch
              label="Enable subtle in-app notification tones"
              description="Plays soft harmonic cues only on meaningful milestones (sync complete, errors, exports)."
              checked={activeNotifPrefs.sound.soundsEnabled}
              onChange={(checked) =>
                commitNotifPrefs((p) => ({
                  ...p,
                  sound: { ...p.sound, soundsEnabled: checked },
                }))
              }
              testId="sound-toggle-enabled"
            />

            <ToggleSwitch
              label="Master Mute"
              description="Immediately silence all in-app sounds without resetting your category choices."
              checked={activeNotifPrefs.sound.masterMuted}
              onChange={(checked) =>
                commitNotifPrefs((p) => ({
                  ...p,
                  sound: { ...p.sound, masterMuted: checked },
                }))
              }
              testId="sound-toggle-mute"
            />

            <RangeSlider
              label="In-App Tone Volume"
              value={Math.round(activeNotifPrefs.sound.volume * 100)}
              min={0}
              max={100}
              step={5}
              unit="%"
              milestones={[0, 25, 50, 75, 100]}
              onChange={(pct) =>
                commitNotifPrefs((p) => ({
                  ...p,
                  sound: { ...p.sound, volume: Number((pct / 100).toFixed(2)) },
                }))
              }
              testId="sound-volume-slider"
            />
          </div>

          {/* 6 Cue Library Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {Object.values(SOUND_LIBRARY).map((cue) => (
              <div
                key={cue.key}
                className="rounded-lg bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {cue.label}
                  </div>
                  <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                    {cue.description}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`preview-sound-${cue.key}`}
                  onClick={() => {
                    const res = playInAppNotificationSound(cue.key, {
                      category: 'success',
                      prefs: activeNotifPrefs.sound,
                      doNotDisturb: activeNotifPrefs.doNotDisturb,
                      inQuietHours: inQuietNow,
                      isPreview: true,
                    });
                    setSoundPreviewStatus(
                      res.played
                        ? `Played "${cue.label}" preview tone cleanly.`
                        : res.reason === 'master_muted' || res.reason === 'sound_disabled'
                          ? `Sound paused (${res.reason.replace(/_/g, ' ')}) — unmute or raise volume above 0% to hear preview.`
                          : `Preview logged (${res.reason.replace(/_/g, ' ')}).`,
                    );
                  }}
                  className="cq-press min-h-[34px] px-2.5 rounded-lg border border-[#0F6B66]/40 dark:border-[#72C8C0]/40 text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Play className="w-3 h-3" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>
            ))}
          </div>

          {soundPreviewStatus && (
            <p
              role="status"
              data-testid="sound-preview-status"
              className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
            >
              {soundPreviewStatus}
            </p>
          )}

          {/* Category Preferences & Per-Category Sound Matrix */}
          <div className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Notification Categories (12 Types) &amp; Sound Chimes
              </div>
              {onTriggerNotificationTest && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTriggerNotificationTest('success')}
                    data-testid="account-sample-notif-btn"
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
                  >
                    Send Sample Alert
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerNotificationTest('retryable_failure')}
                    data-testid="account-sample-retry-btn"
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#C98A2B]/40 bg-[#FFF4DF] dark:bg-[#4D2E04] text-[11px] font-semibold text-[#7A4B06] dark:text-[#FDE68A] cursor-pointer"
                  >
                    Test Retry Recovery
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ALL_NOTIFICATION_CATEGORIES.map((cat: NotificationCategory) => {
                const enabled = activeNotifPrefs.enabledCategories[cat];
                const soundOn = !activeNotifPrefs.sound.disabledCategories.includes(cat);
                return (
                  <div
                    key={cat}
                    className="rounded-lg bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <NotificationCategoryBadge category={cat} compact />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-pressed={soundOn}
                        data-testid={`cat-sound-${cat}`}
                        onClick={() =>
                          commitNotifPrefs((p) => {
                            const disabled = p.sound.disabledCategories.includes(cat)
                              ? p.sound.disabledCategories.filter((c) => c !== cat)
                              : [...p.sound.disabledCategories, cat];
                            return { ...p, sound: { ...p.sound, disabledCategories: disabled } };
                          })
                        }
                        className={`min-h-[30px] px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                          soundOn
                            ? 'border-[#0F6B66]/35 bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                            : 'border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                        }`}
                      >
                        {soundOn ? 'Chime On' : 'Chime Off'}
                      </button>
                      <button
                        type="button"
                        aria-pressed={enabled}
                        data-testid={`cat-enabled-${cat}`}
                        onClick={() =>
                          commitNotifPrefs((p) => ({
                            ...p,
                            enabledCategories: {
                              ...p.enabledCategories,
                              [cat]: !enabled,
                            },
                          }))
                        }
                        className={`min-h-[30px] px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                          enabled
                            ? 'border-[#166534]/30 bg-[#E6F4EA] dark:bg-[#103324] text-[#14532D] dark:text-[#86EFAC]'
                            : 'border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Muted'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Granular Purpose-Specific Consent Controls (Un-ticked by default, revocable) */}
      {settingsTab === 'privacy' && (
      <section
        aria-label="Granular consent controls"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Purpose-Specific Consent Preferences (Notice v1.0-draft)
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5">
              All optional consents default to off and are never bundled. Declining or withdrawing
              consent never blocks manual clinical notes or free export.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
          {CONSENT_ITEMS.map((item) => {
            const decision = getConsentDecision(item.purpose);
            const isGranted = decision === 'granted';
            const isLocked = Boolean(item.lockedDisabledReason);

            return (
              <div
                key={item.purpose}
                data-testid={`consent-row-${item.purpose}`}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {item.description}
                  </p>
                  {item.lockedDisabledReason ? (
                    <p className="text-[11px] font-medium text-[#6B4208] dark:text-[#F0B865]">
                      {item.lockedDisabledReason}
                    </p>
                  ) : (
                    <p className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
                      Status: {decision}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {isLocked ? (
                    <span className="inline-block px-3 py-1.5 rounded-lg bg-[#EEF3F4] dark:bg-[#182A33] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                      Disabled
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isGranted}
                      data-testid={`consent-toggle-${item.purpose}`}
                      onClick={() =>
                        onSaveConsent(item.purpose, isGranted ? 'withdrawn' : 'granted')
                      }
                      className={`min-h-[44px] px-4 rounded-[10px] border text-xs font-semibold transition-colors ${
                        isGranted
                          ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                          : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46]'
                      }`}
                    >
                      {isGranted ? 'Granted (Withdraw)' : 'Not granted (Allow)'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Google Consent Mode v2 Transparency & One-Click Withdrawal / Deletion */}
        <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs flex-1 min-w-0">
            <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
              Google Consent Mode v2 &amp; Local Analytics Deletion
            </div>
            <p className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
              analytics_storage: {googleStatus.consentModeState.analytics_storage} • ad_storage: permanently denied • AI Gate 0: locked off
            </p>
            <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
              Analytics consent never enables AI processing and never tracks clinical notes. You can withdraw consent and delete local analytics records anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={handleWithdrawAndDeleteAnalytics}
            data-testid="withdraw-delete-analytics-btn"
            className="min-h-[40px] px-3.5 rounded-lg border border-[#B64A42]/40 text-xs font-semibold text-[#7A2822] dark:text-[#F29D96] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/30 shrink-0"
          >
            Withdraw &amp; Delete Analytics
          </button>
        </div>

        {analyticsMsg && (
          <p role="status" className="text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0]">
            {analyticsMsg}
          </p>
        )}
      </section>
      )}

      {/* Stage 12: Live Device, Browser Compatibility & Explicit One-Shot Location Check */}
      {settingsTab === 'advanced' && (
      <section
        aria-label="Device and browser compatibility self-check"
        data-testid="device-intelligence-card"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
            <Cpu className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Browser &amp; Device Compatibility Check (Zero Fingerprinting)
              </h2>
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Detected locally using standard feature detection and compatible Client Hints so CaseQuill activates safe fallbacks on every phone, tablet, or desktop.
              </p>
            </div>
          </div>
          {deviceSnapshot && (
            <span
              data-testid="device-compat-score"
              className="px-3 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/50 text-xs font-bold text-[#084E4A] dark:text-[#72C8C0] tabular-nums"
            >
              Compatibility: {deviceSnapshot.compatibilityScore}/100
            </span>
          )}
        </div>

        {deviceSnapshot && (
          <>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Browser &amp; Engine</dt>
                <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  {deviceSnapshot.identity.browserName} {deviceSnapshot.identity.browserVersion} ({deviceSnapshot.identity.engine})
                </dd>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">OS &amp; Device Category</dt>
                <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  {deviceSnapshot.identity.osName} ({deviceSnapshot.identity.deviceCategory})
                </dd>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Viewport, Orientation &amp; DPR</dt>
                <dd className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  {deviceSnapshot.display.viewportWidth}×{deviceSnapshot.display.viewportHeight} ({deviceSnapshot.display.orientation}, {deviceSnapshot.display.pixelDensity}x)
                </dd>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Input &amp; Offline APIs</dt>
                <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  {deviceSnapshot.input.hasTouch ? 'Touch' : 'Pointer'} • SW: {deviceSnapshot.capabilities.serviceWorker ? 'Yes' : 'No'} • IDB: {deviceSnapshot.capabilities.indexedDb ? 'Yes' : 'No'}
                </dd>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Network &amp; Timezone</dt>
                <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  {deviceSnapshot.network.online ? 'Online' : 'Offline'} ({deviceSnapshot.network.effectiveType}) • {deviceSnapshot.timezone}
                </dd>
              </div>
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3">
                <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Clipboard / Share / WakeLock</dt>
                <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
                  Clip: {deviceSnapshot.capabilities.clipboardApi ? 'Yes' : 'Fallback'} • Share: {deviceSnapshot.capabilities.webShareApi ? 'Yes' : 'Fallback'}
                </dd>
              </div>
            </dl>

            {deviceSnapshot.unsupportedFeatures.length > 0 && (
              <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1.5">
                <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                  Active Browser Fallbacks ({deviceSnapshot.unsupportedFeatures.length})
                </div>
                <ul className="space-y-1 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  {deviceSnapshot.unsupportedFeatures.slice(0, 4).map((fb) => (
                    <li key={fb.featureId}>
                      <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">{fb.featureName}:</span>{' '}
                      {fb.fallbackStrategy}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* Optional Explicit One-Shot Coarse Location Check (Never automatic or background) */}
        <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs flex-1 min-w-0">
            <MapPin className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 flex-1 min-w-0">
              <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                Optional Location Permission Check (Explicit User Tap Only)
              </div>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                CaseQuill never tracks background or continuous GPS. Tap only if you want a one-shot coarse (~11 km) locality check to verify regional timezone alignment locally. Exact coordinates are discarded and never sent to analytics.
              </p>
              {locationResult && (
                <p role="status" className="text-[11px] font-medium text-[#0F6B66] dark:text-[#72C8C0] pt-1">
                  {locationResult.coarseCoordinates ? `${locationResult.coarseCoordinates} • ` : ''}
                  {locationResult.note}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={locationBusy}
            onClick={() => void handleExplicitLocationCheck()}
            data-testid="explicit-location-check-btn"
            className="min-h-[40px] px-3.5 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] shrink-0"
          >
            {locationBusy ? 'Checking…' : 'Check Coarse Locality'}
          </button>
        </div>
      </section>
      )}

      {/* AI & Sync Feature Flag Transparency */}
      {settingsTab === 'advanced' && (
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Feature Gates &amp; Privacy Boundaries
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
          All AI features, remote snapshot sharing, and billing remain locked off (Gate 0) until
          required legal, security, and clinician review gates are signed off.
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {Object.entries(CASEQUILL_TOKENS.featureFlags).map(([flag, enabled]) => (
            <div
              key={flag}
              className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex items-center justify-between gap-2"
            >
              <dt className="font-mono-code text-[#172B36] dark:text-[#E2ECEF]">{flag}</dt>
              <dd className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
                {enabled ? 'Enabled' : 'Disabled'}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      )}

      {/* Stage 18 & 19: Storage, Backup, Trash Recovery & Dynamic Subscription Centre */}
      {settingsTab === 'privacy' && (
      <StorageDataCentreView
        localCaseCount={localCaseCount}
        pendingSyncCount={pendingSyncCount}
        onCasesMutated={onCasesMutated ?? (() => {})}
        onOpenUpgrade={onOpenUpgrade}
        onOpenPricingPage={onOpenPricingPage}
        onNotify={(msg, cat) =>
          onNotify?.(
            msg,
            cat === 'sync'
              ? 'sync_offline'
              : cat === 'info'
                ? 'information'
                : (cat ?? 'success'),
          )
        }
      />
      )}

      {/* Local Data Backup, Storage Persistence Telemetry & Shared-Device Wipe */}
      {settingsTab === 'privacy' && (
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Your Local Storage ({localCaseCount} draft{localCaseCount === 1 ? '' : 's'} •{' '}
              {pendingSyncCount} queued local op{pendingSyncCount === 1 ? '' : 's'})
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
            Browser IndexedDB storage is <span className="font-semibold">not a medical archive or guaranteed backup</span> and may be evicted if browser data is cleared (especially in un-installed mobile Safari tabs). Export your drafts anytime for free in JSON format, or wipe local browser data when using a shared device.
          </p>

          {storageInfo && (
            <div
              data-testid="storage-telemetry-panel"
              className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5 flex-1 min-w-[200px]">
                <div className="font-mono-code text-[#172B36] dark:text-[#E2ECEF]">
                  Estimated usage: {formatStorageBytes(storageInfo.usageBytes)} / {formatStorageBytes(storageInfo.quotaBytes)}
                </div>
                <div className="text-[#526571] dark:text-[#A3B4BE]">
                  Persistence status:{' '}
                  <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {storageInfo.persisted === true
                      ? 'Persistent (eviction-resistant)'
                      : storageInfo.persisted === false
                        ? 'Best-effort (may clear under storage pressure)'
                        : 'Browser did not report persistence status'}
                  </span>
                </div>
              </div>
              {storageInfo.persisted !== true && (
                <button
                  type="button"
                  onClick={() => void handleRequestPersistence()}
                  data-testid="request-persistent-storage-btn"
                  className="min-h-[40px] px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
                >
                  Request persistent storage
                </button>
              )}
            </div>
          )}

          {storageStatusMsg && (
            <p role="status" className="text-xs font-medium text-[#0F6B66] dark:text-[#72C8C0]">
              {storageStatusMsg}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onDownloadLocalBackup}
            data-testid="export-local-json-btn"
            className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-2 hover:border-[#0F6B66]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export local data (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear((prev) => !prev)}
            data-testid="clear-local-data-btn"
            className="min-h-[44px] px-4 rounded-[10px] border border-[#B64A42]/40 text-sm font-semibold text-[#7A2822] dark:text-[#F29D96] inline-flex items-center gap-2 hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/30"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear local browser data</span>
          </button>
        </div>

        {confirmClear && (
          <div className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-[#7A2822] dark:text-[#FCEDEA] flex-1 min-w-0">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="flex-1 min-w-0">
                This permanently removes all locally saved drafts, revisions, sync queue items,
                consents, and section feedback from this browser. Bundled synthetic samples remain.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllLocalData();
                  setConfirmClear(false);
                }}
                data-testid="confirm-clear-local-btn"
                className="min-h-[40px] px-3 rounded-lg bg-[#B64A42] text-white text-xs font-semibold"
              >
                Confirm clear
              </button>
            </div>
          </div>
        )}
      </section>
      )}

      {/* Auth, Session & Recovery States Showcase */}
      {settingsTab === 'advanced' && (
      <AuthStatesView
        pendingSyncCount={pendingSyncCount}
        onDownloadLocalBackup={onDownloadLocalBackup}
      />
      )}

      {/* Smart Gestures, Keyboard Shortcuts & Input Preferences */}
      {settingsTab === 'advanced' && (
      <section
        aria-label="Smart gestures and keyboard shortcuts preferences"
        data-testid="account-shortcuts-preferences"
        className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
            <Keyboard className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 flex-1 min-w-0">
              <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Smart Gestures &amp; Keyboard Shortcuts
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Detected: <strong>{interactionCaps.platformLabel}</strong> · Primary modifier:{' '}
                <span className="font-mono-code font-semibold">{interactionCaps.modifierSymbol}</span> · Native pinch-to-zoom &amp; OS edge back always preserved.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onReplaySplash && (
              <button
                type="button"
                onClick={onReplaySplash}
                data-testid="account-replay-splash-btn"
                className="min-h-[40px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] cursor-pointer"
              >
                Replay Launch Intro
              </button>
            )}
            {onOpenShortcutsGuide && (
              <button
                type="button"
                onClick={onOpenShortcutsGuide}
                data-testid="account-open-shortcuts-btn"
                className="min-h-[40px] px-3.5 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold shrink-0 cursor-pointer"
              >
                Open Shortcuts &amp; Gestures Guide
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
              {hapticCap.label}
            </span>
            <button
              type="button"
              onClick={() => {
                const res = triggerPlatformHaptic('selection', {
                  hapticsEnabled: interactionPrefs.hapticsEnabled,
                  reducedMotionMode: interactionPrefs.reducedMotionMode,
                });
                setHapticTestNote(
                  res.firedHardwareHaptic
                    ? 'Tactile hardware vibration fired cleanly.'
                    : res.reason === 'ios_safari_unavailable'
                      ? 'Visual confirmation only — iPhone/iPad Safari does not expose custom Vibration API haptics.'
                      : res.reason === 'user_disabled'
                        ? 'Haptics are turned off by your preference toggle below.'
                        : res.reason === 'reduced_motion'
                          ? 'Reduced-motion mode is active; vibration is paused respectfully.'
                          : 'Visual confirmation fired cleanly (no hardware vibration motor reported).',
                );
              }}
              data-testid="account-test-haptic-btn"
              className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
            >
              Test Feedback
            </button>
          </div>
          <p className="text-[#526571] dark:text-[#A3B4BE] leading-snug">{hapticCap.guidance}</p>
          {hapticTestNote && (
            <p
              role="status"
              data-testid="account-haptic-test-note"
              className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] pt-0.5"
            >
              {hapticTestNote}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-1 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
          <ToggleSwitch
            label="Show first-use gesture & shortcut hints"
            description="Calm dismissible tips that never return once dismissed."
            checked={interactionPrefs.hintsEnabled}
            onChange={(checked) => updateInteractionPrefs({ hintsEnabled: checked })}
            testId="account-toggle-hints"
          />

          <ToggleSwitch
            label="Enable adaptive haptic feedback (where supported)"
            description="Fires only for meaningful milestones on supported Android hardware; iOS & desktop use visual polish."
            checked={interactionPrefs.hapticsEnabled}
            onChange={(checked) => updateInteractionPrefs({ hapticsEnabled: checked })}
            testId="account-toggle-haptics"
          />

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="account-motion-preference-select"
                className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] block"
              >
                Motion &amp; animation preference
              </label>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Controls compositor transitions and respects reduced-motion needs immediately.
              </p>
            </div>
            <SelectDropdown<MotionPreferenceMode>
              id="account-motion-preference-select"
              testId="account-motion-preference"
              ariaLabel="Motion and animation preference"
              size="sm"
              minWidthClass="min-w-[240px]"
              value={interactionPrefs.reducedMotionMode ?? 'system'}
              onChange={(mode) => updateInteractionPrefs({ reducedMotionMode: mode })}
              options={[
                { value: 'system', label: 'Match system setting (Recommended)' },
                { value: 'reduce', label: 'Reduced motion (Minimal transitions)' },
                { value: 'no-preference', label: 'Standard subtle motion' },
              ]}
            />
          </div>

          {interactionPrefs.dismissedHints.length > 0 && (
            <button
              type="button"
              onClick={resetInteractionHints}
              className="min-h-[34px] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline cursor-pointer"
            >
              Restore dismissed hints
            </button>
          )}
        </div>
      </section>
      )}

      {/* Settings -> AI Settings -> Connect Your AI (BYOK + Gate 0 Safety Lock) */}
      {settingsTab === 'advanced' && (
      <AiSettingsView accessToken={authSession?.accessToken ?? null} onNotify={onNotify} />
      )}

      {/* Public Website, Knowledge Hub & System States Links */}
      {settingsTab === 'advanced' && (onOpenPublicSite || onOpenKnowledgeHub || onOpenSystemStates) && (
        <section
          aria-label="Product website, docs, and system states"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-0.5 flex-1 min-w-[240px]">
            <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Public Policies, Visual Knowledge Hub &amp; Error States
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Review Draft Privacy/Terms policies, 3-layer visual guides, or all 12 HTTP recovery states.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenPublicSite && (
              <button
                type="button"
                onClick={onOpenPublicSite}
                data-testid="account-open-site-btn"
                className="min-h-[40px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
              >
                Public Site &amp; Legal
              </button>
            )}
            {onOpenKnowledgeHub && (
              <button
                type="button"
                onClick={onOpenKnowledgeHub}
                data-testid="account-open-docs-btn"
                className="min-h-[40px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]"
              >
                Knowledge Hub (/docs)
              </button>
            )}
            {onOpenSystemStates && (
              <button
                type="button"
                onClick={onOpenSystemStates}
                data-testid="account-open-states-btn"
                className="min-h-[40px] px-3 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]"
              >
                System &amp; Error States
              </button>
            )}
          </div>
        </section>
      )}

      {/* Separate Admin Control Plane Link (Never mixed into clinical workflow) */}
      {settingsTab === 'advanced' && onOpenAdmin && (
        <section
          aria-label="Separate platform administration surface"
          className="rounded-xl bg-[#EEF3F4] dark:bg-[#182A33] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <Shield className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Platform Operations &amp; Admin Control Centre (Separate Surface)
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Provisional deployment host: <span className="font-mono-code">admin.casequill.in</span>. Strictly separated from clinical note capture with server-side RBAC, MFA, and zero private case access.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            data-testid="open-admin-surface-btn"
            className="min-h-[44px] px-4 rounded-[10px] border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#112028] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] shrink-0"
          >
            Open Admin Control Centre
          </button>
        </section>
      )}
    </div>
  );
};
