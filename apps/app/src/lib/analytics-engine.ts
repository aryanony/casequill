/**
 * CaseQuill Privacy-First, Consent-Gated Analytics, Google Consent Mode v2,
 * GA4 / GTM / Search Console Integration & Telemetry Aggregator (Stage 12).
 *
 * CRITICAL HEALTHTECH SAFEGUARDS:
 * 1. ZERO non-essential tracking before explicit user consent (`analytics_storage: 'denied'` by default).
 * 2. ZERO ad tracking (`ad_storage`, `ad_user_data`, `ad_personalization` are ALWAYS `'denied'`).
 * 3. STRICT SURFACE ISOLATION:
 *    - Third-party GA4 / GTM scripts NEVER load on Private Clinical Workspace (`clinical`) or Admin (`admin`).
 *    - GA4 / GTM may ONLY load on Public Website (`site`) or Knowledge Hub (`docs`) AFTER explicit
 *      `public_analytics` consent is granted AND valid env IDs are configured.
 *    - Private Clinical Workspace (`clinical`) ONLY records minimal, scrubbed, allowlisted first-party
 *      aggregate product telemetry AFTER explicit `product_telemetry` (`analytics`) consent is granted.
 * 4. HARD PII & CLINICAL LEAKAGE SCRUBBER:
 *    - Rejects forbidden keys (notes, facts, caseId, caseRef, patient, email, phone, uhid, aadhaar, token, lat/lng).
 *    - Redacts clinical patterns (CQ-refs, emails, Indian mobile numbers, Aadhaar, JWTs, private paths).
 * 5. GATE 0 ISOLATION: Analytics consent NEVER grants or implies AI consent.
 */

import type { DeviceIntelligenceSnapshot } from './device-intelligence.ts';

export type AnalyticsSurface = 'site' | 'docs' | 'clinical' | 'states' | 'admin';
export type ConsentDecisionState = 'granted' | 'denied' | 'withdrawn';

export interface AnalyticsConsentPreferences {
  necessary: 'granted'; // Strictly necessary offline storage & security only
  public_analytics: ConsentDecisionState; // GA4 / GTM / acquisition metrics on public site/docs ONLY
  product_telemetry: ConsentDecisionState; // First-party scrubbed aggregate feature/compat telemetry
  ai_gate0: 'locked_off'; // Permanently disabled under Gate 0 — never enabled by analytics consent
  ads_marketing: 'permanently_denied'; // Never enabled
  noticeVersion: string;
  updatedAt: string | null;
  bannerDismissed: boolean;
}

export type AnalyticsEventCategory =
  | 'navigation'
  | 'acquisition'
  | 'onboarding'
  | 'feature'
  | 'pwa'
  | 'performance'
  | 'compatibility'
  | 'error'
  | 'consent';

export interface EventRegistrySpec {
  name: AllowedAnalyticsEventName;
  category: AnalyticsEventCategory;
  description: string;
  allowedSurfaces: AnalyticsSurface[];
  allowedProps: string[];
  allowThirdPartyGa4OnPublicSite: boolean;
}

export type AllowedAnalyticsEventName =
  | 'page_view'
  | 'surface_switch'
  | 'public_cta_clicked'
  | 'utm_landing_captured'
  | 'onboarding_started'
  | 'onboarding_completed'
  | 'onboarding_skipped'
  | 'sample_case_explored'
  | 'case_created_type'
  | 'workspace_tab_viewed'
  | 'export_action_completed'
  | 'pwa_install_prompt_shown'
  | 'pwa_install_accepted'
  | 'pwa_install_dismissed'
  | 'pwa_standalone_launched'
  | 'ios_install_guide_opened'
  | 'offline_mode_entered'
  | 'web_vital_measured'
  | 'compatibility_fallback_active'
  | 'client_error_scrubbed'
  | 'consent_updated';

export const ANALYTICS_EVENT_REGISTRY: Record<AllowedAnalyticsEventName, EventRegistrySpec> = {
  page_view: {
    name: 'page_view',
    category: 'navigation',
    description: 'Non-clinical route or public page view (case IDs & query secrets stripped)',
    allowedSurfaces: ['site', 'docs', 'clinical', 'states'],
    allowedProps: ['path', 'surface', 'referrerHost', 'viewportBucket'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  surface_switch: {
    name: 'surface_switch',
    category: 'navigation',
    description: 'Navigation transition between public site, docs, and clinical app',
    allowedSurfaces: ['site', 'docs', 'clinical', 'states'],
    allowedProps: ['fromSurface', 'toSurface'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  public_cta_clicked: {
    name: 'public_cta_clicked',
    category: 'acquisition',
    description: 'Primary call-to-action button click on public website',
    allowedSurfaces: ['site', 'docs'],
    allowedProps: ['ctaId', 'path'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  utm_landing_captured: {
    name: 'utm_landing_captured',
    category: 'acquisition',
    description: 'Allowlisted UTM attribution parameters on public landing pages only',
    allowedSurfaces: ['site', 'docs'],
    allowedProps: ['utmSource', 'utmMedium', 'utmCampaign', 'landingPath', 'referrerHost'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  onboarding_started: {
    name: 'onboarding_started',
    category: 'onboarding',
    description: 'Interactive first-time user tour opened',
    allowedSurfaces: ['clinical'],
    allowedProps: ['stepCount'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  onboarding_completed: {
    name: 'onboarding_completed',
    category: 'onboarding',
    description: 'Interactive first-time user tour completed',
    allowedSurfaces: ['clinical'],
    allowedProps: ['stepCount'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  onboarding_skipped: {
    name: 'onboarding_skipped',
    category: 'onboarding',
    description: 'Interactive first-time user tour skipped',
    allowedSurfaces: ['clinical'],
    allowedProps: ['stepIndex'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  sample_case_explored: {
    name: 'sample_case_explored',
    category: 'onboarding',
    description: 'Bundled synthetic sample case opened for learning',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['caseType'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  case_created_type: {
    name: 'case_created_type',
    category: 'feature',
    description: 'Aggregate count of new case template type chosen (zero case content/IDs)',
    allowedSurfaces: ['clinical'],
    allowedProps: ['caseType', 'origin'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  workspace_tab_viewed: {
    name: 'workspace_tab_viewed',
    category: 'feature',
    description: 'Aggregate usage of Capture / Case Sheet / ISBAR / Viva Cue / Checklist tabs',
    allowedSurfaces: ['clinical'],
    allowedProps: ['tabId'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  export_action_completed: {
    name: 'export_action_completed',
    category: 'feature',
    description: 'Aggregate export/print/copy format usage (zero clinical text)',
    allowedSurfaces: ['clinical'],
    allowedProps: ['exportFormat'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  pwa_install_prompt_shown: {
    name: 'pwa_install_prompt_shown',
    category: 'pwa',
    description: 'Browser beforeinstallprompt became available',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['osName', 'browserName'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  pwa_install_accepted: {
    name: 'pwa_install_accepted',
    category: 'pwa',
    description: 'User accepted PWA installation prompt',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['osName', 'browserName'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  pwa_install_dismissed: {
    name: 'pwa_install_dismissed',
    category: 'pwa',
    description: 'User dismissed PWA installation prompt',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['osName', 'browserName'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  pwa_standalone_launched: {
    name: 'pwa_standalone_launched',
    category: 'pwa',
    description: 'App launched in installed standalone PWA display mode',
    allowedSurfaces: ['clinical'],
    allowedProps: ['displayMode', 'osName', 'browserName'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  ios_install_guide_opened: {
    name: 'ios_install_guide_opened',
    category: 'pwa',
    description: '5-step iOS Add to Home Screen visual guide opened',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['osName', 'browserName'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  offline_mode_entered: {
    name: 'offline_mode_entered',
    category: 'compatibility',
    description: 'Browser transitioned to offline ward mode',
    allowedSurfaces: ['clinical'],
    allowedProps: ['surface'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  web_vital_measured: {
    name: 'web_vital_measured',
    category: 'performance',
    description: 'Real browser performance vital measured via PerformanceObserver',
    allowedSurfaces: ['site', 'docs', 'clinical'],
    allowedProps: ['metric', 'valueMs', 'rating', 'surface'],
    allowThirdPartyGa4OnPublicSite: true,
  },
  compatibility_fallback_active: {
    name: 'compatibility_fallback_active',
    category: 'compatibility',
    description: 'Browser API unavailable; graceful fallback activated',
    allowedSurfaces: ['site', 'clinical'],
    allowedProps: ['featureId', 'browserName', 'osName'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  client_error_scrubbed: {
    name: 'client_error_scrubbed',
    category: 'error',
    description: 'Scrubbed runtime error code/category without user or clinical text',
    allowedSurfaces: ['site', 'docs', 'clinical'],
    allowedProps: ['errorKind', 'browserName', 'osName', 'surface'],
    allowThirdPartyGa4OnPublicSite: false,
  },
  consent_updated: {
    name: 'consent_updated',
    category: 'consent',
    description: 'Non-identifying consent preference change audit event',
    allowedSurfaces: ['site', 'docs', 'clinical'],
    allowedProps: ['purpose', 'decision'],
    allowThirdPartyGa4OnPublicSite: false,
  },
};

export interface ScrubbedTelemetryEvent {
  id: string;
  timestamp: string;
  event: AllowedAnalyticsEventName;
  category: AnalyticsEventCategory;
  surface: AnalyticsSurface;
  props: Record<string, string | number | boolean>;
  browserName: string;
  osName: string;
  deviceCategory: string;
  resolutionBucket: string;
  timezone: string;
  forwardedToGa4: boolean;
}

export interface LocalTelemetryStoreData {
  version: 1;
  sessionCount: number;
  lastSessionStartedAt: string | null;
  events: ScrubbedTelemetryEvent[];
  deviceSnapshots: Array<{
    capturedAt: string;
    browserName: string;
    browserVersion: string;
    osName: string;
    deviceCategory: string;
    resolutionBucket: string;
    isStandalone: boolean;
    compatibilityScore: number;
    unsupportedFeatureIds: string[];
    timezone: string;
  }>;
  webVitals: Record<'FCP' | 'LCP' | 'CLS' | 'TTFB', { value: number; rating: 'good' | 'needs-improvement' | 'poor'; measuredAt: string } | null>;
  consentAuditCounts: {
    publicGranted: number;
    publicDenied: number;
    publicWithdrawn: number;
    telemetryGranted: number;
    telemetryDenied: number;
    telemetryWithdrawn: number;
  };
  blockedLeakageCount: number;
}

export interface GoogleIntegrationsConfigStatus {
  ga4MeasurementId: string | null;
  ga4Valid: boolean;
  ga4Configured: boolean;
  gtmContainerId: string | null;
  gtmValid: boolean;
  gtmConfigured: boolean;
  gscVerificationToken: string | null;
  gscConfigured: boolean;
  ga4ScriptLoaded: boolean;
  gtmScriptLoaded: boolean;
  consentModeInitialized: boolean;
  consentModeState: {
    analytics_storage: 'granted' | 'denied';
    ad_storage: 'denied';
    ad_user_data: 'denied';
    ad_personalization: 'denied';
  };
  missingEnvVars: string[];
}

// Strict ID format validators — prevents script injection via malformed env vars
export const GA4_ID_REGEX = /^G-[A-Z0-9]{6,16}$/;
export const GTM_ID_REGEX = /^GTM-[A-Z0-9]{4,12}$/;
export const GSC_TOKEN_REGEX = /^[A-Za-z0-9_-]{16,128}$/;

const FORBIDDEN_KEYS = new Set([
  'notes',
  'note',
  'facts',
  'fact',
  'caseid',
  'caseref',
  'case_id',
  'case_ref',
  'patient',
  'patientname',
  'patient_name',
  'name',
  'fullname',
  'email',
  'phone',
  'mobile',
  'uhid',
  'mrn',
  'aadhaar',
  'token',
  'jwt',
  'authorization',
  'password',
  'secret',
  'diagnosis',
  'complaint',
  'complaints',
  'text',
  'body',
  'content',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'ip',
  'ipaddress',
  'userid',
  'user_id',
]);

const SENSITIVE_VALUE_PATTERNS: RegExp[] = [
  /\bCQ-[A-Z0-9]{2,8}-[A-Z0-9]\b/i, // CaseQuill CaseRef
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, // Email
  /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/, // Indian mobile number
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Aadhaar
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/, // JWT token
  /\b(?:UHID|MRN|IPD|OPD)[\s:#-]*[A-Z0-9-]{4,}\b/i, // Hospital ID
  /\/cases\/[A-Za-z0-9_-]{4,}/i, // Private case URL segment
  /caseId=/i,
];

const CONSENT_STORAGE_KEY = 'casequill.analytics.consent.v1';
const TELEMETRY_STORAGE_KEY = 'casequill.telemetry.v1';
const MAX_LOCAL_EVENTS = 300;
const MAX_DEVICE_SNAPSHOTS = 40;

export interface SanitizeResult {
  allowed: boolean;
  reason?: string;
  sanitizedProps: Record<string, string | number | boolean>;
  redactedFieldCount: number;
}

/**
 * Pure, strict HealthTech data-leakage scrubber.
 * Enforces event allowlist, property allowlist, forbidden key blocklist, and PII/clinical regex filtering.
 */
export function sanitizeAnalyticsPayload(
  eventName: string,
  surface: AnalyticsSurface,
  rawProps: Record<string, unknown> = {},
): SanitizeResult {
  const spec = ANALYTICS_EVENT_REGISTRY[eventName as AllowedAnalyticsEventName];
  if (!spec) {
    return {
      allowed: false,
      reason: 'unregistered_event_blocked',
      sanitizedProps: {},
      redactedFieldCount: 1,
    };
  }

  if (surface === 'admin') {
    return {
      allowed: false,
      reason: 'admin_surface_tracking_blocked',
      sanitizedProps: {},
      redactedFieldCount: 0,
    };
  }

  if (!spec.allowedSurfaces.includes(surface)) {
    return {
      allowed: false,
      reason: 'surface_not_allowed_for_event',
      sanitizedProps: {},
      redactedFieldCount: 0,
    };
  }

  const allowedPropSet = new Set(spec.allowedProps);
  const sanitizedProps: Record<string, string | number | boolean> = {};
  let redactedFieldCount = 0;

  for (const [key, value] of Object.entries(rawProps)) {
    const lowerKey = key.toLowerCase();
    if (FORBIDDEN_KEYS.has(lowerKey) || !allowedPropSet.has(key)) {
      redactedFieldCount += 1;
      continue;
    }

    if (typeof value === 'boolean') {
      sanitizedProps[key] = value;
      continue;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      sanitizedProps[key] = Number(value.toFixed(2));
      continue;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim().slice(0, 120);
      const containsSensitive = SENSITIVE_VALUE_PATTERNS.some((rx) => rx.test(trimmed));
      if (containsSensitive) {
        redactedFieldCount += 1;
        sanitizedProps[key] = '[REDACTED]';
      } else {
        sanitizedProps[key] = trimmed;
      }
      continue;
    }

    // Reject nested objects/arrays to prevent accidental clinical structure leaks
    redactedFieldCount += 1;
  }

  return {
    allowed: true,
    sanitizedProps,
    redactedFieldCount,
  };
}

/**
 * Strips query parameters and case IDs from a path before analytics logging.
 */
export function sanitizePublicPath(rawPath: string): string {
  const clean = rawPath.split('?')[0]?.split('#')[0] ?? '/';
  if (/\/cases?\/.+/i.test(clean)) {
    return '/case/[redacted]';
  }
  return clean.slice(0, 80) || '/';
}

export function getDefaultConsentPreferences(): AnalyticsConsentPreferences {
  return {
    necessary: 'granted',
    public_analytics: 'denied',
    product_telemetry: 'denied',
    ai_gate0: 'locked_off',
    ads_marketing: 'permanently_denied',
    noticeVersion: 'v1.0-draft',
    updatedAt: null,
    bannerDismissed: false,
  };
}

export function readAnalyticsConsentPreferences(): AnalyticsConsentPreferences {
  const fallback = getDefaultConsentPreferences();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AnalyticsConsentPreferences>;
    return {
      necessary: 'granted',
      public_analytics:
        parsed.public_analytics === 'granted' ||
        parsed.public_analytics === 'withdrawn' ||
        parsed.public_analytics === 'denied'
          ? parsed.public_analytics
          : 'denied',
      product_telemetry:
        parsed.product_telemetry === 'granted' ||
        parsed.product_telemetry === 'withdrawn' ||
        parsed.product_telemetry === 'denied'
          ? parsed.product_telemetry
          : 'denied',
      ai_gate0: 'locked_off',
      ads_marketing: 'permanently_denied',
      noticeVersion: parsed.noticeVersion ?? 'v1.0-draft',
      updatedAt: parsed.updatedAt ?? null,
      bannerDismissed: Boolean(parsed.bannerDismissed),
    };
  } catch {
    return fallback;
  }
}

export function createEmptyTelemetryStore(): LocalTelemetryStoreData {
  return {
    version: 1,
    sessionCount: 0,
    lastSessionStartedAt: null,
    events: [],
    deviceSnapshots: [],
    webVitals: {
      FCP: null,
      LCP: null,
      CLS: null,
      TTFB: null,
    },
    consentAuditCounts: {
      publicGranted: 0,
      publicDenied: 0,
      publicWithdrawn: 0,
      telemetryGranted: 0,
      telemetryDenied: 0,
      telemetryWithdrawn: 0,
    },
    blockedLeakageCount: 0,
  };
}

export function readLocalTelemetryStore(): LocalTelemetryStoreData {
  if (typeof window === 'undefined') return createEmptyTelemetryStore();
  try {
    const raw = window.localStorage.getItem(TELEMETRY_STORAGE_KEY);
    if (!raw) return createEmptyTelemetryStore();
    const parsed = JSON.parse(raw) as Partial<LocalTelemetryStoreData>;
    const base = createEmptyTelemetryStore();
    return {
      ...base,
      ...parsed,
      events: Array.isArray(parsed.events) ? parsed.events.slice(0, MAX_LOCAL_EVENTS) : [],
      deviceSnapshots: Array.isArray(parsed.deviceSnapshots)
        ? parsed.deviceSnapshots.slice(0, MAX_DEVICE_SNAPSHOTS)
        : [],
      webVitals: { ...base.webVitals, ...(parsed.webVitals ?? {}) },
      consentAuditCounts: { ...base.consentAuditCounts, ...(parsed.consentAuditCounts ?? {}) },
    };
  } catch {
    return createEmptyTelemetryStore();
  }
}

function writeLocalTelemetryStore(data: LocalTelemetryStoreData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded — fail gracefully without breaking clinical workflows
  }
}

interface WindowWithGoogleTags extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __casequillGa4Loaded?: boolean;
  __casequillGtmLoaded?: boolean;
  __casequillConsentModeInit?: boolean;
}

/**
 * Reads runtime Vite environment variables for GA4, GTM, and Search Console.
 * Strictly honest: reports missing/invalid states; never fakes a connected status.
 */
export function getGoogleIntegrationsConfigStatus(
  envOverride?: Record<string, string | undefined>,
): GoogleIntegrationsConfigStatus {
  const viteEnv =
    envOverride ??
    ((typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      : undefined) ?? {});

  const ga4Raw = (viteEnv.VITE_GA4_MEASUREMENT_ID ?? '').trim();
  const gtmRaw = (viteEnv.VITE_GTM_CONTAINER_ID ?? '').trim();
  const gscRaw = (viteEnv.VITE_GSC_VERIFICATION_TOKEN ?? '').trim();

  const ga4Valid = GA4_ID_REGEX.test(ga4Raw);
  const gtmValid = GTM_ID_REGEX.test(gtmRaw);
  const gscValid = GSC_TOKEN_REGEX.test(gscRaw);

  const missingEnvVars: string[] = [];
  if (!ga4Valid) missingEnvVars.push('VITE_GA4_MEASUREMENT_ID');
  if (!gtmValid) missingEnvVars.push('VITE_GTM_CONTAINER_ID');
  if (!gscValid) missingEnvVars.push('VITE_GSC_VERIFICATION_TOKEN');

  const prefs = readAnalyticsConsentPreferences();
  const win = typeof window !== 'undefined' ? (window as WindowWithGoogleTags) : null;

  return {
    ga4MeasurementId: ga4Valid ? ga4Raw : null,
    ga4Valid,
    ga4Configured: ga4Valid,
    gtmContainerId: gtmValid ? gtmRaw : null,
    gtmValid,
    gtmConfigured: gtmValid,
    gscVerificationToken: gscValid ? gscRaw : null,
    gscConfigured: gscValid,
    ga4ScriptLoaded: Boolean(win?.__casequillGa4Loaded),
    gtmScriptLoaded: Boolean(win?.__casequillGtmLoaded),
    consentModeInitialized: Boolean(win?.__casequillConsentModeInit),
    consentModeState: {
      analytics_storage: prefs.public_analytics === 'granted' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
    missingEnvVars,
  };
}

/**
 * Initializes Google Consent Mode v2 with strict privacy defaults (`denied` for all analytics & ads).
 * Safe to run before any tag loads. Never loads external Google scripts until consent is granted.
 */
export function initGoogleConsentModeDefault(): void {
  if (typeof window === 'undefined') return;
  const win = window as WindowWithGoogleTags;
  win.dataLayer = win.dataLayer ?? [];
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag(...args: unknown[]) {
      win.dataLayer?.push(args);
    };
  }
  if (!win.__casequillConsentModeInit) {
    win.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
      wait_for_update: 500,
    });
    win.__casequillConsentModeInit = true;
  }
}

/**
 * Synchronizes Google Consent Mode v2 and (ONLY on public site/docs + granted + valid IDs)
 * loads GA4 / GTM scripts dynamically. NEVER loads third-party scripts on `clinical` or `admin`.
 */
export function syncGoogleConsentModeAndTags(
  prefs: AnalyticsConsentPreferences,
  surface: AnalyticsSurface,
): { ga4Active: boolean; gtmActive: boolean } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ga4Active: false, gtmActive: false };
  }

  initGoogleConsentModeDefault();
  const win = window as WindowWithGoogleTags;
  const isPublicSurface = surface === 'site' || surface === 'docs';
  const allowPublicGoogle = isPublicSurface && prefs.public_analytics === 'granted';

  win.gtag?.('consent', 'update', {
    analytics_storage: allowPublicGoogle ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  if (!allowPublicGoogle) {
    return { ga4Active: false, gtmActive: false };
  }

  const config = getGoogleIntegrationsConfigStatus();
  let ga4Active = Boolean(win.__casequillGa4Loaded);
  let gtmActive = Boolean(win.__casequillGtmLoaded);

  // Dynamically load GA4 ONLY when valid ID configured AND consented on public surface
  if (config.ga4MeasurementId && !win.__casequillGa4Loaded) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.ga4MeasurementId)}`;
    script.dataset.casequillTag = 'ga4';
    document.head.appendChild(script);
    win.gtag?.('js', new Date());
    win.gtag?.('config', config.ga4MeasurementId, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false, // Controlled explicitly through our sanitizer
    });
    win.__casequillGa4Loaded = true;
    ga4Active = true;
  }

  // Dynamically load GTM ONLY when valid ID configured AND consented on public surface
  if (config.gtmContainerId && !win.__casequillGtmLoaded) {
    win.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.gtmContainerId)}`;
    script.dataset.casequillTag = 'gtm';
    document.head.appendChild(script);
    win.__casequillGtmLoaded = true;
    gtmActive = true;
  }

  return { ga4Active, gtmActive };
}

/**
 * Updates analytics consent preferences, persists them, updates Google Consent Mode v2,
 * and increments aggregate consent audit counters (never stores user identifiers).
 */
export function saveAnalyticsConsentPreferences(
  updates: Partial<Pick<AnalyticsConsentPreferences, 'public_analytics' | 'product_telemetry' | 'bannerDismissed'>>,
  surface: AnalyticsSurface,
): AnalyticsConsentPreferences {
  const prev = readAnalyticsConsentPreferences();
  const next: AnalyticsConsentPreferences = {
    ...prev,
    ...updates,
    necessary: 'granted',
    ai_gate0: 'locked_off',
    ads_marketing: 'permanently_denied',
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  const store = readLocalTelemetryStore();
  if (updates.public_analytics && updates.public_analytics !== prev.public_analytics) {
    if (updates.public_analytics === 'granted') store.consentAuditCounts.publicGranted += 1;
    if (updates.public_analytics === 'denied') store.consentAuditCounts.publicDenied += 1;
    if (updates.public_analytics === 'withdrawn') store.consentAuditCounts.publicWithdrawn += 1;
  }
  if (updates.product_telemetry && updates.product_telemetry !== prev.product_telemetry) {
    if (updates.product_telemetry === 'granted') store.consentAuditCounts.telemetryGranted += 1;
    if (updates.product_telemetry === 'denied') store.consentAuditCounts.telemetryDenied += 1;
    if (updates.product_telemetry === 'withdrawn') store.consentAuditCounts.telemetryWithdrawn += 1;
  }
  writeLocalTelemetryStore(store);

  syncGoogleConsentModeAndTags(next, surface);
  return next;
}

/**
 * Checks whether an event is legally & technically permitted under current consent & surface rules.
 */
export function canTrackEvent(
  surface: AnalyticsSurface,
  prefs: AnalyticsConsentPreferences,
): { allowFirstParty: boolean; allowGa4: boolean } {
  if (surface === 'admin') {
    return { allowFirstParty: false, allowGa4: false };
  }
  if (surface === 'site' || surface === 'docs') {
    const granted = prefs.public_analytics === 'granted';
    return { allowFirstParty: granted, allowGa4: granted };
  }
  // Private clinical app & states: NEVER third-party GA4; optional scrubbed first-party telemetry only
  return {
    allowFirstParty: prefs.product_telemetry === 'granted',
    allowGa4: false,
  };
}

let cachedDeviceContext: {
  browserName: string;
  osName: string;
  deviceCategory: string;
  resolutionBucket: string;
  timezone: string;
} = {
  browserName: 'Unknown',
  osName: 'Unknown',
  deviceCategory: 'desktop',
  resolutionBucket: 'unknown',
  timezone: 'Unknown',
};

/**
 * Records a privacy-safe, live device snapshot into the local compatibility aggregate store
 * (no PII, no hardware IDs, no clinical data).
 */
export function recordDeviceDiagnosticSnapshot(snapshot: DeviceIntelligenceSnapshot): void {
  cachedDeviceContext = {
    browserName: snapshot.identity.browserName,
    osName: snapshot.identity.osName,
    deviceCategory: snapshot.identity.deviceCategory,
    resolutionBucket: snapshot.display.resolutionBucket,
    timezone: snapshot.timezone,
  };

  if (typeof window === 'undefined') return;
  const store = readLocalTelemetryStore();
  const entry = {
    capturedAt: snapshot.capturedAt,
    browserName: snapshot.identity.browserName,
    browserVersion: snapshot.identity.browserVersion,
    osName: snapshot.identity.osName,
    deviceCategory: snapshot.identity.deviceCategory,
    resolutionBucket: snapshot.display.resolutionBucket,
    isStandalone: snapshot.pwa.isStandalone,
    compatibilityScore: snapshot.compatibilityScore,
    unsupportedFeatureIds: snapshot.unsupportedFeatures.map((f) => f.featureId),
    timezone: snapshot.timezone,
  };
  store.deviceSnapshots = [entry, ...store.deviceSnapshots].slice(0, MAX_DEVICE_SNAPSHOTS);
  if (!store.lastSessionStartedAt) {
    store.sessionCount = Math.max(1, store.sessionCount + 1);
    store.lastSessionStartedAt = snapshot.capturedAt;
  }
  writeLocalTelemetryStore(store);
}

/**
 * Primary tracking entry point.
 * Enforces: Consent Gate -> Surface Gate -> Event Registry -> Hard PII Scrubber -> Local Aggregate / Optional GA4.
 */
export function trackAnalyticsEvent(
  eventName: AllowedAnalyticsEventName,
  surface: AnalyticsSurface,
  rawProps: Record<string, unknown> = {},
  prefsOverride?: AnalyticsConsentPreferences,
): { tracked: boolean; reason?: string; forwardedToGa4: boolean; redactedFieldCount: number } {
  const prefs = prefsOverride ?? readAnalyticsConsentPreferences();
  const permission = canTrackEvent(surface, prefs);

  if (!permission.allowFirstParty) {
    return {
      tracked: false,
      reason: 'consent_not_granted',
      forwardedToGa4: false,
      redactedFieldCount: 0,
    };
  }

  const sanitized = sanitizeAnalyticsPayload(eventName, surface, rawProps);
  if (!sanitized.allowed) {
    if (typeof window !== 'undefined' && sanitized.redactedFieldCount > 0) {
      const store = readLocalTelemetryStore();
      store.blockedLeakageCount += sanitized.redactedFieldCount;
      writeLocalTelemetryStore(store);
    }
    return {
      tracked: false,
      reason: sanitized.reason,
      forwardedToGa4: false,
      redactedFieldCount: sanitized.redactedFieldCount,
    };
  }

  const spec = ANALYTICS_EVENT_REGISTRY[eventName];
  let forwardedToGa4 = false;

  if (
    permission.allowGa4 &&
    spec.allowThirdPartyGa4OnPublicSite &&
    typeof window !== 'undefined'
  ) {
    const win = window as WindowWithGoogleTags;
    const config = getGoogleIntegrationsConfigStatus();
    if (config.ga4Configured && win.__casequillGa4Loaded && typeof win.gtag === 'function') {
      win.gtag('event', eventName, {
        ...sanitized.sanitizedProps,
        casequill_surface: surface,
      });
      forwardedToGa4 = true;
    }
  }

  const record: ScrubbedTelemetryEvent = {
    id: `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    event: eventName,
    category: spec.category,
    surface,
    props: sanitized.sanitizedProps,
    browserName: cachedDeviceContext.browserName,
    osName: cachedDeviceContext.osName,
    deviceCategory: cachedDeviceContext.deviceCategory,
    resolutionBucket: cachedDeviceContext.resolutionBucket,
    timezone: cachedDeviceContext.timezone,
    forwardedToGa4,
  };

  if (typeof window !== 'undefined') {
    const store = readLocalTelemetryStore();
    store.events = [record, ...store.events].slice(0, MAX_LOCAL_EVENTS);
    if (sanitized.redactedFieldCount > 0) {
      store.blockedLeakageCount += sanitized.redactedFieldCount;
    }
    writeLocalTelemetryStore(store);
  }

  return {
    tracked: true,
    forwardedToGa4,
    redactedFieldCount: sanitized.redactedFieldCount,
  };
}

/**
 * Deletes all stored local analytics/telemetry data and withdraws optional analytics consent.
 */
export function withdrawAndDeleteAllAnalyticsData(surface: AnalyticsSurface): AnalyticsConsentPreferences {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(TELEMETRY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return saveAnalyticsConsentPreferences(
    {
      public_analytics: 'withdrawn',
      product_telemetry: 'withdrawn',
      bannerDismissed: true,
    },
    surface,
  );
}

/**
 * Captures allowlisted UTM parameters & referrer hostname ONLY on public landing pages and ONLY after consent.
 */
export function capturePublicAcquisitionIfConsented(surface: AnalyticsSurface): void {
  if (typeof window === 'undefined' || (surface !== 'site' && surface !== 'docs')) return;
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source') ?? 'direct';
  const utmMedium = params.get('utm_medium') ?? 'none';
  const utmCampaign = params.get('utm_campaign') ?? 'none';
  let referrerHost = 'direct';
  try {
    if (document.referrer) {
      referrerHost = new URL(document.referrer).hostname || 'direct';
    }
  } catch {
    referrerHost = 'direct';
  }
  trackAnalyticsEvent('utm_landing_captured', surface, {
    utmSource,
    utmMedium,
    utmCampaign,
    landingPath: sanitizePublicPath(window.location.pathname),
    referrerHost,
  });
}

function rateVital(metric: 'FCP' | 'LCP' | 'CLS' | 'TTFB', value: number): 'good' | 'needs-improvement' | 'poor' {
  if (metric === 'FCP') return value <= 1800 ? 'good' : value <= 3000 ? 'needs-improvement' : 'poor';
  if (metric === 'LCP') return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
  if (metric === 'TTFB') return value <= 800 ? 'good' : value <= 1800 ? 'needs-improvement' : 'poor';
  return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
}

/**
 * Starts real browser PerformanceObserver collection for FCP, LCP, CLS, and TTFB.
 * Updates local diagnostics snapshot cleanly and emits consent-gated telemetry when permitted.
 */
export function initWebVitalsObserver(getSurface: () => AnalyticsSurface): () => void {
  if (typeof window === 'undefined') return () => {};
  const observers: PerformanceObserver[] = [];

  const recordVital = (metric: 'FCP' | 'LCP' | 'CLS' | 'TTFB', rawValue: number) => {
    if (!Number.isFinite(rawValue) || rawValue < 0) return;
    const rounded = metric === 'CLS' ? Number(rawValue.toFixed(3)) : Math.round(rawValue);
    const rating = rateVital(metric, rounded);
    const store = readLocalTelemetryStore();
    store.webVitals[metric] = {
      value: rounded,
      rating,
      measuredAt: new Date().toISOString(),
    };
    writeLocalTelemetryStore(store);

    const surface = getSurface();
    trackAnalyticsEvent('web_vital_measured', surface, {
      metric,
      valueMs: rounded,
      rating,
      surface,
    });
  };

  // TTFB via Navigation Timing API
  try {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navEntries[0] && navEntries[0].responseStart > 0) {
      recordVital('TTFB', navEntries[0].responseStart - navEntries[0].requestStart);
    }
  } catch {
    // Graceful fallback
  }

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const paintObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            recordVital('FCP', entry.startTime);
          }
        }
      });
      paintObs.observe({ type: 'paint', buffered: true });
      observers.push(paintObs);
    } catch {
      // Unsupported entry type
    }

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          recordVital('LCP', last.startTime);
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch {
      // Unsupported entry type
    }

    try {
      let clsScore = 0;
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsScore += entry.value;
          }
        }
        recordVital('CLS', clsScore);
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch {
      // Unsupported entry type
    }
  }

  return () => {
    for (const obs of observers) {
      try {
        obs.disconnect();
      } catch {
        // Ignore
      }
    }
  };
}

/**
 * Synchronizes Google Search Console verification meta tag (if configured) and strict robots policy:
 * - Private clinical app & Admin Control Centre MUST stay `noindex, nofollow`.
 * - Public website & Knowledge Hub can be marked `index, follow` when deployed to public host.
 */
export function syncDocumentSeoAndVerification(surface: AnalyticsSurface): void {
  if (typeof document === 'undefined') return;

  const robotsContent =
    surface === 'site' || surface === 'docs' ? 'index, follow' : 'noindex, nofollow';
  let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!robotsMeta) {
    robotsMeta = document.createElement('meta');
    robotsMeta.name = 'robots';
    document.head.appendChild(robotsMeta);
  }
  robotsMeta.content = robotsContent;

  const config = getGoogleIntegrationsConfigStatus();
  if (config.gscVerificationToken) {
    let gscMeta = document.querySelector<HTMLMetaElement>('meta[name="google-site-verification"]');
    if (!gscMeta) {
      gscMeta = document.createElement('meta');
      gscMeta.name = 'google-site-verification';
      document.head.appendChild(gscMeta);
    }
    gscMeta.content = config.gscVerificationToken;
  }
}

export interface AggregatedAnalyticsSummary {
  totalCapturedEvents: number;
  sessionCount: number;
  bySurface: Record<string, number>;
  byBrowser: Record<string, number>;
  byOs: Record<string, number>;
  byDeviceCategory: Record<string, number>;
  byResolutionBucket: Record<string, number>;
  byFeatureEvent: Record<string, number>;
  byUtmSource: Record<string, number>;
  byReferrerHost: Record<string, number>;
  byLandingPath: Record<string, number>;
  byTimezone: Record<string, number>;
  pwaStats: {
    promptsShown: number;
    accepted: number;
    dismissed: number;
    standaloneLaunches: number;
    iosGuideOpens: number;
  };
  funnel: Array<{ step: string; label: string; count: number }>;
  errorEvents: ScrubbedTelemetryEvent[];
  compatibilityFallbacks: Record<string, number>;
  webVitals: LocalTelemetryStoreData['webVitals'];
  consentAuditCounts: LocalTelemetryStoreData['consentAuditCounts'];
  blockedLeakageCount: number;
  recentEvents: ScrubbedTelemetryEvent[];
  deviceSnapshots: LocalTelemetryStoreData['deviceSnapshots'];
}

/**
 * Pure aggregator converting stored scrubbed telemetry + device snapshots into
 * aggregated Admin Control Centre visualizations (zero PII, zero individual clinical cases).
 */
export function computeAggregatedAnalyticsSummary(
  store: LocalTelemetryStoreData,
  surfaceFilter: 'all' | AnalyticsSurface = 'all',
  deviceFilter: 'all' | 'mobile' | 'tablet' | 'desktop' = 'all',
): AggregatedAnalyticsSummary {
  const events = store.events.filter((ev) => {
    if (surfaceFilter !== 'all' && ev.surface !== surfaceFilter) return false;
    if (deviceFilter !== 'all' && ev.deviceCategory !== deviceFilter) return false;
    return true;
  });

  const inc = (map: Record<string, number>, key: string) => {
    const clean = key || 'Unknown';
    map[clean] = (map[clean] ?? 0) + 1;
  };

  const bySurface: Record<string, number> = {};
  const byBrowser: Record<string, number> = {};
  const byOs: Record<string, number> = {};
  const byDeviceCategory: Record<string, number> = {};
  const byResolutionBucket: Record<string, number> = {};
  const byFeatureEvent: Record<string, number> = {};
  const byUtmSource: Record<string, number> = {};
  const byReferrerHost: Record<string, number> = {};
  const byLandingPath: Record<string, number> = {};
  const byTimezone: Record<string, number> = {};
  const compatibilityFallbacks: Record<string, number> = {};

  const pwaStats = {
    promptsShown: 0,
    accepted: 0,
    dismissed: 0,
    standaloneLaunches: 0,
    iosGuideOpens: 0,
  };

  let publicVisits = 0;
  let sampleOrTour = 0;
  let caseCreated = 0;
  let exportCompleted = 0;
  let pwaInstallOrGuide = 0;

  const errorEvents: ScrubbedTelemetryEvent[] = [];

  for (const ev of events) {
    inc(bySurface, ev.surface);
    inc(byBrowser, ev.browserName);
    inc(byOs, ev.osName);
    inc(byDeviceCategory, ev.deviceCategory);
    inc(byResolutionBucket, ev.resolutionBucket);
    inc(byTimezone, ev.timezone);

    if (ev.category === 'feature' || ev.category === 'onboarding') {
      inc(byFeatureEvent, ev.event);
    }

    if (ev.event === 'page_view') {
      if (ev.surface === 'site' || ev.surface === 'docs') publicVisits += 1;
      if (typeof ev.props.path === 'string') inc(byLandingPath, ev.props.path);
      if (typeof ev.props.referrerHost === 'string') inc(byReferrerHost, ev.props.referrerHost);
    }
    if (ev.event === 'utm_landing_captured') {
      if (typeof ev.props.utmSource === 'string') inc(byUtmSource, ev.props.utmSource);
      if (typeof ev.props.referrerHost === 'string') inc(byReferrerHost, ev.props.referrerHost);
      if (typeof ev.props.landingPath === 'string') inc(byLandingPath, ev.props.landingPath);
    }
    if (
      ev.event === 'sample_case_explored' ||
      ev.event === 'onboarding_started' ||
      ev.event === 'onboarding_completed'
    ) {
      sampleOrTour += 1;
    }
    if (ev.event === 'case_created_type') caseCreated += 1;
    if (ev.event === 'export_action_completed') exportCompleted += 1;
    if (ev.event === 'pwa_install_prompt_shown') pwaStats.promptsShown += 1;
    if (ev.event === 'pwa_install_accepted') {
      pwaStats.accepted += 1;
      pwaInstallOrGuide += 1;
    }
    if (ev.event === 'pwa_install_dismissed') pwaStats.dismissed += 1;
    if (ev.event === 'pwa_standalone_launched') pwaStats.standaloneLaunches += 1;
    if (ev.event === 'ios_install_guide_opened') {
      pwaStats.iosGuideOpens += 1;
      pwaInstallOrGuide += 1;
    }
    if (ev.event === 'compatibility_fallback_active' && typeof ev.props.featureId === 'string') {
      inc(compatibilityFallbacks, ev.props.featureId);
    }
    if (ev.event === 'client_error_scrubbed') {
      errorEvents.push(ev);
    }
  }

  // Also incorporate live device snapshots so Device Compatibility Dashboard reflects actual browser probes even when optional telemetry is off
  for (const snap of store.deviceSnapshots) {
    if (deviceFilter !== 'all' && snap.deviceCategory !== deviceFilter) continue;
    if (events.length === 0) {
      inc(byBrowser, snap.browserName);
      inc(byOs, snap.osName);
      inc(byDeviceCategory, snap.deviceCategory);
      inc(byResolutionBucket, snap.resolutionBucket);
      inc(byTimezone, snap.timezone);
    }
    for (const fid of snap.unsupportedFeatureIds) {
      compatibilityFallbacks[fid] = Math.max(compatibilityFallbacks[fid] ?? 0, 1);
    }
  }

  return {
    totalCapturedEvents: events.length,
    sessionCount: store.sessionCount,
    bySurface,
    byBrowser,
    byOs,
    byDeviceCategory,
    byResolutionBucket,
    byFeatureEvent,
    byUtmSource,
    byReferrerHost,
    byLandingPath,
    byTimezone,
    pwaStats,
    funnel: [
      { step: '1', label: 'Public / App Landing', count: Math.max(publicVisits, store.sessionCount) },
      { step: '2', label: 'Sample or Guided Tour', count: sampleOrTour },
      { step: '3', label: 'New Clinical Case Draft', count: caseCreated },
      { step: '4', label: 'Export / Copy / Print', count: exportCompleted },
      { step: '5', label: 'PWA Install / Guide', count: pwaInstallOrGuide },
    ],
    errorEvents,
    compatibilityFallbacks,
    webVitals: store.webVitals,
    consentAuditCounts: store.consentAuditCounts,
    blockedLeakageCount: store.blockedLeakageCount,
    recentEvents: events.slice(0, 40),
    deviceSnapshots: store.deviceSnapshots,
  };
}
