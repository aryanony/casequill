/**
 * CaseQuill Cross-Platform PWA Capabilities, iOS Guidance & Storage Telemetry (Stage 9B).
 *
 * Pure, feature-detected helpers with zero fabricated browser APIs:
 * - Never invents an iOS JS installation API.
 * - Never depends on Background Sync for iOS Safari.
 * - Handles navigator.storage.estimate/persist gracefully across unsupported browsers.
 * - Never claims browser storage is a medical archive or guaranteed permanent backup.
 */

export type PwaPlatform =
  | 'ios_safari'
  | 'ios_standalone'
  | 'android_chromium'
  | 'desktop_chromium'
  | 'desktop_safari'
  | 'other';

export interface StorageTelemetry {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  usagePercent: number | null;
  persisted: boolean | null;
  pressureLevel: 'normal' | 'warning' | 'critical' | 'unknown';
}

export interface PlatformCapabilitySummary {
  platform: PwaPlatform;
  isIos: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  supportsBeforeInstallPrompt: boolean;
  supportsServiceWorker: boolean;
  supportsStorageEstimate: boolean;
  supportsStoragePersist: boolean;
  supportsBackgroundSync: boolean;
  supportsAppBadge: boolean;
  supportsNotifications: boolean;
  requiresStandaloneForPush: boolean;
}

export const IOS_INSTALL_STEPS: ReadonlyArray<{ step: number; title: string; detail: string }> = [
  {
    step: 1,
    title: 'Open CaseQuill in Safari',
    detail: 'Use Safari on your iPhone or iPad (third-party iOS browsers may hide Home Screen install).',
  },
  {
    step: 2,
    title: 'Tap the Share button',
    detail: 'Tap the square-with-arrow Share icon in Safari’s bottom toolbar (or top right on iPad).',
  },
  {
    step: 3,
    title: 'Select “Add to Home Screen”',
    detail: 'Scroll the share sheet actions and tap Add to Home Screen.',
  },
  {
    step: 4,
    title: 'Keep “Open as Web App” enabled',
    detail: 'Leave Open as Web App switched on when shown so CaseQuill launches full-screen offline.',
  },
  {
    step: 5,
    title: 'Tap “Add”',
    detail:
      'Launch CaseQuill from your Home Screen icon. Note: iOS Home Screen web apps use separate browser storage and sign-in state from a regular Safari tab.',
  },
];

export function detectPwaPlatform(
  userAgent: string,
  maxTouchPoints: number,
  isStandalone: boolean,
): PwaPlatform {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && maxTouchPoints > 1);
  if (isIos) {
    return isStandalone ? 'ios_standalone' : 'ios_safari';
  }
  const isAndroid = /android/.test(ua);
  const isChromium = /chrome|chromium|edg\//.test(ua) && !/opr\//.test(ua);
  if (isAndroid) {
    return isChromium ? 'android_chromium' : 'other';
  }
  if (isChromium) {
    return 'desktop_chromium';
  }
  if (ua.includes('safari') && !ua.includes('chrome') && ua.includes('macintosh')) {
    return 'desktop_safari';
  }
  return 'other';
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    Boolean(window.matchMedia?.('(display-mode: window-controls-overlay)').matches) ||
    nav.standalone === true
  );
}

export function inspectPlatformCapabilities(): PlatformCapabilitySummary {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      platform: 'other',
      isIos: false,
      isAndroid: false,
      isStandalone: false,
      supportsBeforeInstallPrompt: false,
      supportsServiceWorker: false,
      supportsStorageEstimate: false,
      supportsStoragePersist: false,
      supportsBackgroundSync: false,
      supportsAppBadge: false,
      supportsNotifications: false,
      requiresStandaloneForPush: false,
    };
  }

  const standalone = isRunningStandalone();
  const platform = detectPwaPlatform(
    navigator.userAgent || '',
    navigator.maxTouchPoints || 0,
    standalone,
  );
  const isIos = platform === 'ios_safari' || platform === 'ios_standalone';
  const isAndroid = /android/i.test(navigator.userAgent || '');
  const navAny = navigator as Navigator & {
    setAppBadge?: (count?: number) => Promise<void>;
    storage?: StorageManager;
  };
  const winAny = window as Window & {
    SyncManager?: unknown;
    Notification?: unknown;
  };

  return {
    platform,
    isIos,
    isAndroid,
    isStandalone: standalone,
    supportsBeforeInstallPrompt: !isIos && 'onbeforeinstallprompt' in window,
    supportsServiceWorker: 'serviceWorker' in navigator,
    supportsStorageEstimate: Boolean(navAny.storage && typeof navAny.storage.estimate === 'function'),
    supportsStoragePersist: Boolean(navAny.storage && typeof navAny.storage.persist === 'function'),
    // Explicitly false on iOS Safari — never depend on Background Sync on iOS
    supportsBackgroundSync: !isIos && typeof winAny.SyncManager !== 'undefined',
    supportsAppBadge: typeof navAny.setAppBadge === 'function',
    supportsNotifications: typeof winAny.Notification !== 'undefined',
    requiresStandaloneForPush: isIos && !standalone,
  };
}

export function shouldShowIosInstallHint(params: {
  isIos: boolean;
  isStandalone: boolean;
  visitCount: number;
  dismissed: boolean;
}): boolean {
  // PRD / Stage 9 §9.1: subtle, dismissible hint ONLY after the 2nd visit (never 1st-visit popup)
  if (!params.isIos || params.isStandalone || params.dismissed) return false;
  return params.visitCount >= 2;
}

export async function readStorageTelemetry(): Promise<StorageTelemetry> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      usagePercent: null,
      persisted: null,
      pressureLevel: 'unknown',
    };
  }

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  let persisted: boolean | null = null;

  try {
    if (typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      usageBytes = typeof est.usage === 'number' ? est.usage : null;
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
  } catch {
    usageBytes = null;
    quotaBytes = null;
  }

  try {
    if (typeof navigator.storage.persisted === 'function') {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    persisted = null;
  }

  const usagePercent =
    usageBytes !== null && quotaBytes !== null && quotaBytes > 0
      ? Number(((usageBytes / quotaBytes) * 100).toFixed(1))
      : null;

  let pressureLevel: StorageTelemetry['pressureLevel'] = 'unknown';
  if (usagePercent !== null) {
    if (usagePercent >= 85) pressureLevel = 'critical';
    else if (usagePercent >= 65) pressureLevel = 'warning';
    else pressureLevel = 'normal';
  }

  return {
    supported: usageBytes !== null || persisted !== null,
    usageBytes,
    quotaBytes,
    usagePercent,
    persisted,
    pressureLevel,
  };
}

export async function requestPersistentStorage(): Promise<{
  supported: boolean;
  granted: boolean;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function'
  ) {
    return { supported: false, granted: false };
  }
  try {
    const granted = await navigator.storage.persist();
    return { supported: true, granted };
  } catch {
    return { supported: true, granted: false };
  }
}

export function formatStorageBytes(bytes: number | null): string {
  if (bytes === null || Number.isNaN(bytes)) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
