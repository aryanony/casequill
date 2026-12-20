/**
 * CaseQuill Cross-Platform Browser & Device Intelligence Service (Stage 12).
 *
 * Privacy & Security Guarantees:
 * - Strict feature detection + standard User-Agent / compatible User-Agent Client Hints
 *   (`navigator.userAgentData`) only.
 * - ZERO covert fingerprinting: no canvas, WebGL, AudioContext, font enumeration,
 *   or persistent cross-site device ID generation.
 * - Geolocation is NEVER requested automatically or continuously (`watchPosition` forbidden).
 *   Optional coarse location check only executes on explicit user button click.
 */

import {
  formatStorageBytes,
  readStorageTelemetry,
  type StorageTelemetry,
} from './pwa-capabilities.ts';

export type BrowserFamily =
  | 'Chrome'
  | 'Edge'
  | 'Firefox'
  | 'Safari'
  | 'Brave'
  | 'Samsung Internet'
  | 'Opera'
  | 'Chromium'
  | 'Unknown';

export type OsFamily =
  | 'Android'
  | 'iOS'
  | 'iPadOS'
  | 'Windows'
  | 'macOS'
  | 'Linux'
  | 'ChromeOS'
  | 'Unknown';

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';
export type DisplayMode = 'standalone' | 'minimal-ui' | 'fullscreen' | 'browser';
export type PermissionSnapshot = 'granted' | 'denied' | 'prompt' | 'default' | 'unsupported';

export interface ClientHintsBrand {
  brand: string;
  version: string;
}

export interface ClientHintsLike {
  brands?: ClientHintsBrand[];
  mobile?: boolean;
  platform?: string;
}

export interface BrowserParseInput {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
  isBrave?: boolean;
  viewportWidth?: number;
  clientHints?: ClientHintsLike | null;
}

export interface ParsedPlatformIdentity {
  browserName: BrowserFamily;
  browserVersion: string;
  engine: 'Blink' | 'Gecko' | 'WebKit' | 'Unknown';
  osName: OsFamily;
  osVersion: string;
  deviceCategory: DeviceCategory;
  usedClientHints: boolean;
}

export interface UnsupportedFeatureFallback {
  featureId: string;
  featureName: string;
  severity: 'info' | 'degraded';
  reason: string;
  fallbackStrategy: string;
}

export interface DeviceCapabilityMatrix {
  serviceWorker: boolean;
  indexedDb: boolean;
  cacheApi: boolean;
  beforeInstallPrompt: boolean;
  backgroundSync: boolean;
  storageManager: boolean;
  persistentStorageApi: boolean;
  notificationsApi: boolean;
  notificationPermission: PermissionSnapshot;
  pushManager: boolean;
  appBadgeApi: boolean;
  clipboardApi: boolean;
  webShareApi: boolean;
  vibrationApi: boolean;
  wakeLockApi: boolean;
  broadcastChannel: boolean;
  performanceObserver: boolean;
  networkInformationApi: boolean;
  geolocationApi: boolean;
  geolocationPermission: PermissionSnapshot;
}

export interface DeviceIntelligenceSnapshot {
  capturedAt: string;
  identity: ParsedPlatformIdentity;
  display: {
    screenWidth: number;
    screenHeight: number;
    viewportWidth: number;
    viewportHeight: number;
    resolutionBucket: string;
    orientation: 'portrait' | 'landscape';
    pixelDensity: number;
  };
  input: {
    hasTouch: boolean;
    maxTouchPoints: number;
    pointerType: 'coarse' | 'fine' | 'mixed';
    hoverCapable: boolean;
    keyboardLikely: boolean;
    prefersReducedMotion: boolean;
    prefersColorScheme: 'dark' | 'light' | 'no-preference';
  };
  pwa: {
    displayMode: DisplayMode;
    isStandalone: boolean;
    isIosSafari: boolean;
    installSupport: 'native_prompt' | 'ios_manual_home_screen' | 'installed_standalone' | 'browser_menu_only';
  };
  network: {
    online: boolean;
    effectiveType: string;
    saveData: boolean;
    downlinkMbps: number | null;
  };
  storage: StorageTelemetry & {
    formattedUsage: string;
    formattedQuota: string;
  };
  capabilities: DeviceCapabilityMatrix;
  unsupportedFeatures: UnsupportedFeatureFallback[];
  compatibilityScore: number; // 0..100 core clinical PWA compatibility score
  compatibilityTier: 'full' | 'supported_with_fallbacks' | 'limited';
  timezone: string;
}

export interface CoarseLocationResult {
  status: 'granted' | 'denied' | 'unsupported' | 'error';
  coarseCoordinates: string | null; // Rounded to 1 decimal (~11 km) — never precise GPS
  timezone: string;
  note: string;
  capturedAt: string;
}

interface NavigatorWithExtensions extends Navigator {
  userAgentData?: ClientHintsLike;
  brave?: { isBrave?: () => Promise<boolean> };
  standalone?: boolean;
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
    downlink?: number;
  };
}

function extractVersion(ua: string, regex: RegExp): string {
  const match = ua.match(regex);
  return match?.[1]?.replace(/_/g, '.') ?? 'Unknown';
}

/**
 * Pure, deterministic parser combining compatible Client Hints (`navigator.userAgentData`)
 * with standard User-Agent parsing. Zero fingerprinting.
 */
export function parseUserAgentAndClientHints(input: BrowserParseInput): ParsedPlatformIdentity {
  const ua = input.userAgent || '';
  const platform = input.platform || '';
  const maxTouchPoints = input.maxTouchPoints ?? 0;
  const hints = input.clientHints ?? null;
  const usedClientHints = Boolean(hints && ((hints.brands && hints.brands.length > 0) || hints.platform));

  // 1. Operating System detection
  let osName: OsFamily = 'Unknown';
  let osVersion = 'Unknown';

  const isIpadDesktopUa =
    (/Macintosh/i.test(ua) || /MacIntel/i.test(platform)) && maxTouchPoints > 1;

  if (/iPad/i.test(ua) || isIpadDesktopUa) {
    osName = 'iPadOS';
    osVersion = extractVersion(ua, /OS (\d+[_\d]*)/i);
  } else if (/iPhone|iPod/i.test(ua)) {
    osName = 'iOS';
    osVersion = extractVersion(ua, /OS (\d+[_\d]*)/i);
  } else if (/Android/i.test(ua) || hints?.platform === 'Android') {
    osName = 'Android';
    osVersion = extractVersion(ua, /Android (\d+(?:\.\d+)?)/i);
  } else if (/CrOS/i.test(ua) || hints?.platform === 'Chrome OS') {
    osName = 'ChromeOS';
    osVersion = extractVersion(ua, /CrOS [^\s]+ (\d+(?:\.\d+)?)/i);
  } else if (/Windows NT/i.test(ua) || hints?.platform === 'Windows') {
    osName = 'Windows';
    const nt = extractVersion(ua, /Windows NT (\d+\.\d+)/i);
    osVersion = nt === '10.0' ? '10/11' : nt;
  } else if (/Mac OS X|Macintosh/i.test(ua) || hints?.platform === 'macOS') {
    osName = 'macOS';
    osVersion = extractVersion(ua, /Mac OS X (\d+[_\d]*)/i);
  } else if (/Linux/i.test(ua) || hints?.platform === 'Linux') {
    osName = 'Linux';
    osVersion = 'Linux';
  }

  // 2. Browser family & version detection
  let browserName: BrowserFamily = 'Unknown';
  let browserVersion = 'Unknown';
  let engine: ParsedPlatformIdentity['engine'] = 'Unknown';

  const brandList = hints?.brands ?? [];
  const findBrand = (pattern: RegExp) => brandList.find((b) => pattern.test(b.brand));

  if (input.isBrave || /Brave/i.test(ua) || findBrand(/Brave/i)) {
    browserName = 'Brave';
    browserVersion =
      findBrand(/Brave/i)?.version ??
      extractVersion(ua, /Chrome\/(\d+(?:\.\d+)?)/i);
    engine = osName === 'iOS' || osName === 'iPadOS' ? 'WebKit' : 'Blink';
  } else if (/EdgA?|EdgiOS/i.test(ua) || findBrand(/Microsoft Edge/i)) {
    browserName = 'Edge';
    browserVersion =
      findBrand(/Microsoft Edge/i)?.version ??
      extractVersion(ua, /(?:Edg|EdgA|EdgiOS)\/(\d+(?:\.\d+)?)/i);
    engine = osName === 'iOS' || osName === 'iPadOS' ? 'WebKit' : 'Blink';
  } else if (/SamsungBrowser/i.test(ua) || findBrand(/Samsung/i)) {
    browserName = 'Samsung Internet';
    browserVersion =
      findBrand(/Samsung/i)?.version ??
      extractVersion(ua, /SamsungBrowser\/(\d+(?:\.\d+)?)/i);
    engine = 'Blink';
  } else if (/OPR\/|Opera/i.test(ua) || findBrand(/Opera/i)) {
    browserName = 'Opera';
    browserVersion =
      findBrand(/Opera/i)?.version ??
      extractVersion(ua, /(?:OPR|Opera)\/(\d+(?:\.\d+)?)/i);
    engine = 'Blink';
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browserName = 'Firefox';
    browserVersion = extractVersion(ua, /(?:Firefox|FxiOS)\/(\d+(?:\.\d+)?)/i);
    engine = osName === 'iOS' || osName === 'iPadOS' ? 'WebKit' : 'Gecko';
  } else if (/CriOS/i.test(ua) || /Chrome\//i.test(ua) || findBrand(/Google Chrome/i)) {
    browserName = 'Chrome';
    browserVersion =
      findBrand(/Google Chrome/i)?.version ??
      extractVersion(ua, /(?:Chrome|CriOS)\/(\d+(?:\.\d+)?)/i);
    engine = osName === 'iOS' || osName === 'iPadOS' ? 'WebKit' : 'Blink';
  } else if (findBrand(/Chromium/i)) {
    browserName = 'Chromium';
    browserVersion = findBrand(/Chromium/i)?.version ?? 'Unknown';
    engine = 'Blink';
  } else if (/Safari\//i.test(ua) && !/Chrome|Chromium|Android/i.test(ua)) {
    browserName = 'Safari';
    browserVersion = extractVersion(ua, /Version\/(\d+(?:\.\d+)?)/i);
    engine = 'WebKit';
  }

  // 3. Device category
  let deviceCategory: DeviceCategory = 'desktop';
  const width = input.viewportWidth ?? 1280;
  if (osName === 'iPadOS' || /Tablet|iPad/i.test(ua) || (osName === 'Android' && !/Mobile/i.test(ua))) {
    deviceCategory = 'tablet';
  } else if (
    osName === 'iOS' ||
    hints?.mobile === true ||
    /Mobi|iPhone|iPod|Android.*Mobile/i.test(ua) ||
    (width > 0 && width < 640 && maxTouchPoints > 0)
  ) {
    deviceCategory = 'mobile';
  } else if (width >= 640 && width < 1024 && maxTouchPoints > 0) {
    deviceCategory = 'tablet';
  }

  return {
    browserName,
    browserVersion,
    engine,
    osName,
    osVersion,
    deviceCategory,
    usedClientHints,
  };
}

export function classifyResolutionBucket(viewportWidth: number): string {
  if (viewportWidth < 400) return 'compact-mobile (<400px)';
  if (viewportWidth < 640) return 'standard-mobile (400-639px)';
  if (viewportWidth < 1024) return 'tablet (640-1023px)';
  if (viewportWidth < 1440) return 'laptop (1024-1439px)';
  return 'wide-desktop (1440px+)';
}

/**
 * Computes explicit fallback guidance for any unsupported or restricted browser API.
 */
export function buildUnsupportedFeatureFallbacks(
  identity: ParsedPlatformIdentity,
  caps: DeviceCapabilityMatrix,
  isStandalone: boolean,
): UnsupportedFeatureFallback[] {
  const fallbacks: UnsupportedFeatureFallback[] = [];
  const isAppleMobile = identity.osName === 'iOS' || identity.osName === 'iPadOS';

  if (!caps.beforeInstallPrompt && !isStandalone) {
    fallbacks.push({
      featureId: 'beforeinstallprompt',
      featureName: 'Automatic Browser Install Prompt',
      severity: 'info',
      reason: isAppleMobile
        ? 'Safari on iOS/iPadOS does not expose the beforeinstallprompt event.'
        : `${identity.browserName} does not currently expose automatic PWA install prompting.`,
      fallbackStrategy: isAppleMobile
        ? '5-step in-app Safari "Share → Add to Home Screen" visual guide is active.'
        : 'Users can install via browser address bar / menu or use full web app mode.',
    });
  }

  if (!caps.backgroundSync) {
    fallbacks.push({
      featureId: 'background_sync',
      featureName: 'Background Sync API (SyncManager)',
      severity: 'info',
      reason: 'Not supported on Safari/WebKit or Firefox.',
      fallbackStrategy:
        'Foreground reconnect & visibilitychange sync flushes queued Dexie operations safely whenever the app returns online.',
    });
  }

  if (!caps.networkInformationApi) {
    fallbacks.push({
      featureId: 'network_information',
      featureName: 'Network Information API (effectiveType)',
      severity: 'info',
      reason: 'Not exposed by Safari, Firefox, or privacy-hardened browsers.',
      fallbackStrategy:
        'Falls back cleanly to navigator.onLine + online/offline event listeners.',
    });
  }

  if (!caps.clipboardApi) {
    fallbacks.push({
      featureId: 'clipboard_api',
      featureName: 'Async Clipboard API',
      severity: 'degraded',
      reason: 'Restricted in insecure contexts or older browsers.',
      fallbackStrategy:
        'Plain-text selectable Case Sheet / ISBAR preview and JSON download remain available.',
    });
  }

  if (!caps.webShareApi) {
    fallbacks.push({
      featureId: 'web_share',
      featureName: 'Web Share API',
      severity: 'info',
      reason: 'Primarily supported on mobile browsers and Safari.',
      fallbackStrategy: 'De-ID checked Copy Text and Print / PDF export act as primary sharing actions.',
    });
  }

  if (!caps.pushManager || !caps.notificationsApi) {
    fallbacks.push({
      featureId: 'push_notifications',
      featureName: 'Web Push / Browser Notifications',
      severity: 'info',
      reason: isAppleMobile && !isStandalone
        ? 'iOS Safari requires Home Screen installation before Web Push is available.'
        : 'Browser does not expose Web Push or Notifications in this context.',
      fallbackStrategy: 'In-app save-state badges and foreground status banners remain active.',
    });
  }

  if (!caps.serviceWorker) {
    fallbacks.push({
      featureId: 'service_worker',
      featureName: 'Service Worker Offline Cache',
      severity: 'degraded',
      reason: 'Disabled in restricted private browsing or legacy environments.',
      fallbackStrategy: 'IndexedDB local drafting still protects work while tab stays open; JSON backup recommended.',
    });
  }

  if (!caps.indexedDb) {
    fallbacks.push({
      featureId: 'indexed_db',
      featureName: 'IndexedDB Local Draft Storage',
      severity: 'degraded',
      reason: 'Blocked by strict browser privacy settings or corrupted storage profile.',
      fallbackStrategy: 'Displays explicit storage warning banner and enables immediate JSON export.',
    });
  }

  return fallbacks;
}

/**
 * Calculates a transparent 0–100 core clinical PWA compatibility score based on essential vs enhancement APIs.
 */
export function calculateCompatibilityScore(caps: DeviceCapabilityMatrix): {
  score: number;
  tier: 'full' | 'supported_with_fallbacks' | 'limited';
} {
  let score = 0;
  // Core offline clinical drafting weights (70 pts)
  if (caps.indexedDb) score += 30;
  if (caps.serviceWorker) score += 20;
  if (caps.cacheApi) score += 10;
  if (caps.storageManager) score += 10;
  // Progressive enhancements (30 pts)
  if (caps.clipboardApi) score += 8;
  if (caps.performanceObserver) score += 6;
  if (caps.broadcastChannel) score += 5;
  if (caps.notificationsApi) score += 5;
  if (caps.beforeInstallPrompt || caps.webShareApi) score += 6;

  const clamped = Math.min(100, score);
  if (!caps.indexedDb) {
    return { score: Math.min(clamped, 50), tier: 'limited' };
  }
  if (clamped >= 85) {
    return { score: clamped, tier: 'full' };
  }
  return { score: clamped, tier: 'supported_with_fallbacks' };
}

/**
 * Runs live, privacy-respecting feature detection in the browser.
 * Safe to call in SSR / Node test environments (returns sensible defaults).
 */
export async function detectLiveDeviceIntelligence(): Promise<DeviceIntelligenceSnapshot> {
  const capturedAt = new Date().toISOString();
  const timezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'
      : 'Unknown';

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    const emptyCaps: DeviceCapabilityMatrix = {
      serviceWorker: false,
      indexedDb: false,
      cacheApi: false,
      beforeInstallPrompt: false,
      backgroundSync: false,
      storageManager: false,
      persistentStorageApi: false,
      notificationsApi: false,
      notificationPermission: 'unsupported',
      pushManager: false,
      appBadgeApi: false,
      clipboardApi: false,
      webShareApi: false,
      vibrationApi: false,
      wakeLockApi: false,
      broadcastChannel: false,
      performanceObserver: false,
      networkInformationApi: false,
      geolocationApi: false,
      geolocationPermission: 'unsupported',
    };
    const identity = parseUserAgentAndClientHints({ userAgent: '' });
    return {
      capturedAt,
      identity,
      display: {
        screenWidth: 0,
        screenHeight: 0,
        viewportWidth: 0,
        viewportHeight: 0,
        resolutionBucket: 'unknown',
        orientation: 'landscape',
        pixelDensity: 1,
      },
      input: {
        hasTouch: false,
        maxTouchPoints: 0,
        pointerType: 'fine',
        hoverCapable: false,
        keyboardLikely: true,
        prefersReducedMotion: false,
        prefersColorScheme: 'no-preference',
      },
      pwa: {
        displayMode: 'browser',
        isStandalone: false,
        isIosSafari: false,
        installSupport: 'browser_menu_only',
      },
      network: {
        online: true,
        effectiveType: 'unknown',
        saveData: false,
        downlinkMbps: null,
      },
      storage: {
        supported: false,
        usageBytes: null,
        quotaBytes: null,
        usagePercent: null,
        persisted: null,
        pressureLevel: 'unknown',
        formattedUsage: 'Unavailable',
        formattedQuota: 'Unavailable',
      },
      capabilities: emptyCaps,
      unsupportedFeatures: buildUnsupportedFeatureFallbacks(identity, emptyCaps, false),
      compatibilityScore: 0,
      compatibilityTier: 'limited',
      timezone,
    };
  }

  const nav = navigator as NavigatorWithExtensions;
  let isBrave = false;
  try {
    if (nav.brave && typeof nav.brave.isBrave === 'function') {
      isBrave = Boolean(await nav.brave.isBrave());
    }
  } catch {
    isBrave = false;
  }

  const viewportWidth = window.innerWidth || 0;
  const viewportHeight = window.innerHeight || 0;

  const identity = parseUserAgentAndClientHints({
    userAgent: navigator.userAgent || '',
    platform: navigator.platform || '',
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    isBrave,
    viewportWidth,
    clientHints: nav.userAgentData ?? null,
  });

  // Display mode detection
  let displayMode: DisplayMode = 'browser';
  if (nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches) {
    displayMode = 'standalone';
  } else if (window.matchMedia?.('(display-mode: fullscreen)').matches) {
    displayMode = 'fullscreen';
  } else if (window.matchMedia?.('(display-mode: minimal-ui)').matches) {
    displayMode = 'minimal-ui';
  }
  const isStandalone = displayMode !== 'browser';
  const isIosSafari =
    (identity.osName === 'iOS' || identity.osName === 'iPadOS') &&
    identity.browserName === 'Safari';

  // Input capabilities
  const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const finePointer = Boolean(window.matchMedia?.('(pointer: fine)').matches);
  const hoverCapable = Boolean(window.matchMedia?.('(hover: hover)').matches);
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  const hasTouch = maxTouchPoints > 0 || coarsePointer || 'ontouchstart' in window;
  const pointerType: 'coarse' | 'fine' | 'mixed' =
    coarsePointer && finePointer ? 'mixed' : coarsePointer ? 'coarse' : 'fine';

  const prefersReducedMotion = Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const prefersColorScheme: 'dark' | 'light' | 'no-preference' = window.matchMedia?.(
    '(prefers-color-scheme: dark)',
  ).matches
    ? 'dark'
    : window.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'no-preference';

  // Passive permission query (NEVER prompts the user!)
  let geolocationPermission: PermissionSnapshot =
    'geolocation' in navigator ? 'prompt' : 'unsupported';
  try {
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      const geoStatus = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      });
      geolocationPermission = geoStatus.state as PermissionSnapshot;
    }
  } catch {
    // Safari / Firefox may reject permissions.query for some names; stay passive.
  }

  const notificationsApi = typeof Notification !== 'undefined';
  const notificationPermission: PermissionSnapshot = notificationsApi
    ? (Notification.permission as PermissionSnapshot)
    : 'unsupported';

  const serviceWorkerSupported = 'serviceWorker' in navigator;
  let backgroundSync = false;
  try {
    backgroundSync =
      serviceWorkerSupported &&
      typeof ServiceWorkerRegistration !== 'undefined' &&
      'sync' in ServiceWorkerRegistration.prototype;
  } catch {
    backgroundSync = false;
  }

  const capabilities: DeviceCapabilityMatrix = {
    serviceWorker: serviceWorkerSupported,
    indexedDb: typeof indexedDB !== 'undefined',
    cacheApi: typeof caches !== 'undefined',
    beforeInstallPrompt: 'onbeforeinstallprompt' in window,
    backgroundSync,
    storageManager: Boolean(navigator.storage && typeof navigator.storage.estimate === 'function'),
    persistentStorageApi: Boolean(
      navigator.storage && typeof navigator.storage.persist === 'function',
    ),
    notificationsApi,
    notificationPermission,
    pushManager: 'PushManager' in window,
    appBadgeApi: typeof nav.setAppBadge === 'function',
    clipboardApi: Boolean(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'),
    webShareApi: typeof navigator.share === 'function',
    vibrationApi: typeof navigator.vibrate === 'function',
    wakeLockApi: Boolean(nav.wakeLock),
    broadcastChannel: typeof BroadcastChannel !== 'undefined',
    performanceObserver: typeof PerformanceObserver !== 'undefined',
    networkInformationApi: Boolean(nav.connection),
    geolocationApi: 'geolocation' in navigator,
    geolocationPermission,
  };

  const storageTelemetry = await readStorageTelemetry();
  const unsupportedFeatures = buildUnsupportedFeatureFallbacks(identity, capabilities, isStandalone);
  const { score, tier } = calculateCompatibilityScore(capabilities);

  const installSupport: DeviceIntelligenceSnapshot['pwa']['installSupport'] = isStandalone
    ? 'installed_standalone'
    : capabilities.beforeInstallPrompt
      ? 'native_prompt'
      : isIosSafari
        ? 'ios_manual_home_screen'
        : 'browser_menu_only';

  return {
    capturedAt,
    identity,
    display: {
      screenWidth: window.screen?.width ?? viewportWidth,
      screenHeight: window.screen?.height ?? viewportHeight,
      viewportWidth,
      viewportHeight,
      resolutionBucket: classifyResolutionBucket(viewportWidth),
      orientation: viewportHeight >= viewportWidth ? 'portrait' : 'landscape',
      pixelDensity: Number((window.devicePixelRatio || 1).toFixed(2)),
    },
    input: {
      hasTouch,
      maxTouchPoints,
      pointerType,
      hoverCapable,
      keyboardLikely: identity.deviceCategory === 'desktop' || finePointer,
      prefersReducedMotion,
      prefersColorScheme,
    },
    pwa: {
      displayMode,
      isStandalone,
      isIosSafari,
      installSupport,
    },
    network: {
      online: navigator.onLine,
      effectiveType: nav.connection?.effectiveType ?? (navigator.onLine ? 'online (unspecified)' : 'offline'),
      saveData: Boolean(nav.connection?.saveData),
      downlinkMbps: typeof nav.connection?.downlink === 'number' ? nav.connection.downlink : null,
    },
    storage: {
      ...storageTelemetry,
      formattedUsage: formatStorageBytes(storageTelemetry.usageBytes),
      formattedQuota: formatStorageBytes(storageTelemetry.quotaBytes),
    },
    capabilities,
    unsupportedFeatures,
    compatibilityScore: score,
    compatibilityTier: tier,
    timezone,
  };
}

/**
 * Explicit, one-shot, user-triggered coarse location check.
 * NEVER called automatically, NEVER uses watchPosition, NEVER transmits exact coordinates to analytics.
 */
export async function requestExplicitCoarseLocation(): Promise<CoarseLocationResult> {
  const capturedAt = new Date().toISOString();
  const timezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'
      : 'Unknown';

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return {
      status: 'unsupported',
      coarseCoordinates: null,
      timezone,
      note: 'This browser does not expose the Geolocation API. Approximate timezone remains local only.',
      capturedAt,
    };
  }

  return new Promise<CoarseLocationResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Round to 1 decimal place (~11 km city-level locality) for strict data minimization
        const coarseLat = position.coords.latitude.toFixed(1);
        const coarseLng = position.coords.longitude.toFixed(1);
        resolve({
          status: 'granted',
          coarseCoordinates: `${coarseLat}°, ${coarseLng}° (~11 km coarse grid)`,
          timezone,
          note: 'One-shot coarse location check completed locally. Exact GPS coordinates are discarded and never sent to GA4, GTM, or CaseQuill servers.',
          capturedAt,
        });
      },
      (err) => {
        resolve({
          status: err.code === 1 ? 'denied' : 'error',
          coarseCoordinates: null,
          timezone,
          note:
            err.code === 1
              ? 'Location permission was declined. CaseQuill works 100% normally without location access.'
              : 'Location check timed out or unavailable on this device.',
          capturedAt,
        });
      },
      {
        enableHighAccuracy: false, // Never request high-accuracy GPS
        timeout: 8000,
        maximumAge: 300_000,
      },
    );
  });
}

/**
 * Static reference browser & OS compatibility matrix documented for Admin Compatibility Dashboard
 * and engineering reference. Reflects real web platform standards across major engines.
 */
export interface PlatformSupportMatrixRow {
  platform: string;
  engine: string;
  offlineDexie: 'Full' | 'Partial';
  serviceWorker: 'Full' | 'Partial';
  installFlow: string;
  backgroundSync: 'Supported' | 'Fallback (Foreground)';
  webPush: string;
  clipboardShare: string;
}

export const CROSS_PLATFORM_SUPPORT_MATRIX: PlatformSupportMatrixRow[] = [
  {
    platform: 'Android — Chrome / Edge / Brave / Samsung',
    engine: 'Blink',
    offlineDexie: 'Full',
    serviceWorker: 'Full',
    installFlow: 'Native beforeinstallprompt + Standalone APK-like PWA',
    backgroundSync: 'Supported',
    webPush: 'Supported (after opt-in + VAPID)',
    clipboardShare: 'Clipboard + Web Share',
  },
  {
    platform: 'iPhone & iPad — Safari (iOS 16.4+)',
    engine: 'WebKit',
    offlineDexie: 'Full',
    serviceWorker: 'Full',
    installFlow: 'Manual Share → Add to Home Screen (5-step in-app guide)',
    backgroundSync: 'Fallback (Foreground)',
    webPush: 'Standalone Home Screen PWA only (after opt-in)',
    clipboardShare: 'Clipboard + Web Share',
  },
  {
    platform: 'Desktop — Chrome / Edge / Brave (Win / macOS / Linux)',
    engine: 'Blink',
    offlineDexie: 'Full',
    serviceWorker: 'Full',
    installFlow: 'Omnibox / Native Install Prompt + Desktop Window',
    backgroundSync: 'Supported',
    webPush: 'Supported (after opt-in + VAPID)',
    clipboardShare: 'Clipboard + Print/PDF',
  },
  {
    platform: 'Desktop & Android — Firefox',
    engine: 'Gecko',
    offlineDexie: 'Full',
    serviceWorker: 'Full',
    installFlow: 'Android Install / Desktop Web App Mode',
    backgroundSync: 'Fallback (Foreground)',
    webPush: 'Supported (after opt-in + VAPID)',
    clipboardShare: 'Clipboard + Print/PDF',
  },
  {
    platform: 'macOS — Safari (Sonoma / Sequoia)',
    engine: 'WebKit',
    offlineDexie: 'Full',
    serviceWorker: 'Full',
    installFlow: 'File → Add to Dock (Standalone Web App)',
    backgroundSync: 'Fallback (Foreground)',
    webPush: 'Supported (macOS 13+ after opt-in)',
    clipboardShare: 'Clipboard + Web Share',
  },
];
