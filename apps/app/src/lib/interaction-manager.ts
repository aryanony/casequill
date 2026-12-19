/**
 * CaseQuill Universal Smart Gestures, Keyboard Shortcuts & Interaction Manager (Stage 14).
 *
 * Grounded in:
 * - Apple Human Interface Guidelines (iOS/iPadOS edge gestures, macOS ⌘ conventions)
 * - Google Android Material & System Gesture Navigation (edge back zones, 3-button nav)
 * - Microsoft Windows & Fluent keyboard accessibility conventions (Ctrl, Esc, Tab, Arrows)
 *
 * SAFETY & ACCESSIBILITY GUARANTEES:
 * - Never overrides native browser/OS shortcuts (refresh, close tab, address bar, zoom, copy/paste).
 * - Never fires single-key shortcuts while typing inside inputs, textareas, selects, or contenteditable.
 * - Never triggers horizontal swipes from iOS/Android system edge zones (<28px) or iPhone bottom home bar (<24px).
 * - Never triggers accidental swipes during normal vertical form scrolling (strict angle discrimination).
 * - Never silently deletes, overwrites, submits, or shares clinical data via any gesture or shortcut.
 */

import {
  resolveEffectiveReducedMotion,
  triggerPlatformHaptic,
  type HapticEventType,
  type MotionPreferenceMode,
} from '@casequill/ui';

export type InteractionPlatform =
  | 'mac'
  | 'windows'
  | 'linux'
  | 'ios'
  | 'ipados'
  | 'android'
  | 'other';

export interface PlatformCapabilities {
  platform: InteractionPlatform;
  platformLabel: string;
  modifierKey: 'meta' | 'ctrl';
  modifierSymbol: '⌘' | 'Ctrl';
  altSymbol: '⌥' | 'Alt';
  shiftSymbol: '⇧' | 'Shift';
  hasTouch: boolean;
  isCoarsePointer: boolean;
  hasHover: boolean;
  prefersReducedMotion: boolean;
  supportsVibration: boolean;
  supportsClipboard: boolean;
}

export type ShortcutActionId =
  | 'command_palette'
  | 'save_checkpoint'
  | 'new_case'
  | 'primary_context_action'
  | 'shortcut_help'
  | 'undo_action'
  | 'close_overlay'
  | 'nav_today'
  | 'nav_cases'
  | 'nav_learn'
  | 'nav_account'
  | 'slide_prev'
  | 'slide_next'
  | 'timer_toggle';

export type ShortcutCategory =
  | 'Navigation & Search'
  | 'Case Actions'
  | 'Viva Presentation'
  | 'Help & Overlays';

export interface ShortcutDefinition {
  id: ShortcutActionId;
  label: string;
  description: string;
  category: ShortcutCategory;
  /** Canonical portable combo using `Mod` for ⌘ (Mac/iPad) or Ctrl (Win/Linux), e.g. `Mod+K` */
  defaultCombo: string;
  /** Optional browser-safe secondary combo (e.g. Alt+N when browser reserves Ctrl/Cmd+N) */
  fallbackCombo?: string;
  customizable: boolean;
  allowInInputs: boolean;
  safetyNote?: string;
}

export const CASEQUILL_SHORTCUT_DEFINITIONS: ReadonlyArray<ShortcutDefinition> = [
  {
    id: 'command_palette',
    label: 'Command Palette & Quick Search',
    description: 'Search drafts, jump between screens, or run any safe workspace command.',
    category: 'Navigation & Search',
    defaultCombo: 'Mod+K',
    customizable: true,
    allowInInputs: true,
  },
  {
    id: 'save_checkpoint',
    label: 'Verify Safe Local Save',
    description: 'Confirms your current draft checkpoint is safely written to local device storage.',
    category: 'Case Actions',
    defaultCombo: 'Mod+S',
    customizable: true,
    allowInInputs: true,
  },
  {
    id: 'new_case',
    label: 'Create New Medicine Long Case',
    description: 'Starts a fresh local Long Case draft (Alt+N also supported if your browser reserves Ctrl/⌘+N).',
    category: 'Case Actions',
    defaultCombo: 'Mod+N',
    fallbackCombo: 'Alt+N',
    customizable: true,
    allowInInputs: false,
    safetyNote: 'Some browsers reserve Ctrl/⌘+N for a new window; Alt+N always works in-page.',
  },
  {
    id: 'primary_context_action',
    label: 'Contextual Primary Action',
    description: 'Advances to the next Capture section (or opens Case Sheet / selected case) safely.',
    category: 'Case Actions',
    defaultCombo: 'Mod+Enter',
    customizable: true,
    allowInInputs: true,
  },
  {
    id: 'undo_action',
    label: 'Undo Last Reversible Action',
    description: 'Reverses the most recent archive, complaint reorder, or fact-state change when not typing.',
    category: 'Case Actions',
    defaultCombo: 'Mod+Z',
    customizable: false,
    allowInInputs: false,
    safetyNote: 'Native text undo remains untouched inside text fields.',
  },
  {
    id: 'shortcut_help',
    label: 'Open Shortcuts & Gestures Guide',
    description: 'Opens the searchable shortcut reference, platform guide, and interactive gesture tester.',
    category: 'Help & Overlays',
    defaultCombo: '?',
    customizable: false,
    allowInInputs: false,
  },
  {
    id: 'close_overlay',
    label: 'Close Dialog, Sheet or Menu',
    description: 'Safely closes open modals, bottom sheets, context menus, or search popovers.',
    category: 'Help & Overlays',
    defaultCombo: 'Escape',
    customizable: false,
    allowInInputs: true,
  },
  {
    id: 'nav_today',
    label: 'Go to Today Desk',
    description: 'Switches to the Today overview tab.',
    category: 'Navigation & Search',
    defaultCombo: 'Alt+1',
    customizable: true,
    allowInInputs: false,
  },
  {
    id: 'nav_cases',
    label: 'Go to Your Cases',
    description: 'Switches to the Cases list and split preview.',
    category: 'Navigation & Search',
    defaultCombo: 'Alt+2',
    customizable: true,
    allowInInputs: false,
  },
  {
    id: 'nav_learn',
    label: 'Go to Learn & Samples',
    description: 'Switches to the Learn tab and practice guides.',
    category: 'Navigation & Search',
    defaultCombo: 'Alt+3',
    customizable: true,
    allowInInputs: false,
  },
  {
    id: 'nav_account',
    label: 'Go to Account & Preferences',
    description: 'Switches to Settings, Privacy & Shortcut Preferences.',
    category: 'Navigation & Search',
    defaultCombo: 'Alt+4',
    customizable: true,
    allowInInputs: false,
  },
  {
    id: 'slide_prev',
    label: 'Previous Presentation Slide',
    description: 'Moves to the previous viva slide when in Timed Presentation mode.',
    category: 'Viva Presentation',
    defaultCombo: 'ArrowLeft',
    customizable: false,
    allowInInputs: false,
  },
  {
    id: 'slide_next',
    label: 'Next Presentation Slide',
    description: 'Advances to the next viva slide when in Timed Presentation mode.',
    category: 'Viva Presentation',
    defaultCombo: 'ArrowRight',
    customizable: false,
    allowInInputs: false,
  },
  {
    id: 'timer_toggle',
    label: 'Start / Pause Viva Timer',
    description: 'Starts or pauses the 3 / 7 / 15-minute presentation countdown when not typing.',
    category: 'Viva Presentation',
    defaultCombo: 'Space',
    customizable: false,
    allowInInputs: false,
  },
];

/**
 * Browser and operating-system reserved shortcuts that CaseQuill will NEVER allow
 * users or components to override.
 */
export const RESERVED_BROWSER_COMBOS: ReadonlySet<string> = new Set([
  'Mod+R',
  'Mod+Shift+R',
  'Mod+W',
  'Mod+Shift+W',
  'Mod+T',
  'Mod+Shift+T',
  'Mod+L',
  'Mod+C',
  'Mod+V',
  'Mod+X',
  'Mod+A',
  'Mod+P',
  'Mod+Q',
  'Mod+H',
  'Mod+M',
  'Mod+0',
  'Mod+=',
  'Mod++',
  'Mod+-',
  'Alt+ArrowLeft',
  'Alt+ArrowRight',
  'F5',
  'F11',
  'F12',
]);

export interface InteractionPreferences {
  hintsEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotionMode?: MotionPreferenceMode;
  dismissedHints: string[];
  customBindings: Partial<Record<ShortcutActionId, string>>;
}

const PREFS_STORAGE_KEY = 'casequill_interaction_prefs_v1';

export const DEFAULT_INTERACTION_PREFERENCES: InteractionPreferences = {
  hintsEnabled: true,
  hapticsEnabled: true,
  reducedMotionMode: 'system',
  dismissedHints: [],
  customBindings: {},
};

export function applyMotionPreferenceToDocument(mode: MotionPreferenceMode = 'system'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const osPrefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const effectiveReduced = resolveEffectiveReducedMotion(mode, osPrefersReduced);

  root.classList.toggle('cq-reduced-motion', effectiveReduced);
  root.classList.toggle('cq-motion-force-standard', mode === 'no-preference');
}

export interface DetectionSignals {
  userAgent?: string;
  platform?: string;
  uaDataPlatform?: string;
  maxTouchPoints?: number;
  coarsePointer?: boolean;
  hasHover?: boolean;
  prefersReducedMotion?: boolean;
  supportsVibration?: boolean;
  supportsClipboard?: boolean;
}

/**
 * Pure capability-first platform detector (easy to unit-test across all OS combinations).
 */
export function detectPlatformFromSignals(signals: DetectionSignals): PlatformCapabilities {
  const ua = (signals.userAgent ?? '').toLowerCase();
  const plat = (signals.uaDataPlatform ?? signals.platform ?? '').toLowerCase();
  const touchPoints = signals.maxTouchPoints ?? 0;
  const hasTouch = touchPoints > 0 || Boolean(signals.coarsePointer);

  let platform: InteractionPlatform = 'other';

  if (plat.includes('android') || ua.includes('android')) {
    platform = 'android';
  } else if (ua.includes('iphone') || ua.includes('ipod')) {
    platform = 'ios';
  } else if (
    ua.includes('ipad') ||
    ((plat.includes('mac') || ua.includes('macintosh')) && touchPoints > 1)
  ) {
    platform = 'ipados';
  } else if (plat.includes('mac') || ua.includes('mac os x') || ua.includes('macintosh')) {
    platform = 'mac';
  } else if (plat.includes('win') || ua.includes('windows')) {
    platform = 'windows';
  } else if (plat.includes('linux') || ua.includes('linux') || ua.includes('cros')) {
    platform = 'linux';
  }

  const usesAppleModifier = platform === 'mac' || platform === 'ipados' || platform === 'ios';

  const labelMap: Record<InteractionPlatform, string> = {
    mac: 'macOS',
    windows: 'Windows',
    linux: 'Linux / ChromeOS',
    ios: 'iPhone (iOS)',
    ipados: 'iPad (iPadOS)',
    android: 'Android',
    other: 'Web Browser',
  };

  return {
    platform,
    platformLabel: labelMap[platform],
    modifierKey: usesAppleModifier ? 'meta' : 'ctrl',
    modifierSymbol: usesAppleModifier ? '⌘' : 'Ctrl',
    altSymbol: usesAppleModifier ? '⌥' : 'Alt',
    shiftSymbol: usesAppleModifier ? '⇧' : 'Shift',
    hasTouch,
    isCoarsePointer: Boolean(signals.coarsePointer),
    hasHover: signals.hasHover ?? !hasTouch,
    prefersReducedMotion: Boolean(signals.prefersReducedMotion),
    supportsVibration: Boolean(signals.supportsVibration),
    supportsClipboard: Boolean(signals.supportsClipboard),
  };
}

export function detectCurrentPlatformCapabilities(): PlatformCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return detectPlatformFromSignals({});
  }
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const mm = typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;
  return detectPlatformFromSignals({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    uaDataPlatform: nav.userAgentData?.platform,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    coarsePointer: mm ? mm('(pointer: coarse)').matches : false,
    hasHover: mm ? mm('(hover: hover)').matches : true,
    prefersReducedMotion: mm ? mm('(prefers-reduced-motion: reduce)').matches : false,
    supportsVibration: typeof navigator.vibrate === 'function',
    supportsClipboard: Boolean(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'),
  });
}

export function readInteractionPreferences(): InteractionPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_INTERACTION_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_INTERACTION_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<InteractionPreferences>;
    const reducedMotionMode: MotionPreferenceMode =
      parsed.reducedMotionMode === 'reduce' || parsed.reducedMotionMode === 'no-preference'
        ? parsed.reducedMotionMode
        : 'system';
    return {
      hintsEnabled: typeof parsed.hintsEnabled === 'boolean' ? parsed.hintsEnabled : true,
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      reducedMotionMode,
      dismissedHints: Array.isArray(parsed.dismissedHints)
        ? parsed.dismissedHints.filter((x): x is string => typeof x === 'string')
        : [],
      customBindings:
        parsed.customBindings && typeof parsed.customBindings === 'object'
          ? parsed.customBindings
          : {},
    };
  } catch {
    return { ...DEFAULT_INTERACTION_PREFERENCES };
  }
}

export function saveInteractionPreferences(
  patch: Partial<InteractionPreferences>,
): InteractionPreferences {
  const current = readInteractionPreferences();
  const next: InteractionPreferences = {
    hintsEnabled: patch.hintsEnabled ?? current.hintsEnabled,
    hapticsEnabled: patch.hapticsEnabled ?? current.hapticsEnabled,
    reducedMotionMode: patch.reducedMotionMode ?? current.reducedMotionMode ?? 'system',
    dismissedHints: patch.dismissedHints ?? current.dismissedHints,
    customBindings: patch.customBindings ?? current.customBindings,
  };
  if (typeof window !== 'undefined') {
    applyMotionPreferenceToDocument(next.reducedMotionMode);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('casequill:interaction-prefs-changed', { detail: next }));
    } catch {
      // Ignore storage quota / private mode failures safely
    }
  }
  return next;
}

export function dismissInteractionHint(hintId: string): InteractionPreferences {
  const current = readInteractionPreferences();
  if (current.dismissedHints.includes(hintId)) return current;
  return saveInteractionPreferences({
    dismissedHints: [...current.dismissedHints, hintId],
  });
}

export function isHintVisible(hintId: string, prefs: InteractionPreferences): boolean {
  return prefs.hintsEnabled && !prefs.dismissedHints.includes(hintId);
}

/**
 * Triggers gentle haptic feedback ONLY when supported (e.g. Android), enabled by user,
 * and reduced-motion is off. Never fakes vibration on iOS Safari or desktop browsers.
 */
export function triggerHapticFeedback(
  kind: HapticEventType = 'light',
  prefs?: InteractionPreferences,
): boolean {
  const resolved = prefs ?? readInteractionPreferences();
  const result = triggerPlatformHaptic(kind, {
    hapticsEnabled: resolved.hapticsEnabled,
    reducedMotionMode: resolved.reducedMotionMode,
  });
  return result.firedHardwareHaptic;
}

/**
 * Normalizes a combo string like `mod+shift+k` -> `Mod+Shift+K`.
 */
export function normalizeComboString(raw: string): string {
  const parts = raw
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';

  const mods: string[] = [];
  let key = '';
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'mod' || lower === 'cmd' || lower === 'command' || lower === 'meta' || lower === 'ctrl' || lower === 'control') {
      if (!mods.includes('Mod')) mods.push('Mod');
    } else if (lower === 'alt' || lower === 'option') {
      if (!mods.includes('Alt')) mods.push('Alt');
    } else if (lower === 'shift') {
      if (!mods.includes('Shift')) mods.push('Shift');
    } else if (lower === 'esc' || lower === 'escape') {
      key = 'Escape';
    } else if (lower === 'enter' || lower === 'return') {
      key = 'Enter';
    } else if (lower === 'space' || part === ' ') {
      key = 'Space';
    } else if (lower === 'arrowleft') {
      key = 'ArrowLeft';
    } else if (lower === 'arrowright') {
      key = 'ArrowRight';
    } else if (lower === 'arrowup') {
      key = 'ArrowUp';
    } else if (lower === 'arrowdown') {
      key = 'ArrowDown';
    } else if (part.length === 1) {
      key = part.toUpperCase();
    } else {
      key = part;
    }
  }

  const orderedMods = ['Mod', 'Alt', 'Shift'].filter((m) => mods.includes(m));
  return key ? [...orderedMods, key].join('+') : '';
}

export function getActiveComboForAction(
  actionId: ShortcutActionId,
  prefs: InteractionPreferences,
): string {
  const def = CASEQUILL_SHORTCUT_DEFINITIONS.find((d) => d.id === actionId);
  if (!def) return '';
  const custom = prefs.customBindings[actionId];
  return custom && def.customizable ? normalizeComboString(custom) : def.defaultCombo;
}

/**
 * Formats a portable combo string into platform-accurate visual labels (e.g. `⌘K` vs `Ctrl + K`).
 */
export function formatShortcutForPlatform(
  combo: string,
  caps: Pick<PlatformCapabilities, 'modifierSymbol' | 'altSymbol' | 'shiftSymbol' | 'platform'>,
): string {
  if (!combo) return '';
  const isApple = caps.platform === 'mac' || caps.platform === 'ipados' || caps.platform === 'ios';
  const tokens = combo.split('+').map((token) => {
    if (token === 'Mod') return caps.modifierSymbol;
    if (token === 'Alt') return caps.altSymbol;
    if (token === 'Shift') return caps.shiftSymbol;
    if (token === 'Enter') return isApple ? '↵' : 'Enter';
    if (token === 'Escape') return 'Esc';
    if (token === 'ArrowLeft') return '←';
    if (token === 'ArrowRight') return '→';
    return token;
  });
  return isApple ? tokens.join(' ') : tokens.join(' + ');
}

export interface KeyEventLike {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/**
 * Converts a live KeyboardEvent into a portable combo string using the detected platform modifier.
 */
export function keyEventToPortableCombo(
  ev: KeyEventLike,
  modifierKey: 'meta' | 'ctrl',
): string {
  const k = ev.key;
  if (k === 'Meta' || k === 'Control' || k === 'Alt' || k === 'Shift') return '';

  const hasMod = modifierKey === 'meta' ? ev.metaKey : ev.ctrlKey;
  if (ev.shiftKey && !hasMod && !ev.altKey && (k === '?' || k === '/')) {
    return '?';
  }
  const mods: string[] = [];
  if (hasMod) mods.push('Mod');
  if (ev.altKey) mods.push('Alt');
  // Avoid adding Shift for '?' since '?' inherently requires Shift on US keyboards
  if (ev.shiftKey && k !== '?') mods.push('Shift');

  let normalizedKey = k;
  if (k === ' ') normalizedKey = 'Space';
  else if (k.length === 1 && k !== '?') normalizedKey = k.toUpperCase();

  return mods.length > 0 ? `${mods.join('+')}+${normalizedKey}` : normalizedKey;
}

/**
 * Validates whether a user-proposed custom shortcut is safe (not browser-reserved, has modifier, no duplicate).
 */
export function validateCustomShortcut(
  actionId: ShortcutActionId,
  proposedRaw: string,
  prefs: InteractionPreferences,
): { ok: true; normalized: string } | { ok: false; reason: string } {
  const def = CASEQUILL_SHORTCUT_DEFINITIONS.find((d) => d.id === actionId);
  if (!def || !def.customizable) {
    return { ok: false, reason: 'This core shortcut is fixed for accessibility consistency.' };
  }

  const normalized = normalizeComboString(proposedRaw);
  if (!normalized) {
    return { ok: false, reason: 'Press a modifier (Ctrl/⌘ or Alt) plus a key.' };
  }

  if (!normalized.includes('Mod+') && !normalized.includes('Alt+')) {
    return {
      ok: false,
      reason: 'Custom shortcuts must include Ctrl/⌘ or Alt so they never interfere with typing.',
    };
  }

  if (RESERVED_BROWSER_COMBOS.has(normalized)) {
    return {
      ok: false,
      reason: `${normalized} is reserved by your browser or operating system and cannot be overridden.`,
    };
  }

  for (const other of CASEQUILL_SHORTCUT_DEFINITIONS) {
    if (other.id === actionId) continue;
    const otherCombo = getActiveComboForAction(other.id, prefs);
    if (otherCombo === normalized) {
      return {
        ok: false,
        reason: `Already assigned to "${other.label}". Choose another combination.`,
      };
    }
  }

  return { ok: true, normalized };
}

/**
 * Returns true if the event target is an active text-editing element where single-key shortcuts must not fire.
 */
export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
  };
  if (el.isContentEditable) return true;
  if (el.getAttribute?.('contenteditable') === 'true') return true;
  const tag = (el.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function matchShortcutAction(
  ev: KeyEventLike,
  target: EventTarget | null,
  caps: PlatformCapabilities,
  prefs: InteractionPreferences,
): ShortcutActionId | null {
  const editing = isEditableEventTarget(target);
  const combo = keyEventToPortableCombo(ev, caps.modifierKey);
  if (!combo || RESERVED_BROWSER_COMBOS.has(combo)) return null;

  // Also check cross-modifier fallback (e.g. Ctrl+K on a Mac external Windows keyboard if Meta wasn't pressed)
  const altModCombo =
    !ev.metaKey && caps.modifierKey === 'meta' && ev.ctrlKey
      ? keyEventToPortableCombo(ev, 'ctrl')
      : null;

  for (const def of CASEQUILL_SHORTCUT_DEFINITIONS) {
    if (editing && !def.allowInInputs) continue;
    const activeCombo = getActiveComboForAction(def.id, prefs);
    const matchesPrimary = combo === activeCombo || (altModCombo !== null && altModCombo === activeCombo);
    const matchesFallback =
      Boolean(def.fallbackCombo) &&
      (combo === def.fallbackCombo || (altModCombo !== null && altModCombo === def.fallbackCombo));
    if (matchesPrimary || matchesFallback) {
      return def.id;
    }
  }
  return null;
}

/* ============================================================================
 * SAFE TOUCH GESTURE GEOMETRY & OS EDGE GUARDS (iOS & Android)
 * ============================================================================ */

export const OS_HORIZONTAL_EDGE_GUARD_PX = 28;
export const IOS_BOTTOM_HOME_GUARD_PX = 24;

export interface TouchGestureSample {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  viewportWidth: number;
  viewportHeight: number;
  elapsedMs: number;
}

/**
 * Protects iOS swipe-back, Android edge back gesture zones, and iPhone bottom home indicator.
 */
export function isInSystemEdgeZone(
  startX: number,
  startY: number,
  viewportWidth: number,
  viewportHeight: number,
): boolean {
  if (startX <= OS_HORIZONTAL_EDGE_GUARD_PX) return true;
  if (viewportWidth > 0 && startX >= viewportWidth - OS_HORIZONTAL_EDGE_GUARD_PX) return true;
  if (viewportHeight > 0 && startY >= viewportHeight - IOS_BOTTOM_HOME_GUARD_PX) return true;
  return false;
}

/**
 * Evaluates a touch drag for intentional horizontal swipe, rejecting vertical scroll and edge zones.
 */
export function evaluateHorizontalSwipe(
  sample: TouchGestureSample,
  minDistancePx = 56,
): 'left' | 'right' | null {
  if (
    isInSystemEdgeZone(
      sample.startX,
      sample.startY,
      sample.viewportWidth,
      sample.viewportHeight,
    )
  ) {
    return null;
  }
  if (sample.elapsedMs > 900) return null;

  const dx = sample.endX - sample.startX;
  const dy = sample.endY - sample.startY;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  // Strict horizontal dominance prevents accidental misfires while scrolling clinical forms
  if (absX < minDistancePx) return null;
  if (absX <= absY * 1.6) return null;

  return dx < 0 ? 'left' : 'right';
}

/**
 * Evaluates pull-to-refresh only when list scrollTop is 0 and gesture is strongly vertical downward.
 */
export function evaluatePullToRefresh(
  dx: number,
  dy: number,
  scrollTop: number,
  thresholdPx = 72,
): { ready: boolean; progress: number } {
  if (scrollTop > 2 || dy <= 0) {
    return { ready: false, progress: 0 };
  }
  if (Math.abs(dy) <= Math.abs(dx) * 1.6) {
    return { ready: false, progress: 0 };
  }
  const progress = Math.min(1, dy / thresholdPx);
  return { ready: dy >= thresholdPx, progress };
}

/**
 * Evaluates swipe-down-to-dismiss on eligible bottom sheets.
 */
export function evaluateSheetDismissDrag(
  dx: number,
  dy: number,
  thresholdPx = 84,
): boolean {
  if (dy < thresholdPx) return false;
  return dy > Math.abs(dx) * 1.4;
}

/**
 * Reorders an array immutably (used for touch drag-and-drop & keyboard Up/Down complaint sorting).
 */
export function reorderArrayItems<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}
