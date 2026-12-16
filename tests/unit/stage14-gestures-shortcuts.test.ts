import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CASEQUILL_SHORTCUT_DEFINITIONS,
  DEFAULT_INTERACTION_PREFERENCES,
  IOS_BOTTOM_HOME_GUARD_PX,
  OS_HORIZONTAL_EDGE_GUARD_PX,
  RESERVED_BROWSER_COMBOS,
  detectPlatformFromSignals,
  evaluateHorizontalSwipe,
  evaluatePullToRefresh,
  evaluateSheetDismissDrag,
  formatShortcutForPlatform,
  getActiveComboForAction,
  isEditableEventTarget,
  isHintVisible,
  isInSystemEdgeZone,
  keyEventToPortableCombo,
  matchShortcutAction,
  normalizeComboString,
  reorderArrayItems,
  validateCustomShortcut,
} from '../../apps/app/src/lib/interaction-manager.ts';

describe('Stage 14 — Universal Smart Gestures & Keyboard Shortcut Engine', () => {
  describe('Platform detection & automatic OS modifier formatting', () => {
    it('detects macOS and renders Command (⌘) / Option (⌥) symbols automatically', () => {
      const mac = detectPlatformFromSignals({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        platform: 'MacIntel',
        maxTouchPoints: 0,
      });
      expect(mac.platform).toBe('mac');
      expect(mac.modifierKey).toBe('meta');
      expect(mac.modifierSymbol).toBe('⌘');
      expect(formatShortcutForPlatform('Mod+K', mac)).toBe('⌘ K');
      expect(formatShortcutForPlatform('Mod+Enter', mac)).toBe('⌘ ↵');
      expect(formatShortcutForPlatform('Alt+1', mac)).toBe('⌥ 1');
    });

    it('detects Windows and renders Ctrl / Alt symbols automatically', () => {
      const win = detectPlatformFromSignals({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        platform: 'Win32',
        maxTouchPoints: 0,
      });
      expect(win.platform).toBe('windows');
      expect(win.modifierKey).toBe('ctrl');
      expect(win.modifierSymbol).toBe('Ctrl');
      expect(formatShortcutForPlatform('Mod+K', win)).toBe('Ctrl + K');
      expect(formatShortcutForPlatform('Mod+Enter', win)).toBe('Ctrl + Enter');
      expect(formatShortcutForPlatform('Alt+2', win)).toBe('Alt + 2');
    });

    it('detects desktop-class iPadOS (MacIntel + maxTouchPoints > 1) as Apple touch + ⌘ keyboard', () => {
      const ipad = detectPlatformFromSignals({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        platform: 'MacIntel',
        maxTouchPoints: 5,
        coarsePointer: true,
      });
      expect(ipad.platform).toBe('ipados');
      expect(ipad.hasTouch).toBe(true);
      expect(ipad.modifierKey).toBe('meta');
      expect(ipad.modifierSymbol).toBe('⌘');
    });

    it('detects Android and iPhone touch devices accurately', () => {
      const android = detectPlatformFromSignals({
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
        platform: 'Linux armv8l',
        maxTouchPoints: 5,
        coarsePointer: true,
        supportsVibration: true,
      });
      expect(android.platform).toBe('android');
      expect(android.hasTouch).toBe(true);
      expect(android.modifierKey).toBe('ctrl');
      expect(android.supportsVibration).toBe(true);

      const iphone = detectPlatformFromSignals({
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)',
        platform: 'iPhone',
        maxTouchPoints: 5,
        coarsePointer: true,
        supportsVibration: false,
      });
      expect(iphone.platform).toBe('ios');
      expect(iphone.hasTouch).toBe(true);
      expect(iphone.supportsVibration).toBe(false);
    });
  });

  describe('Shortcut matching, input safety & reserved browser shortcut protection', () => {
    const winCaps = detectPlatformFromSignals({
      userAgent: 'Windows NT 10.0',
      platform: 'Win32',
    });
    const macCaps = detectPlatformFromSignals({
      userAgent: 'Macintosh; Intel Mac OS X',
      platform: 'MacIntel',
    });

    it('matches Command Palette on Ctrl+K (Windows) and Cmd+K (macOS)', () => {
      expect(
        matchShortcutAction(
          { key: 'k', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false },
          null,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBe('command_palette');

      expect(
        matchShortcutAction(
          { key: 'k', ctrlKey: false, metaKey: true, altKey: false, shiftKey: false },
          null,
          macCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBe('command_palette');
    });

    it('supports Alt+N as browser-safe fallback for creating a new case', () => {
      expect(
        matchShortcutAction(
          { key: 'n', ctrlKey: false, metaKey: false, altKey: true, shiftKey: false },
          null,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBe('new_case');
    });

    it('never triggers single-key or app-level Undo shortcuts while typing inside editable fields', () => {
      const fakeInput = { tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget;
      const fakeTextarea = { tagName: 'TEXTAREA', isContentEditable: false } as unknown as EventTarget;
      const fakeEditable = { tagName: 'DIV', isContentEditable: true } as unknown as EventTarget;

      expect(isEditableEventTarget(fakeInput)).toBe(true);
      expect(isEditableEventTarget(fakeTextarea)).toBe(true);
      expect(isEditableEventTarget(fakeEditable)).toBe(true);
      expect(isEditableEventTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);

      // '?' must NOT open shortcuts guide while typing inside an input
      expect(
        matchShortcutAction(
          { key: '?', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true },
          fakeInput,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBeNull();

      // Ctrl+Z must preserve native text undo inside a textarea
      expect(
        matchShortcutAction(
          { key: 'z', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false },
          fakeTextarea,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBeNull();

      // Command Palette (Ctrl+K) and Escape still work cleanly from inputs
      expect(
        matchShortcutAction(
          { key: 'k', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false },
          fakeInput,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBe('command_palette');
      expect(
        matchShortcutAction(
          { key: 'Escape', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false },
          fakeInput,
          winCaps,
          DEFAULT_INTERACTION_PREFERENCES,
        ),
      ).toBe('close_overlay');
    });

    it('blocks reserved browser/OS shortcuts from matching or being assigned as custom bindings', () => {
      for (const reserved of ['Mod+R', 'Mod+W', 'Mod+T', 'Mod+L', 'Mod+C', 'Mod+V', 'Mod+X', 'Mod+A', 'Mod+0', 'Mod+-']) {
        expect(RESERVED_BROWSER_COMBOS.has(reserved)).toBe(true);
        const check = validateCustomShortcut(
          'command_palette',
          reserved,
          DEFAULT_INTERACTION_PREFERENCES,
        );
        expect(check.ok).toBe(false);
      }

      // Single key without modifier is rejected for custom shortcuts
      const singleKeyCheck = validateCustomShortcut(
        'command_palette',
        'K',
        DEFAULT_INTERACTION_PREFERENCES,
      );
      expect(singleKeyCheck.ok).toBe(false);

      // Duplicate assignment to another active shortcut is rejected
      const dupCheck = validateCustomShortcut(
        'command_palette',
        'Mod+S',
        DEFAULT_INTERACTION_PREFERENCES,
      );
      expect(dupCheck.ok).toBe(false);

      // Valid non-conflicting custom shortcut succeeds
      const validCheck = validateCustomShortcut(
        'command_palette',
        'Mod+Shift+P',
        DEFAULT_INTERACTION_PREFERENCES,
      );
      expect(validCheck).toEqual({ ok: true, normalized: 'Mod+Shift+P' });

      const customPrefs = {
        ...DEFAULT_INTERACTION_PREFERENCES,
        customBindings: { command_palette: 'Mod+Shift+P' },
      };
      expect(getActiveComboForAction('command_palette', customPrefs)).toBe('Mod+Shift+P');
    });

    it('normalizes key combinations and portable key events consistently', () => {
      expect(normalizeComboString('cmd + shift + p')).toBe('Mod+Shift+P');
      expect(
        keyEventToPortableCombo(
          { key: '?', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true },
          'ctrl',
        ),
      ).toBe('?');
      expect(CASEQUILL_SHORTCUT_DEFINITIONS.length).toBeGreaterThanOrEqual(12);
    });
  });

  describe('Touch gesture geometry, OS edge guards & safe reordering', () => {
    it('protects iOS/Android side back edges (28px) and iPhone bottom home indicator (24px)', () => {
      expect(isInSystemEdgeZone(OS_HORIZONTAL_EDGE_GUARD_PX - 4, 300, 390, 844)).toBe(true);
      expect(isInSystemEdgeZone(390 - OS_HORIZONTAL_EDGE_GUARD_PX + 2, 300, 390, 844)).toBe(true);
      expect(isInSystemEdgeZone(200, 844 - IOS_BOTTOM_HOME_GUARD_PX + 4, 390, 844)).toBe(true);
      expect(isInSystemEdgeZone(195, 420, 390, 844)).toBe(false);
    });

    it('evaluates intentional horizontal swipes while rejecting edge zones and vertical scrolling', () => {
      // Valid left swipe in safe center area
      expect(
        evaluateHorizontalSwipe({
          startX: 280,
          startY: 360,
          endX: 180,
          endY: 372,
          viewportWidth: 390,
          viewportHeight: 844,
          elapsedMs: 220,
        }),
      ).toBe('left');

      // Rejected when starting inside Android/iOS left edge back zone
      expect(
        evaluateHorizontalSwipe({
          startX: 12,
          startY: 360,
          endX: 160,
          endY: 365,
          viewportWidth: 390,
          viewportHeight: 844,
          elapsedMs: 200,
        }),
      ).toBeNull();

      // Rejected during vertical clinical form scrolling
      expect(
        evaluateHorizontalSwipe({
          startX: 200,
          startY: 300,
          endX: 130,
          endY: 420,
          viewportWidth: 390,
          viewportHeight: 844,
          elapsedMs: 250,
        }),
      ).toBeNull();
    });

    it('evaluates pull-to-refresh only at top of list and swipe-down sheet dismiss cleanly', () => {
      expect(evaluatePullToRefresh(4, 80, 0)).toEqual({ ready: true, progress: 1 });
      expect(evaluatePullToRefresh(4, 80, 45)).toEqual({ ready: false, progress: 0 });
      expect(evaluatePullToRefresh(70, 80, 0)).toEqual({ ready: false, progress: 0 });

      expect(evaluateSheetDismissDrag(10, 96)).toBe(true);
      expect(evaluateSheetDismissDrag(10, 40)).toBe(false);
      expect(evaluateSheetDismissDrag(95, 96)).toBe(false);
    });

    it('immutably reorders presenting complaints and respects dismissed discovery hints', () => {
      const complaints = ['Chest pain', 'Dyspnoea', 'Palpitations'];
      const moved = reorderArrayItems(complaints, 0, 2);
      expect(moved).toEqual(['Dyspnoea', 'Palpitations', 'Chest pain']);
      expect(complaints).toEqual(['Chest pain', 'Dyspnoea', 'Palpitations']);

      expect(isHintVisible('cases-gestures', DEFAULT_INTERACTION_PREFERENCES)).toBe(true);
      expect(
        isHintVisible('cases-gestures', {
          ...DEFAULT_INTERACTION_PREFERENCES,
          dismissedHints: ['cases-gestures'],
        }),
      ).toBe(false);
      expect(
        isHintVisible('cases-gestures', {
          ...DEFAULT_INTERACTION_PREFERENCES,
          hintsEnabled: false,
        }),
      ).toBe(false);
    });
  });

  describe('Viewport pinch-to-zoom accessibility guarantee', () => {
    it('preserves native browser pinch-to-zoom in index.html', () => {
      const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
      expect(html).toContain('name="viewport"');
      expect(html).not.toMatch(/user-scalable\s*=\s*no/i);
      expect(html).not.toMatch(/maximum-scale\s*=\s*1(\.0)?\b/i);
    });
  });
});
