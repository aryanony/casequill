/**
 * CaseQuill Privacy-Safe Optional Notifications & App Badge Contract (Stage 9 §10).
 *
 * Clinical Privacy Invariants:
 * - Notifications are DISABLED by default.
 * - Permission is requested ONLY following explicit user action after explaining why.
 * - NEVER includes patient names, case narratives, clinical findings, vitals, or diagnoses.
 * - iOS Web Push requires an installed Home Screen web app (`display-mode: standalone`).
 * - Clearly flags when server VAPID push credentials are unavailable rather than faking delivery.
 */

import { inspectPlatformCapabilities } from './pwa-capabilities.ts';

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface NotificationCapabilityState {
  supported: boolean;
  permission: NotificationPermissionState;
  requiresIosHomeScreenInstall: boolean;
  pushBackendConfigured: boolean;
  supportsAppBadge: boolean;
  reasonIfUnavailable: string | null;
}

export interface SafeNotificationPayload {
  category: 'sync_reminder' | 'app_update' | 'study_reminder';
  title: string;
  body: string;
}

const ALLOWED_SAFE_TEMPLATES: Record<SafeNotificationPayload['category'], SafeNotificationPayload> = {
  sync_reminder: {
    category: 'sync_reminder',
    title: 'CaseQuill Sync Reminder',
    body: 'You have local drafts waiting to sync when you are back online.',
  },
  app_update: {
    category: 'app_update',
    title: 'CaseQuill Update Ready',
    body: 'A newer version of CaseQuill is ready when you finish your current note.',
  },
  study_reminder: {
    category: 'study_reminder',
    title: 'CaseQuill Study Session',
    body: 'Open CaseQuill to review your saved viva cue cards and templates.',
  },
};

export function isPushNotificationCopySafe(title: string, body: string): boolean {
  const combined = `${title} ${body}`;
  if (/\bCQ-[A-Z0-9-]+\b/i.test(combined)) return false;
  if (/\b(patient|mrn|uhid|abha|diagnosis|prescription)\b/i.test(combined)) return false;
  return true;
}

function readVapidKey(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.VITE_WEB_PUSH_VAPID_PUBLIC_KEY?.trim() ?? '';
}

export function buildSafeNotificationPayload(
  category: SafeNotificationPayload['category'],
): SafeNotificationPayload {
  // Always returns strictly allowlisted generic product copy — impossible to leak clinical text
  return { ...ALLOWED_SAFE_TEMPLATES[category] };
}

export function inspectNotificationCapabilities(): NotificationCapabilityState {
  const caps = inspectPlatformCapabilities();
  const pushBackendConfigured = Boolean(readVapidKey());

  if (!caps.supportsNotifications) {
    return {
      supported: false,
      permission: 'unsupported',
      requiresIosHomeScreenInstall: caps.requiresStandaloneForPush,
      pushBackendConfigured,
      supportsAppBadge: caps.supportsAppBadge,
      reasonIfUnavailable: caps.requiresStandaloneForPush
        ? 'On iPhone/iPad, install CaseQuill to your Home Screen first (Safari -> Share -> Add to Home Screen) to enable optional web notifications.'
        : 'Web notifications are not supported by this browser.',
    };
  }

  const permission = Notification.permission as NotificationPermissionState;

  let reasonIfUnavailable: string | null = null;
  if (caps.requiresStandaloneForPush) {
    reasonIfUnavailable =
      'On iPhone/iPad, web push requires launching CaseQuill from your Home Screen icon.';
  } else if (!pushBackendConfigured) {
    reasonIfUnavailable =
      'Remote Web Push delivery (VAPID keys) is not configured in this environment yet. Permission status can be inspected locally, and no remote push messages will be sent until configured.';
  }

  return {
    supported: !caps.requiresStandaloneForPush,
    permission,
    requiresIosHomeScreenInstall: caps.requiresStandaloneForPush,
    pushBackendConfigured,
    supportsAppBadge: caps.supportsAppBadge,
    reasonIfUnavailable,
  };
}

export async function requestExplicitNotificationPermission(): Promise<{
  permission: NotificationPermissionState;
  error?: string;
}> {
  const state = inspectNotificationCapabilities();
  if (state.requiresIosHomeScreenInstall) {
    return {
      permission: 'unsupported',
      error: 'Install CaseQuill to your iPhone Home Screen before enabling notifications.',
    };
  }
  if (!state.supported || typeof Notification === 'undefined') {
    return {
      permission: 'unsupported',
      error: 'This browser does not support optional notifications.',
    };
  }
  try {
    const result = await Notification.requestPermission();
    return { permission: result as NotificationPermissionState };
  } catch {
    return {
      permission: 'denied',
      error: 'Notification permission request could not be completed.',
    };
  }
}

export async function updateSafeAppBadge(pendingCount: number): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (pendingCount > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(pendingCount);
      return true;
    }
    if (pendingCount === 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
