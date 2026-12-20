import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_EVENT_REGISTRY,
  canTrackEvent,
  computeAggregatedAnalyticsSummary,
  createEmptyTelemetryStore,
  getDefaultConsentPreferences,
  getGoogleIntegrationsConfigStatus,
  sanitizeAnalyticsPayload,
  sanitizePublicPath,
  trackAnalyticsEvent,
} from '../../apps/app/src/lib/analytics-engine.ts';
import {
  buildUnsupportedFeatureFallbacks,
  calculateCompatibilityScore,
  parseUserAgentAndClientHints,
  type DeviceCapabilityMatrix,
} from '../../apps/app/src/lib/device-intelligence.ts';
import { createCaseQuillApiApp } from '../../apps/api/src/router.ts';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';

async function startTestServer() {
  const { app } = createCaseQuillApiApp({
    verifyToken: (t) => (t === 'tok-student' ? { userId: 'u1', role: 'student' } : null),
    verifyAdminToken: (t): AdminPrincipal | null => {
      if (t === 'tok-ops') {
        return {
          userId: 'admin-ops',
          emailMasked: 'ops***@casequill.in',
          adminRole: 'operations_admin',
          mfaVerified: true,
          sessionId: 'sess-ops',
        };
      }
      if (t === 'tok-clin') {
        return {
          userId: 'admin-clin',
          emailMasked: 'clin***@casequill.in',
          adminRole: 'clinical_reviewer',
          mfaVerified: true,
          sessionId: 'sess-clin',
        };
      }
      return null;
    },
    probeIntegrationEnv: () => false,
  });

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as import('node:net').AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe('Stage 12 — Cross-Platform Browser & Device Intelligence', () => {
  it('accurately detects Chrome, Edge, Firefox, Safari, Brave across Android, iOS, iPadOS, Windows, macOS, Linux', () => {
    const androidChrome = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
      maxTouchPoints: 5,
      viewportWidth: 390,
      clientHints: {
        mobile: true,
        platform: 'Android',
        brands: [{ brand: 'Google Chrome', version: '128' }],
      },
    });
    expect(androidChrome.browserName).toBe('Chrome');
    expect(androidChrome.osName).toBe('Android');
    expect(androidChrome.deviceCategory).toBe('mobile');
    expect(androidChrome.usedClientHints).toBe(true);

    const iosSafari = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1',
      maxTouchPoints: 5,
      viewportWidth: 390,
    });
    expect(iosSafari.browserName).toBe('Safari');
    expect(iosSafari.osName).toBe('iOS');
    expect(iosSafari.deviceCategory).toBe('mobile');
    expect(iosSafari.engine).toBe('WebKit');

    const ipadDesktopUa = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5,
      viewportWidth: 820,
    });
    expect(ipadDesktopUa.osName).toBe('iPadOS');
    expect(ipadDesktopUa.deviceCategory).toBe('tablet');

    const winEdge = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 Edg/128.0.0.0',
      viewportWidth: 1440,
    });
    expect(winEdge.browserName).toBe('Edge');
    expect(winEdge.osName).toBe('Windows');
    expect(winEdge.deviceCategory).toBe('desktop');

    const linuxFirefox = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:129.0) Gecko/20100101 Firefox/129.0',
      viewportWidth: 1440,
    });
    expect(linuxFirefox.browserName).toBe('Firefox');
    expect(linuxFirefox.osName).toBe('Linux');
    expect(linuxFirefox.engine).toBe('Gecko');

    const macBrave = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
      isBrave: true,
      viewportWidth: 1440,
    });
    expect(macBrave.browserName).toBe('Brave');
    expect(macBrave.osName).toBe('macOS');
  });

  it('produces explicit fallback strategies for unsupported iOS Safari APIs', () => {
    const iosIdentity = parseUserAgentAndClientHints({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
      maxTouchPoints: 5,
      viewportWidth: 390,
    });
    const caps: DeviceCapabilityMatrix = {
      serviceWorker: true,
      indexedDb: true,
      cacheApi: true,
      beforeInstallPrompt: false,
      backgroundSync: false,
      storageManager: true,
      persistentStorageApi: true,
      notificationsApi: false,
      notificationPermission: 'unsupported',
      pushManager: false,
      appBadgeApi: false,
      clipboardApi: true,
      webShareApi: true,
      vibrationApi: false,
      wakeLockApi: true,
      broadcastChannel: true,
      performanceObserver: true,
      networkInformationApi: false,
      geolocationApi: true,
      geolocationPermission: 'prompt',
    };

    const fallbacks = buildUnsupportedFeatureFallbacks(iosIdentity, caps, false);
    const ids = fallbacks.map((f) => f.featureId);
    expect(ids).toContain('beforeinstallprompt');
    expect(ids).toContain('background_sync');
    expect(ids).toContain('network_information');
    const score = calculateCompatibilityScore(caps);
    expect(score.score).toBeGreaterThanOrEqual(85);
    expect(score.tier).toBe('full');
  });
});

describe('Stage 12 — Consent Gating, Surface Isolation & Zero Clinical/PII Leakage', () => {
  it('blocks ALL tracking before explicit consent and keeps ads & AI Gate 0 permanently locked', () => {
    const defaults = getDefaultConsentPreferences();
    expect(defaults.public_analytics).toBe('denied');
    expect(defaults.product_telemetry).toBe('denied');
    expect(defaults.ai_gate0).toBe('locked_off');
    expect(defaults.ads_marketing).toBe('permanently_denied');

    expect(canTrackEvent('site', defaults)).toEqual({ allowFirstParty: false, allowGa4: false });
    expect(canTrackEvent('clinical', defaults)).toEqual({ allowFirstParty: false, allowGa4: false });
    expect(canTrackEvent('admin', defaults)).toEqual({ allowFirstParty: false, allowGa4: false });

    const attempt = trackAnalyticsEvent('page_view', 'site', { path: '/' }, defaults);
    expect(attempt.tracked).toBe(false);
    expect(attempt.reason).toBe('consent_not_granted');
  });

  it('strictly isolates Private Clinical App and Admin from third-party GA4/GTM even when consent is granted', () => {
    const allGranted = {
      ...getDefaultConsentPreferences(),
      public_analytics: 'granted' as const,
      product_telemetry: 'granted' as const,
    };

    // Public site may use GA4 only when public_analytics granted
    expect(canTrackEvent('site', allGranted)).toEqual({ allowFirstParty: true, allowGa4: true });
    // Clinical app NEVER forwards to GA4
    expect(canTrackEvent('clinical', allGranted)).toEqual({ allowFirstParty: true, allowGa4: false });
    // Admin NEVER tracks
    expect(canTrackEvent('admin', allGranted)).toEqual({ allowFirstParty: false, allowGa4: false });
  });

  it('strips forbidden clinical/PII keys and redacts sensitive clinical patterns', () => {
    const result = sanitizeAnalyticsPayload('page_view', 'site', {
      path: '/product',
      referrerHost: 'CQ-AB12-M',
      patientName: 'Ramesh Kumar',
      notes: 'Fever 5 days with cough',
      email: 'student@aiims.edu',
      phone: '+91 9876543210',
      aadhaar: '1234 5678 9012',
      token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig',
      lat: 28.6139,
    });

    expect(result.allowed).toBe(true);
    expect(result.sanitizedProps.path).toBe('/product');
    expect(result.sanitizedProps.referrerHost).toBe('[REDACTED]');
    expect(result.sanitizedProps).not.toHaveProperty('patientName');
    expect(result.sanitizedProps).not.toHaveProperty('notes');
    expect(result.sanitizedProps).not.toHaveProperty('email');
    expect(result.sanitizedProps).not.toHaveProperty('phone');
    expect(result.sanitizedProps).not.toHaveProperty('aadhaar');
    expect(result.sanitizedProps).not.toHaveProperty('token');
    expect(result.sanitizedProps).not.toHaveProperty('lat');
    expect(result.redactedFieldCount).toBeGreaterThanOrEqual(7);

    // Unregistered event blocked
    const unregistered = sanitizeAnalyticsPayload('dump_clinical_case', 'clinical', {});
    expect(unregistered.allowed).toBe(false);

    // Private case URL sanitized
    expect(sanitizePublicPath('/cases/case_12345?token=secret')).toBe('/case/[redacted]');
  });

  it('honestly validates GA4 / GTM / Search Console credentials and rejects malformed IDs', () => {
    const empty = getGoogleIntegrationsConfigStatus({});
    expect(empty.ga4Configured).toBe(false);
    expect(empty.gtmConfigured).toBe(false);
    expect(empty.gscConfigured).toBe(false);
    expect(empty.missingEnvVars).toEqual([
      'VITE_GA4_MEASUREMENT_ID',
      'VITE_GTM_CONTAINER_ID',
      'VITE_GSC_VERIFICATION_TOKEN',
    ]);

    const injected = getGoogleIntegrationsConfigStatus({
      VITE_GA4_MEASUREMENT_ID: 'G-123"><script>alert(1)</script>',
      VITE_GTM_CONTAINER_ID: 'javascript:alert(1)',
      VITE_GSC_VERIFICATION_TOKEN: 'bad token!',
    });
    expect(injected.ga4Valid).toBe(false);
    expect(injected.gtmValid).toBe(false);
    expect(injected.gscConfigured).toBe(false);

    const valid = getGoogleIntegrationsConfigStatus({
      VITE_GA4_MEASUREMENT_ID: 'G-CASEQUILL1',
      VITE_GTM_CONTAINER_ID: 'GTM-CQ9988',
      VITE_GSC_VERIFICATION_TOKEN: 'abcDEF1234567890_validToken',
    });
    expect(valid.ga4Configured).toBe(true);
    expect(valid.gtmConfigured).toBe(true);
    expect(valid.gscConfigured).toBe(true);
    expect(valid.missingEnvVars).toEqual([]);
  });

  it('aggregates telemetry cleanly with zero fabricated metrics', () => {
    const emptyStore = createEmptyTelemetryStore();
    const summary = computeAggregatedAnalyticsSummary(emptyStore);
    expect(summary.totalCapturedEvents).toBe(0);
    expect(summary.sessionCount).toBe(0);
    expect(Object.keys(ANALYTICS_EVENT_REGISTRY).length).toBeGreaterThanOrEqual(18);
  });
});

describe('Stage 12 — API Telemetry Privacy Enforcement & Admin Analytics RBAC', () => {
  it('accepts allowlisted consented telemetry and rejects unconsented or PII/clinical payloads', async () => {
    const srv = await startTestServer();
    try {
      // Valid consented telemetry
      const okRes = await fetch(`${srv.baseUrl}/api/v1/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'page_view',
          surface: 'site',
          consentGranted: true,
          browserName: 'Chrome',
          osName: 'Android',
          deviceCategory: 'mobile',
          props: { path: '/product' },
        }),
      });
      expect(okRes.status).toBe(202);

      // Missing consent rejected
      const noConsent = await fetch(`${srv.baseUrl}/api/v1/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'page_view',
          surface: 'site',
          consentGranted: false,
        }),
      });
      expect(noConsent.status).toBe(400);

      // Clinical PII leak attempt rejected
      const leakRes = await fetch(`${srv.baseUrl}/api/v1/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'page_view',
          surface: 'clinical',
          consentGranted: true,
          props: { patientName: 'John Doe', path: '/CQ-AB12-M' },
        }),
      });
      expect(leakRes.status).toBe(400);

      // Admin analytics summary RBAC check: operations_admin allowed, clinical_reviewer denied
      const adminOk = await fetch(`${srv.baseUrl}/api/v1/admin/analytics/summary`, {
        headers: { Authorization: 'Bearer tok-ops' },
      });
      expect(adminOk.status).toBe(200);
      const adminBody = (await adminOk.json()) as {
        privacyBoundary: { privateClinicalDataIncluded: boolean; aiGate0Locked: boolean };
        googleIntegrations: { ga4Configured: boolean };
      };
      expect(adminBody.privacyBoundary.privateClinicalDataIncluded).toBe(false);
      expect(adminBody.privacyBoundary.aiGate0Locked).toBe(true);
      expect(adminBody.googleIntegrations.ga4Configured).toBe(false);

      const adminDenied = await fetch(`${srv.baseUrl}/api/v1/admin/analytics/summary`, {
        headers: { Authorization: 'Bearer tok-clin' },
      });
      expect(adminDenied.status).toBe(403);
    } finally {
      await srv.close();
    }
  });
});
