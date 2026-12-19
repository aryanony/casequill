import { describe, expect, it } from 'vitest';
import {
  clampSliderValue,
  computeDropdownPlacement,
  computeSliderPercent,
  evaluateHapticDispatch,
  inspectHapticCapabilityFromSignals,
} from '../../packages/ui/src/haptics.ts';
import { shouldShowInitialSplash } from '../../packages/ui/src/SplashAndLoaders.tsx';

describe('Stage 15: Adaptive Haptic Capability & Throttling', () => {
  it('never fakes vibration support on iOS Safari or iPadOS touch devices', () => {
    const iphoneReport = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15',
      platform: 'iPhone',
      maxTouchPoints: 5,
      hasVibrateApi: false,
    });
    expect(iphoneReport.mode).toBe('ios_visual_only');
    expect(iphoneReport.supportsHardwareVibration).toBe(false);

    const ipadDesktopUaReport = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5,
      hasVibrateApi: false,
    });
    expect(ipadDesktopUaReport.mode).toBe('ios_visual_only');
    expect(ipadDesktopUaReport.supportsHardwareVibration).toBe(false);
  });

  it('detects Android Chromium Vibration API truthfully and handles desktop fallback', () => {
    const androidReport = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) Chrome/134.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      hasVibrateApi: true,
    });
    expect(androidReport.mode).toBe('android_web_vibrate');
    expect(androidReport.supportsHardwareVibration).toBe(true);

    const desktopReport = inspectHapticCapabilityFromSignals({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/134.0.0.0',
      platform: 'Win32',
      maxTouchPoints: 0,
      hasVibrateApi: false,
    });
    expect(desktopReport.mode).toBe('browser_visual_only');
    expect(desktopReport.supportsHardwareVibration).toBe(false);
  });

  it('enforces user preference, reduced-motion, and cooldown throttling', () => {
    const androidCap = inspectHapticCapabilityFromSignals({
      userAgent: 'Android Chrome',
      hasVibrateApi: true,
    });
    const iosCap = inspectHapticCapabilityFromSignals({
      userAgent: 'iPhone Safari',
      hasVibrateApi: false,
    });

    const disabled = evaluateHapticDispatch({
      event: 'toggle',
      hapticsEnabled: false,
      prefersReducedMotion: false,
      capability: androidCap,
      nowMs: 1000,
      lastGlobalMs: 0,
      lastSameEventMs: 0,
    });
    expect(disabled.reason).toBe('user_disabled');
    expect(disabled.firedHardwareHaptic).toBe(false);

    const reduced = evaluateHapticDispatch({
      event: 'toggle',
      hapticsEnabled: true,
      prefersReducedMotion: true,
      capability: androidCap,
      nowMs: 1000,
      lastGlobalMs: 0,
      lastSameEventMs: 0,
    });
    expect(reduced.reason).toBe('reduced_motion');
    expect(reduced.firedHardwareHaptic).toBe(false);

    const globalThrottled = evaluateHapticDispatch({
      event: 'selection',
      hapticsEnabled: true,
      prefersReducedMotion: false,
      capability: androidCap,
      nowMs: 1030,
      lastGlobalMs: 1000,
      lastSameEventMs: 500,
    });
    expect(globalThrottled.reason).toBe('throttled');

    const sameEventThrottled = evaluateHapticDispatch({
      event: 'slider_milestone',
      hapticsEnabled: true,
      prefersReducedMotion: false,
      capability: androidCap,
      nowMs: 1090,
      lastGlobalMs: 900,
      lastSameEventMs: 1000,
    });
    expect(sameEventThrottled.reason).toBe('throttled');

    const iosVisual = evaluateHapticDispatch({
      event: 'save_success',
      hapticsEnabled: true,
      prefersReducedMotion: false,
      capability: iosCap,
      nowMs: 2000,
      lastGlobalMs: 0,
      lastSameEventMs: 0,
    });
    expect(iosVisual.reason).toBe('ios_safari_unavailable');
    expect(iosVisual.firedHardwareHaptic).toBe(false);
    expect(iosVisual.visualPulseTriggered).toBe(true);

    const fired = evaluateHapticDispatch({
      event: 'save_success',
      hapticsEnabled: true,
      prefersReducedMotion: false,
      capability: androidCap,
      nowMs: 2000,
      lastGlobalMs: 0,
      lastSameEventMs: 0,
    });
    expect(fired.reason).toBe('fired');
    expect(fired.firedHardwareHaptic).toBe(true);
    expect(Array.isArray(fired.patternMs)).toBe(true);
  });
});

describe('Stage 15: Collision-Aware Dropdown & Slider Geometry', () => {
  it('opens downward when ample space exists below and flips upward near bottom edge', () => {
    const down = computeDropdownPlacement({
      triggerRect: { top: 120, bottom: 162, left: 24, right: 240, width: 216 },
      viewportWidth: 1280,
      viewportHeight: 800,
      desiredMenuHeight: 240,
      desiredMenuWidth: 240,
    });
    expect(down.direction).toBe('down');
    expect(down.top).toBeGreaterThanOrEqual(168);

    const up = computeDropdownPlacement({
      triggerRect: { top: 736, bottom: 780, left: 24, right: 240, width: 216 },
      viewportWidth: 390,
      viewportHeight: 844,
      desiredMenuHeight: 240,
      desiredMenuWidth: 240,
    });
    expect(up.direction).toBe('up');
    expect(up.top).toBeLessThan(736);
    expect(up.top).toBeGreaterThanOrEqual(12);
  });

  it('clamps dropdown horizontally inside 320px compact mobile viewport', () => {
    const clamped = computeDropdownPlacement({
      triggerRect: { top: 200, bottom: 240, left: 210, right: 310, width: 100 },
      viewportWidth: 320,
      viewportHeight: 640,
      desiredMenuHeight: 200,
      desiredMenuWidth: 260,
      marginPx: 12,
    });
    expect(clamped.left).toBeGreaterThanOrEqual(12);
    expect(clamped.left + clamped.width).toBeLessThanOrEqual(320 - 12);
  });

  it('computes accurate slider clamping, stepping, and percentage position', () => {
    expect(clampSliderValue(1, 2, 20, 1)).toBe(2);
    expect(clampSliderValue(25, 2, 20, 1)).toBe(20);
    expect(clampSliderValue(7.4, 2, 20, 1)).toBe(7);
    expect(computeSliderPercent(2, 2, 20)).toBe(0);
    expect(computeSliderPercent(11, 2, 20)).toBe(50);
    expect(computeSliderPercent(20, 2, 20)).toBe(100);
  });
});

describe('Stage 15: Splash Trigger Rules', () => {
  it('skips splash on deep-link routes and autostart flags, replays only on explicit splash=1 or forceReplay', () => {
    expect(shouldShowInitialSplash('?autostart=1')).toBe(false);
    expect(shouldShowInitialSplash('?nosplash=1')).toBe(false);
    expect(shouldShowInitialSplash('?surface=docs')).toBe(false);
    expect(shouldShowInitialSplash('?surface=admin')).toBe(false);
    expect(shouldShowInitialSplash('?splash=1')).toBe(true);
    expect(shouldShowInitialSplash('?surface=admin', true)).toBe(true);
  });
});
