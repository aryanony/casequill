import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CASEQUILL_MOTION_TOKENS,
  evaluateHapticDispatch,
  inspectHapticCapabilityFromSignals,
  resolveEffectiveReducedMotion,
} from '../../packages/ui/src/index.ts';
import { DebouncedCommitController } from '../../apps/app/src/hooks/useDebouncedFieldBuffer.ts';
import { NetworkResponseCache } from '../../apps/app/src/lib/network-cache.ts';
import { shouldAllowIdlePrefetch } from '../../apps/app/src/lib/prefetch.ts';

const ROOT = path.resolve(__dirname, '..', '..');

afterEach(() => {
  vi.useRealTimers();
});

describe('Stage 21 — Ultra-Performance, Debounced Autosave, Network Cache, Motion Tokens & Haptics', () => {
  it('coalesces rapid edits and flushes the latest value synchronously via DebouncedCommitController', () => {
    vi.useFakeTimers();
    const committed: string[] = [];
    const controller = new DebouncedCommitController(250);

    controller.schedule('field_a', () => committed.push('first'));
    controller.schedule('field_a', () => committed.push('second'));
    controller.schedule('field_b', () => committed.push('b_val'));

    expect(controller.pendingCount).toBe(2);
    expect(committed).toEqual([]);

    vi.advanceTimersByTime(180);
    expect(committed).toEqual([]);

    const flushed = controller.flushAll();
    expect(flushed).toBe(2);
    expect(controller.pendingCount).toBe(0);
    expect(committed).toEqual(['second', 'b_val']);

    vi.advanceTimersByTime(500);
    expect(committed).toEqual(['second', 'b_val']);
  });

  it('deduplicates concurrent in-flight requests, honors TTL expiry, and invalidates by prefix', async () => {
    const cache = new NetworkResponseCache(50);
    let callCount = 0;

    const loader = async () => {
      callCount += 1;
      await Promise.resolve();
      return { value: callCount };
    };

    const [r1, r2] = await Promise.all([
      cache.getOrFetch('ref:plans', 5_000, loader, 1_000),
      cache.getOrFetch('ref:plans', 5_000, loader, 1_000),
    ]);
    expect(callCount).toBe(1);
    expect(r1.value).toBe(1);
    expect(r2.value).toBe(1);

    // Hit within TTL
    const r3 = await cache.getOrFetch('ref:plans', 5_000, loader, 4_000);
    expect(callCount).toBe(1);
    expect(r3.value).toBe(1);

    // Miss after TTL expiry
    const r4 = await cache.getOrFetch('ref:plans', 5_000, loader, 7_000);
    expect(callCount).toBe(2);
    expect(r4.value).toBe(2);

    cache.set('ref:docs', { ok: true }, 10_000, 7_000);
    cache.set('other:item', { ok: true }, 10_000, 7_000);
    expect(cache.invalidatePrefix('ref:')).toBe(2);
    expect(cache.size).toBe(1);
  });

  it('gates idle prefetch cleanly on offline, Save-Data, and 2G connections', () => {
    expect(shouldAllowIdlePrefetch(false)).toBe(false);
    expect(shouldAllowIdlePrefetch(true, { saveData: true })).toBe(false);
    expect(shouldAllowIdlePrefetch(true, { effectiveType: '2g' })).toBe(false);
    expect(shouldAllowIdlePrefetch(true, { effectiveType: 'slow-2g' })).toBe(false);
    expect(shouldAllowIdlePrefetch(true, { effectiveType: '4g' })).toBe(true);
    expect(shouldAllowIdlePrefetch(true, { saveData: false, effectiveType: '3g' })).toBe(true);
  });

  it('enforces unified motion tokens and user reduced-motion override precedence', () => {
    expect(CASEQUILL_MOTION_TOKENS.durationsMs.instant).toBeLessThanOrEqual(120);
    expect(CASEQUILL_MOTION_TOKENS.durationsMs.fast).toBeLessThanOrEqual(180);
    expect(CASEQUILL_MOTION_TOKENS.durationsMs.standard).toBeLessThanOrEqual(220);
    expect(CASEQUILL_MOTION_TOKENS.reducedMotionFallbackMs).toBe(0);

    expect(resolveEffectiveReducedMotion('system', true)).toBe(true);
    expect(resolveEffectiveReducedMotion('system', false)).toBe(false);
    expect(resolveEffectiveReducedMotion('reduce', false)).toBe(true);
    expect(resolveEffectiveReducedMotion('no-preference', true)).toBe(false);

    const iosCap = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      hasVibrateApi: false,
    });
    expect(iosCap.supportsHardwareVibration).toBe(false);

    const androidCap = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      hasVibrateApi: true,
    });
    expect(
      evaluateHapticDispatch({
        event: 'selection',
        hapticsEnabled: true,
        prefersReducedMotion: resolveEffectiveReducedMotion('reduce', false),
        capability: androidCap,
        nowMs: 1000,
        lastGlobalMs: 0,
        lastSameEventMs: 0,
      }).reason,
    ).toBe('reduced_motion');
  });

  it('enforces startup, dependency, image, font, and service-worker performance budgets', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    // Server-side @google/genai is permitted for the Clinical Mentor API; ensure client bundle never imports it
    expect(pkg.dependencies?.['@google/genai']).toBeTruthy();
    const clientMentorFile = fs.readFileSync(
      path.join(ROOT, 'apps/app/src/features/ClinicalMentor/clinical-mentor-client.ts'),
      'utf8',
    );
    expect(clientMentorFile).not.toContain('@google/genai');
    expect(clientMentorFile).not.toContain('GEMINI_API_KEY');

    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('rel="preload"');
    expect(html).toContain('as="style"');
    expect(html).toContain('<noscript>');

    const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
    expect(sw).toContain('casequill-static-v3');
    expect(sw).toContain("pathname.startsWith('/assets/aistudio/')");
    expect(sw).toContain("pathname.startsWith('/api/')");
    expect(sw).toContain("pathname.startsWith('/auth/')");
    expect(sw).toContain('isImmutableHashedAsset');
    expect(sw).toContain('isStaleWhileRevalidateAsset');

    const growth = fs.readFileSync(
      path.join(ROOT, 'apps/site/src/components/GrowthPublicPages.tsx'),
      'utf8',
    );
    expect(growth).toContain('<picture>');
    expect(growth).toContain('.webp');
    expect(growth).toContain('loading="lazy"');
    expect(growth).toContain('decoding="async"');
    expect(growth).toContain('width={1024}');
    expect(growth).toContain('height={571}');

    const imageDir = path.join(ROOT, 'src/assets/images');
    const webpFiles = [
      'growth_affiliate_partner_1797609058133.webp',
      'growth_student_referral_1797609059193.webp',
      'growth_campus_ambassador_1797609056764.webp',
    ];
    let totalWebpBytes = 0;
    for (const file of webpFiles) {
      totalWebpBytes += fs.statSync(path.join(imageDir, file)).size;
    }
    expect(totalWebpBytes).toBeLessThan(300 * 1024);

    const css = fs.readFileSync(path.join(ROOT, 'apps/app/src/styles/globals.css'), 'utf8');
    expect(css).toContain('--cq-motion-instant');
    expect(css).toContain('--cq-motion-fast');
    expect(css).toContain('--cq-motion-standard');
    expect(css).toContain('--cq-motion-emphasis');
    expect(css).toContain('html.cq-reduced-motion');
    expect(css).toContain('.cq-list-item-virtual');
    expect(css).toContain('content-visibility: auto');
  });
});
