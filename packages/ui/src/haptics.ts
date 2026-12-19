/**
 * CaseQuill Adaptive Haptic Feedback & UI Geometry Utilities.
 *
 * Truthful capability policy:
 * - Android Chromium browsers: Uses navigator.vibrate() only when permitted and enabled.
 * - iPhone / iPad Safari & Home Screen PWAs: WebKit does NOT expose custom Vibration API haptics.
 *   We NEVER fake vibration support on iOS; instead we provide crisp visual feedback only.
 * - Desktop / laptops: Gracefully returns visual fallback without claiming hardware vibration.
 * - Throttling & cooldown: Prevents duplicate rapid events or continuous loops.
 */

import {
  resolveEffectiveReducedMotion,
  type MotionPreferenceMode,
} from './semantic-tokens.ts';

export type HapticEventType =
  | 'light'
  | 'medium'
  | 'success'
  | 'selection'
  | 'toggle'
  | 'slider_milestone'
  | 'save_success'
  | 'action_complete'
  | 'warning'
  | 'error'
  | 'sync_complete'
  | 'important_confirm';

export type HapticCapabilityMode =
  | 'android_web_vibrate'
  | 'ios_visual_only'
  | 'browser_visual_only';

export interface HapticCapabilityReport {
  mode: HapticCapabilityMode;
  supportsHardwareVibration: boolean;
  label: string;
  guidance: string;
}

export const HAPTIC_PATTERNS_MS: Record<HapticEventType, number | number[]> = {
  light: 8,
  selection: 8,
  toggle: 12,
  slider_milestone: 10,
  medium: 16,
  save_success: [10, 28, 14],
  success: [12, 30, 16],
  action_complete: [12, 24, 18],
  sync_complete: [10, 22, 14],
  important_confirm: [16, 32, 20],
  warning: [22, 36, 22],
  error: [28, 40, 28, 40, 28],
};

const HAPTIC_PREFS_STORAGE_KEY = 'casequill_interaction_prefs_v1';

export function inspectHapticCapabilityFromSignals(signals: {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  hasVibrateApi: boolean;
}): HapticCapabilityReport {
  const ua = (signals.userAgent ?? '').toLowerCase();
  const plat = (signals.platform ?? '').toLowerCase();
  const isIos =
    ua.includes('iphone') ||
    ua.includes('ipad') ||
    ua.includes('ipod') ||
    ((plat.includes('mac') || ua.includes('macintosh')) && (signals.maxTouchPoints ?? 0) > 1);

  if (isIos) {
    return {
      mode: 'ios_visual_only',
      supportsHardwareVibration: false,
      label: 'iPhone / iPad Visual Feedback (iOS Safari has no Web Vibration API)',
      guidance:
        'Apple WebKit does not expose custom vibration APIs to web apps or Home Screen PWAs. CaseQuill uses responsive visual transitions instead.',
    };
  }

  if (signals.hasVibrateApi && ua.includes('android')) {
    return {
      mode: 'android_web_vibrate',
      supportsHardwareVibration: true,
      label: 'Android Tactile Vibration Supported',
      guidance:
        'Gentle tactile feedback triggers for meaningful toggles, slider milestones, saves, and warnings (throttled & user-controllable).',
    };
  }

  if (signals.hasVibrateApi) {
    return {
      mode: 'android_web_vibrate',
      supportsHardwareVibration: true,
      label: 'Browser Vibration API Available (hardware dependent)',
      guidance:
        'Vibration API is present in this browser; actual tactile output depends on device motor hardware and OS settings.',
    };
  }

  return {
    mode: 'browser_visual_only',
    supportsHardwareVibration: false,
    label: 'Visual Feedback Only (No Vibration Motor / API)',
    guidance:
      'Desktop browsers and devices without vibration APIs use crisp visual states with zero fabricated haptic claims.',
  };
}

export function detectHapticCapability(): HapticCapabilityReport {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return inspectHapticCapabilityFromSignals({ hasVibrateApi: false });
  }
  return inspectHapticCapabilityFromSignals({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    hasVibrateApi: typeof navigator.vibrate === 'function',
  });
}

export interface HapticDispatchEvaluationInput {
  event: HapticEventType;
  hapticsEnabled: boolean;
  prefersReducedMotion: boolean;
  capability: HapticCapabilityReport;
  nowMs: number;
  lastGlobalMs: number;
  lastSameEventMs: number;
  minGlobalIntervalMs?: number;
  minSameEventIntervalMs?: number;
}

export interface HapticDispatchResult {
  firedHardwareHaptic: boolean;
  visualPulseTriggered: boolean;
  reason:
    | 'fired'
    | 'user_disabled'
    | 'reduced_motion'
    | 'ios_safari_unavailable'
    | 'browser_unsupported'
    | 'throttled'
    | 'vibrate_blocked';
  patternMs: number | number[] | null;
}

export function evaluateHapticDispatch(
  input: HapticDispatchEvaluationInput,
): HapticDispatchResult {
  const minGlobal = input.minGlobalIntervalMs ?? 55;
  const minSame = input.minSameEventIntervalMs ?? 110;

  if (!input.hapticsEnabled) {
    return {
      firedHardwareHaptic: false,
      visualPulseTriggered: false,
      reason: 'user_disabled',
      patternMs: null,
    };
  }

  if (input.prefersReducedMotion) {
    return {
      firedHardwareHaptic: false,
      visualPulseTriggered: false,
      reason: 'reduced_motion',
      patternMs: null,
    };
  }

  if (
    input.nowMs - input.lastGlobalMs < minGlobal ||
    input.nowMs - input.lastSameEventMs < minSame
  ) {
    return {
      firedHardwareHaptic: false,
      visualPulseTriggered: false,
      reason: 'throttled',
      patternMs: null,
    };
  }

  if (!input.capability.supportsHardwareVibration) {
    return {
      firedHardwareHaptic: false,
      visualPulseTriggered: true,
      reason:
        input.capability.mode === 'ios_visual_only'
          ? 'ios_safari_unavailable'
          : 'browser_unsupported',
      patternMs: null,
    };
  }

  return {
    firedHardwareHaptic: true,
    visualPulseTriggered: true,
    reason: 'fired',
    patternMs: HAPTIC_PATTERNS_MS[input.event],
  };
}

let lastGlobalDispatchMs = 0;
const lastEventDispatchMap = new Map<HapticEventType, number>();

export function resetHapticThrottleForTests(): void {
  lastGlobalDispatchMs = 0;
  lastEventDispatchMap.clear();
}

function readHapticPrefsFromStorage(): {
  hapticsEnabled: boolean;
  reducedMotionMode: MotionPreferenceMode;
} {
  if (typeof window === 'undefined') {
    return { hapticsEnabled: true, reducedMotionMode: 'system' };
  }
  try {
    const raw = window.localStorage.getItem(HAPTIC_PREFS_STORAGE_KEY);
    if (!raw) return { hapticsEnabled: true, reducedMotionMode: 'system' };
    const parsed = JSON.parse(raw) as {
      hapticsEnabled?: boolean;
      reducedMotionMode?: MotionPreferenceMode;
    };
    const mode: MotionPreferenceMode =
      parsed.reducedMotionMode === 'reduce' || parsed.reducedMotionMode === 'no-preference'
        ? parsed.reducedMotionMode
        : 'system';
    return {
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      reducedMotionMode: mode,
    };
  } catch {
    return { hapticsEnabled: true, reducedMotionMode: 'system' };
  }
}

export function triggerPlatformHaptic(
  event: HapticEventType,
  options?: { hapticsEnabled?: boolean; reducedMotionMode?: MotionPreferenceMode },
): HapticDispatchResult {
  const stored = readHapticPrefsFromStorage();
  const hapticsEnabled = options?.hapticsEnabled ?? stored.hapticsEnabled;
  const reducedMotionMode = options?.reducedMotionMode ?? stored.reducedMotionMode;
  const osPrefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefersReducedMotion = resolveEffectiveReducedMotion(reducedMotionMode, osPrefersReduced);
  const capability = detectHapticCapability();
  const nowMs = Date.now();
  const lastSame = lastEventDispatchMap.get(event) ?? 0;

  const evalRes = evaluateHapticDispatch({
    event,
    hapticsEnabled,
    prefersReducedMotion,
    capability,
    nowMs,
    lastGlobalMs: lastGlobalDispatchMs,
    lastSameEventMs: lastSame,
  });

  if (evalRes.reason === 'throttled' || evalRes.reason === 'user_disabled' || evalRes.reason === 'reduced_motion') {
    return evalRes;
  }

  lastGlobalDispatchMs = nowMs;
  lastEventDispatchMap.set(event, nowMs);

  if (typeof window !== 'undefined' && evalRes.visualPulseTriggered) {
    window.dispatchEvent(
      new CustomEvent('casequill:interaction-feedback', {
        detail: { event, mode: capability.mode, hardwareHaptic: evalRes.firedHardwareHaptic },
      }),
    );
  }

  if (evalRes.firedHardwareHaptic && evalRes.patternMs !== null) {
    try {
      const ok = navigator.vibrate(evalRes.patternMs);
      if (!ok) {
        return {
          ...evalRes,
          firedHardwareHaptic: false,
          reason: 'vibrate_blocked',
        };
      }
      return evalRes;
    } catch {
      return {
        ...evalRes,
        firedHardwareHaptic: false,
        reason: 'vibrate_blocked',
      };
    }
  }

  return evalRes;
}

/* ============================================================================
 * COLLISION-AWARE DROPDOWN & SLIDER PURE GEOMETRY MATH
 * ============================================================================ */

export interface DropdownGeometryInput {
  triggerRect: { top: number; bottom: number; left: number; right: number; width: number };
  viewportWidth: number;
  viewportHeight: number;
  desiredMenuHeight: number;
  desiredMenuWidth?: number;
  marginPx?: number;
}

export interface DropdownPlacement {
  direction: 'down' | 'up';
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/**
 * Automatically flips dropdown upward or downward based on available viewport space
 * and clamps horizontally so menus never clip outside small mobile or edge desktop viewports.
 */
export function computeDropdownPlacement(input: DropdownGeometryInput): DropdownPlacement {
  const margin = input.marginPx ?? 12;
  const gap = 6;
  const spaceBelow = Math.max(0, input.viewportHeight - input.triggerRect.bottom - margin - gap);
  const spaceAbove = Math.max(0, input.triggerRect.top - margin - gap);

  const openUp = spaceBelow < Math.min(input.desiredMenuHeight, 220) && spaceAbove > spaceBelow;
  const direction: 'down' | 'up' = openUp ? 'up' : 'down';
  const availableVertical = direction === 'down' ? spaceBelow : spaceAbove;
  const maxHeight = Math.max(120, Math.min(input.desiredMenuHeight, availableVertical));

  const targetWidth = Math.min(
    Math.max(input.triggerRect.width, input.desiredMenuWidth ?? input.triggerRect.width),
    Math.max(180, input.viewportWidth - margin * 2),
  );
  const maxLeft = Math.max(margin, input.viewportWidth - targetWidth - margin);
  const left = Math.max(margin, Math.min(input.triggerRect.left, maxLeft));

  const top =
    direction === 'down'
      ? Math.min(input.triggerRect.bottom + gap, input.viewportHeight - maxHeight - margin)
      : Math.max(margin, input.triggerRect.top - gap - Math.min(input.desiredMenuHeight, maxHeight));

  return {
    direction,
    top,
    left,
    width: targetWidth,
    maxHeight,
  };
}

export function clampSliderValue(value: number, min: number, max: number, step = 1): number {
  if (max <= min) return min;
  const stepped = Math.round((value - min) / step) * step + min;
  return Math.min(max, Math.max(min, Number(stepped.toFixed(6))));
}

export function computeSliderPercent(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  const pct = ((value - min) / (max - min)) * 100;
  return Math.min(100, Math.max(0, pct));
}
