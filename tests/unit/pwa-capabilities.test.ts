import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detectPwaPlatform,
  formatStorageBytes,
  IOS_INSTALL_STEPS,
  shouldShowIosInstallHint,
} from '../../apps/app/src/lib/pwa-capabilities.ts';
import { buildSafeNotificationPayload } from '../../apps/app/src/lib/notifications.ts';

describe('Stage 9B: Cross-Platform & iOS PWA Capabilities', () => {
  it('detects iOS Safari tab, iOS standalone, Android Chromium, and Desktop platforms accurately', () => {
    const iphoneUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const ipadDesktopUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
    const androidUa =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
    const desktopChromeUa =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

    expect(detectPwaPlatform(iphoneUa, 5, false)).toBe('ios_safari');
    expect(detectPwaPlatform(iphoneUa, 5, true)).toBe('ios_standalone');
    expect(detectPwaPlatform(ipadDesktopUa, 5, false)).toBe('ios_safari');
    expect(detectPwaPlatform(ipadDesktopUa, 0, false)).toBe('desktop_safari');
    expect(detectPwaPlatform(androidUa, 5, false)).toBe('android_chromium');
    expect(detectPwaPlatform(desktopChromeUa, 0, false)).toBe('desktop_chromium');
  });

  it('shows subtle iOS Home Screen hint ONLY on 2nd+ visit in non-standalone iOS Safari and respects dismissal', () => {
    expect(
      shouldShowIosInstallHint({ isIos: true, isStandalone: false, visitCount: 1, dismissed: false }),
    ).toBe(false);
    expect(
      shouldShowIosInstallHint({ isIos: true, isStandalone: false, visitCount: 2, dismissed: false }),
    ).toBe(true);
    expect(
      shouldShowIosInstallHint({ isIos: true, isStandalone: false, visitCount: 3, dismissed: true }),
    ).toBe(false);
    expect(
      shouldShowIosInstallHint({ isIos: true, isStandalone: true, visitCount: 4, dismissed: false }),
    ).toBe(false);
    expect(
      shouldShowIosInstallHint({ isIos: false, isStandalone: false, visitCount: 5, dismissed: false }),
    ).toBe(false);
  });

  it('ships complete 5-step iOS Add to Home Screen instructions including storage isolation notice', () => {
    expect(IOS_INSTALL_STEPS).toHaveLength(5);
    const fullText = IOS_INSTALL_STEPS.map((s) => `${s.title} ${s.detail}`).join(' ');
    expect(fullText).toContain('Safari');
    expect(fullText).toContain('Share');
    expect(fullText).toContain('Add to Home Screen');
    expect(fullText).toContain('separate browser storage');
  });

  it('produces strictly generic zero-clinical-text notification templates', () => {
    const categories = ['sync_reminder', 'app_update', 'study_reminder'] as const;
    for (const cat of categories) {
      const payload = buildSafeNotificationPayload(cat);
      expect(payload.title.length).toBeGreaterThan(5);
      expect(payload.body.length).toBeGreaterThan(10);
      expect(payload.body).not.toMatch(/patient|diagnosis|vital|bp|fever|ward bed/i);
    }
  });

  it('formats storage bytes gracefully including unavailable null states', () => {
    expect(formatStorageBytes(null)).toBe('Unavailable');
    expect(formatStorageBytes(512)).toBe('512 B');
    expect(formatStorageBytes(2048)).toBe('2.0 KB');
    expect(formatStorageBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('validates manifest.webmanifest, index.html iOS meta tags, and sw.js privacy/caching boundaries', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.id).toBe('/casequill-pwa-v1');
    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('any');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'any')).toBe(true);
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
    expect(Array.isArray(manifest.shortcuts)).toBe(true);
    expect(manifest.shortcuts.length).toBeGreaterThanOrEqual(3);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('apple-touch-icon');
    expect(html).toContain('apple-mobile-web-app-capable');
    expect(html).toContain('theme-color');

    const sw = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(sw).toContain('casequill-static-v3');
    expect(sw).toContain('SKIP_WAITING');
    expect(sw).toContain("pathname.startsWith('/api/')");
    expect(sw).toContain("pathname.startsWith('/auth/')");
    expect(sw).toContain('no-store');
  });
});
