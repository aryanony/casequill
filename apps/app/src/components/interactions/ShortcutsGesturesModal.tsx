import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Hand,
  Keyboard,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  CASEQUILL_SHORTCUT_DEFINITIONS,
  DEFAULT_INTERACTION_PREFERENCES,
  evaluateHorizontalSwipe,
  formatShortcutForPlatform,
  getActiveComboForAction,
  keyEventToPortableCombo,
  triggerHapticFeedback,
  validateCustomShortcut,
  type InteractionPlatform,
  type InteractionPreferences,
  type PlatformCapabilities,
  type ShortcutActionId,
} from '../../lib/interaction-manager.ts';
import { GestureBottomSheet } from './GestureBottomSheet.tsx';

export interface ShortcutsGesturesModalProps {
  open: boolean;
  onClose: () => void;
  caps: PlatformCapabilities;
  prefs: InteractionPreferences;
  onUpdatePrefs: (patch: Partial<InteractionPreferences>) => void;
  onResetHints: () => void;
}

type GuidePlatformView = 'mac' | 'windows' | 'ios' | 'android';

function defaultPlatformTab(platform: InteractionPlatform): GuidePlatformView {
  if (platform === 'mac') return 'mac';
  if (platform === 'ios' || platform === 'ipados') return 'ios';
  if (platform === 'android') return 'android';
  return 'windows';
}

/**
 * Clean, lightweight inline SVG illustrations for CaseQuill touch gestures (zero external assets).
 */
const GestureIllustrationSvg: React.FC<{
  kind: 'swipe_section' | 'swipe_card' | 'pull_refresh' | 'sheet_dismiss' | 'long_press' | 'drag_reorder';
}> = ({ kind }) => {
  return (
    <svg
      width="56"
      height="44"
      viewBox="0 0 56 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/50 text-[#0F6B66] dark:text-[#72C8C0]"
    >
      {kind === 'swipe_section' && (
        <>
          <rect x="10" y="9" width="36" height="26" rx="5" stroke="currentColor" strokeWidth="1.75" opacity="0.4" />
          <path d="M18 22H38M33 17L38 22L33 27M23 17L18 22L23 27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'swipe_card' && (
        <>
          <rect x="7" y="12" width="30" height="20" rx="4" stroke="currentColor" strokeWidth="1.75" />
          <rect x="40" y="14" width="9" height="16" rx="3" fill="currentColor" opacity="0.3" />
          <path d="M28 22H14M18 18L14 22L18 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'pull_refresh' && (
        <>
          <line x1="12" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="1.75" opacity="0.4" strokeLinecap="round" />
          <path d="M28 14V32M22 26L28 32L34 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'sheet_dismiss' && (
        <>
          <path d="M10 34V18C10 14.7 12.7 12 16 12H40C43.3 12 46 14.7 46 18V34" stroke="currentColor" strokeWidth="1.75" opacity="0.45" />
          <line x1="22" y1="17" x2="34" y2="17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M28 22V33M24 29L28 33L32 29" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'long_press' && (
        <>
          <circle cx="28" cy="22" r="12" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.55" />
          <circle cx="28" cy="22" r="5" fill="currentColor" />
        </>
      )}
      {kind === 'drag_reorder' && (
        <>
          <rect x="10" y="9" width="36" height="10" rx="3" stroke="currentColor" strokeWidth="1.75" />
          <rect x="10" y="25" width="36" height="10" rx="3" stroke="currentColor" strokeWidth="1.75" opacity="0.4" />
          <circle cx="16" cy="14" r="1.2" fill="currentColor" />
          <circle cx="20" cy="14" r="1.2" fill="currentColor" />
          <path d="M38 14V30M35 27L38 30L41 27" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
};

const TOUCH_GESTURE_CARDS: ReadonlyArray<{
  id: string;
  kind: 'swipe_section' | 'swipe_card' | 'pull_refresh' | 'sheet_dismiss' | 'long_press' | 'drag_reorder';
  title: string;
  where: string;
  how: string;
  visibleAlternative: string;
}> = [
  {
    id: 'swipe_section',
    kind: 'swipe_section',
    title: 'Swipe Between Adjacent Sections & Slides',
    where: 'Case Capture & Viva Presentation',
    how: 'Swipe horizontally from the middle of the screen (28px edge zones stay reserved for iOS/Android system back).',
    visibleAlternative: 'Previous / Next buttons & top tabs',
  },
  {
    id: 'swipe_card',
    kind: 'swipe_card',
    title: 'Swipe Left on a Case Card',
    where: 'Your Cases List',
    how: 'Swipe left to reveal non-destructive Copy & Archive actions. Never auto-deletes any clinical draft.',
    visibleAlternative: 'Always-visible Copy & Archive buttons',
  },
  {
    id: 'pull_refresh',
    kind: 'pull_refresh',
    title: 'Pull Down to Refresh Drafts',
    where: 'Top of Your Cases List',
    how: 'Pull down smoothly from the top of the list to refresh IndexedDB drafts & sync queue status.',
    visibleAlternative: 'Refresh button in Cases header',
  },
  {
    id: 'sheet_dismiss',
    kind: 'sheet_dismiss',
    title: 'Swipe Down to Dismiss Bottom Sheets',
    where: 'Command Palette & Guides on Mobile',
    how: 'Drag down on the top grab handle of any bottom sheet to close it comfortably one-handed.',
    visibleAlternative: 'Close (×) button or Esc key',
  },
  {
    id: 'long_press',
    kind: 'long_press',
    title: 'Long-Press / Right-Click Quick Menu',
    where: 'Case Cards & Practice Samples',
    how: 'Hold a case card for half a second on touch screens — or right-click on desktop — for quick actions.',
    visibleAlternative: 'Inline action buttons on every card',
  },
  {
    id: 'drag_reorder',
    kind: 'drag_reorder',
    title: 'Drag to Reorder Chief Complaints',
    where: 'Capture → Presenting Complaints',
    how: 'Drag the handle beside a complaint to sort symptoms chronologically before presentation.',
    visibleAlternative: 'Move Up / Move Down arrow buttons',
  },
];

export const ShortcutsGesturesModal: React.FC<ShortcutsGesturesModalProps> = ({
  open,
  onClose,
  caps,
  prefs,
  onUpdatePrefs,
  onResetHints,
}) => {
  const [platformView, setPlatformView] = useState<GuidePlatformView>(() =>
    defaultPlatformTab(caps.platform),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [recordingActionId, setRecordingActionId] = useState<ShortcutActionId | null>(null);
  const [customFeedback, setCustomFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Interactive gesture sandbox state
  const [sandboxStatus, setSandboxStatus] = useState<string>(
    'Try swiping left/right, double-tapping, or pressing & holding the practice pad below.',
  );
  const [sandboxCount, setSandboxCount] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; ts: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  const previewCaps = useMemo(() => {
    const isApple = platformView === 'mac' || platformView === 'ios';
    return {
      platform: platformView,
      modifierSymbol: (isApple ? '⌘' : 'Ctrl') as '⌘' | 'Ctrl',
      altSymbol: (isApple ? '⌥' : 'Alt') as '⌥' | 'Alt',
      shiftSymbol: (isApple ? '⇧' : 'Shift') as '⇧' | 'Shift',
    };
  }, [platformView]);

  const filteredShortcuts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CASEQUILL_SHORTCUT_DEFINITIONS;
    return CASEQUILL_SHORTCUT_DEFINITIONS.filter((s) => {
      const formatted = formatShortcutForPlatform(
        getActiveComboForAction(s.id, prefs),
        previewCaps,
      );
      return (
        s.label.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        formatted.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, prefs, previewCaps]);

  const handleRecordKeyDown = (actionId: ShortcutActionId, e: React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setRecordingActionId(null);
      return;
    }
    const combo = keyEventToPortableCombo(e, caps.modifierKey);
    if (!combo) return;

    const validation = validateCustomShortcut(actionId, combo, prefs);
    if (!validation.ok) {
      setCustomFeedback({ kind: 'err', text: validation.reason });
      return;
    }

    onUpdatePrefs({
      customBindings: {
        ...prefs.customBindings,
        [actionId]: validation.normalized,
      },
    });
    setRecordingActionId(null);
    setCustomFeedback({
      kind: 'ok',
      text: `Saved ${formatShortcutForPlatform(validation.normalized, previewCaps)} cleanly.`,
    });
    triggerHapticFeedback('success', prefs);
  };

  const handleResetShortcuts = () => {
    onUpdatePrefs({ customBindings: { ...DEFAULT_INTERACTION_PREFERENCES.customBindings } });
    setRecordingActionId(null);
    setCustomFeedback({ kind: 'ok', text: 'Restored default CaseQuill keyboard shortcuts.' });
  };

  const recordSandboxEvent = (message: string) => {
    setSandboxCount((c) => c + 1);
    setSandboxStatus(message);
    triggerHapticFeedback('light', prefs);
  };

  const isTouchPlatform = platformView === 'ios' || platformView === 'android';

  return (
    <GestureBottomSheet
      open={open}
      onClose={onClose}
      title="Smart Gestures & Keyboard Shortcuts"
      subtitle={`Detected device: ${caps.platformLabel} (${caps.modifierSymbol} primary modifier · Native zoom & OS back always preserved)`}
      testId="shortcuts-gestures-modal"
      maxWidthClass="max-w-3xl"
    >
      <div className="p-4 sm:p-6 space-y-6">
        {/* Platform Selector + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Choose platform guide"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F4] dark:bg-[#0B171D]"
          >
            {(
              [
                { id: 'mac', label: 'macOS (⌘)' },
                { id: 'windows', label: 'Windows / Linux' },
                { id: 'ios', label: 'iPhone / iPad' },
                { id: 'android', label: 'Android' },
              ] as Array<{ id: GuidePlatformView; label: string }>
            ).map((tab) => {
              const active = platformView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`platform-guide-tab-${tab.id}`}
                  onClick={() => setPlatformView(tab.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap text-center transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] shadow-xs'
                      : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-64">
            <Search
              className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="shortcut-reference-search" className="sr-only">
              Search shortcuts
            </label>
            <input
              id="shortcut-reference-search"
              data-testid="shortcut-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shortcuts..."
              className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>
        </div>

        {/* Platform-Specific OS Guidance Note */}
        <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 text-xs text-[#364954] dark:text-[#CBD7DD] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {platformView === 'ios' &&
              'iPhone & iPad Safe Zones: CaseQuill leaves 28px side margins and 24px above the bottom Home Indicator untouched so Safari swipe-back, app switching, Pinch-to-Zoom, and Home Screen PWA gestures always work natively. External iPad keyboards automatically use ⌘ shortcuts.'}
            {platformView === 'android' &&
              'Android Navigation Safe: CaseQuill respects Android system edge-back zones (28px left/right), three-button navigation, hardware Back button history, pinch-to-zoom, and gentle vibration feedback where enabled.'}
            {platformView === 'mac' &&
              'macOS Native Feel: CaseQuill automatically uses Command (⌘) conventions while preserving native macOS text editing (⌘C/V/X/A/Z inside inputs), browser tabs (⌘T/W/R/L), trackpad scrolling, and VoiceOver navigation.'}
            {platformView === 'windows' &&
              'Windows & Linux Conventions: CaseQuill uses standard Ctrl shortcuts while keeping browser refresh (Ctrl+R), close tab (Ctrl+W), address bar (Ctrl+L), zoom (Ctrl +/-), and native text editing completely untouched.'}
          </p>
        </div>

        {/* Touch Gestures Section (Shown First on iOS/Android, Second on Desktop) */}
        <section aria-label="Touch gestures reference" className={isTouchPlatform ? 'order-1 space-y-3' : 'space-y-3'}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
              <Hand className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              <span>Touch Gestures &amp; Visible Alternatives</span>
            </h3>
            <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
              Every gesture has a visible button
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TOUCH_GESTURE_CARDS.map((card) => (
              <div
                key={card.id}
                className="rounded-xl bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex items-start gap-3"
              >
                <GestureIllustrationSvg kind={card.kind} />
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    {card.title}
                  </div>
                  <div className="text-[11px] font-medium text-[#0F6B66] dark:text-[#72C8C0]">
                    {card.where}
                  </div>
                  <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                    {card.how}
                  </p>
                  <div className="text-[11px] text-[#364954] dark:text-[#CBD7DD]">
                    Button fallback: <span className="font-semibold">{card.visibleAlternative}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Gesture Practice Sandbox */}
          <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Interactive Gesture Practice Pad (Safe Sandbox)
              </div>
              <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                Gestures tested: {sandboxCount}
              </span>
            </div>
            <div
              role="region"
              aria-label="Interactive gesture sandbox"
              data-testid="gesture-sandbox-pad"
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (!t) return;
                touchStartRef.current = { x: t.clientX, y: t.clientY, ts: Date.now() };
                longPressTimerRef.current = window.setTimeout(() => {
                  recordSandboxEvent('Long-press detected — contextual quick menu would open.');
                  touchStartRef.current = null;
                }, 480);
              }}
              onTouchMove={(e) => {
                const s = touchStartRef.current;
                const t = e.touches[0];
                if (!s || !t) return;
                if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10 && longPressTimerRef.current) {
                  window.clearTimeout(longPressTimerRef.current);
                  longPressTimerRef.current = null;
                }
              }}
              onTouchEnd={(e) => {
                if (longPressTimerRef.current) {
                  window.clearTimeout(longPressTimerRef.current);
                  longPressTimerRef.current = null;
                }
                const s = touchStartRef.current;
                const t = e.changedTouches[0];
                touchStartRef.current = null;
                if (!s || !t) return;
                const dir = evaluateHorizontalSwipe({
                  startX: s.x,
                  startY: s.y,
                  endX: t.clientX,
                  endY: t.clientY,
                  viewportWidth: window.innerWidth,
                  viewportHeight: window.innerHeight,
                  elapsedMs: Date.now() - s.ts,
                });
                if (dir === 'left') {
                  recordSandboxEvent('Swipe Left detected — reveals Copy / Archive or advances slide.');
                } else if (dir === 'right') {
                  recordSandboxEvent('Swipe Right detected — returns to previous section or slide.');
                } else if (Math.hypot(t.clientX - s.x, t.clientY - s.y) < 12) {
                  const now = Date.now();
                  if (now - lastTapRef.current < 320) {
                    recordSandboxEvent('Double-tap detected — starts/pauses viva timer or opens draft.');
                    lastTapRef.current = 0;
                  } else {
                    lastTapRef.current = now;
                  }
                }
              }}
              onDoubleClick={() =>
                recordSandboxEvent('Double-click / Double-tap detected — quick toggle action.')
              }
              onContextMenu={(e) => {
                e.preventDefault();
                recordSandboxEvent('Right-click detected — contextual case menu opens cleanly.');
              }}
              className="rounded-xl border border-dashed border-[#0F6B66]/50 dark:border-[#72C8C0]/50 bg-white dark:bg-[#112028] p-4 text-center space-y-2.5 select-none"
            >
              <p
                data-testid="gesture-sandbox-status"
                className="text-xs font-medium text-[#172B36] dark:text-[#E2ECEF]"
              >
                {sandboxStatus}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    recordSandboxEvent('Swipe Left simulated — reveals non-destructive Copy & Archive.')
                  }
                  className="min-h-[36px] px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold"
                >
                  Test Swipe Left
                </button>
                <button
                  type="button"
                  onClick={() =>
                    recordSandboxEvent('Long-Press / Right-Click simulated — opens safe quick menu.')
                  }
                  className="min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
                >
                  Test Quick Menu
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Searchable Keyboard Shortcuts + Inline Customization */}
        <section aria-label="Keyboard shortcuts reference" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              <span>Keyboard Shortcuts ({previewCaps.modifierSymbol} Conventions)</span>
            </h3>
            <button
              type="button"
              onClick={handleResetShortcuts}
              data-testid="reset-shortcuts-btn"
              className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>

          {customFeedback && (
            <div
              role="status"
              data-testid="shortcut-custom-feedback"
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                customFeedback.kind === 'ok'
                  ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE]'
                  : 'bg-[#FCEDEA] dark:bg-[#5C1C18]/70 text-[#8C261F] dark:text-[#FECACA]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{customFeedback.text}</span>
            </div>
          )}

          <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] overflow-hidden">
            {filteredShortcuts.map((def) => {
              const activeCombo = getActiveComboForAction(def.id, prefs);
              const isRecording = recordingActionId === def.id;
              return (
                <div
                  key={def.id}
                  className="p-3 bg-white dark:bg-[#0B171D] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {def.label}
                      <span className="font-normal text-[#526571] dark:text-[#A3B4BE] ml-2">
                        · {def.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug">
                      {def.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isRecording ? (
                      <input
                        type="text"
                        readOnly
                        autoFocus
                        aria-label={`Press new shortcut for ${def.label}`}
                        data-testid={`shortcut-record-input-${def.id}`}
                        value="Press keys (Esc to cancel)..."
                        onKeyDown={(e) => handleRecordKeyDown(def.id, e)}
                        onBlur={() => setRecordingActionId(null)}
                        className="w-44 min-h-[34px] px-2.5 rounded-lg border-2 border-[#0F6B66] bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE]"
                      />
                    ) : (
                      <kbd className="px-2.5 py-1 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#112028] font-mono-code text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {formatShortcutForPlatform(activeCombo, previewCaps)}
                      </kbd>
                    )}

                    {def.customizable && !isRecording && (
                      <button
                        type="button"
                        data-testid={`customize-shortcut-${def.id}`}
                        onClick={() => {
                          setCustomFeedback(null);
                          setRecordingActionId(def.id);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:border-[#0F6B66]"
                      >
                        Customize
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hints & Haptics Preferences */}
        <section
          aria-label="Gesture and shortcut preferences"
          className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3"
        >
          <h3 className="font-headline text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <span>Discovery Hints &amp; Tactile Feedback</span>
          </h3>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 text-xs text-[#172B36] dark:text-[#E2ECEF] cursor-pointer">
              <input
                type="checkbox"
                data-testid="toggle-gesture-hints"
                checked={prefs.hintsEnabled}
                onChange={(e) => onUpdatePrefs({ hintsEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#0F6B66]"
              />
              <span>Show gentle first-use shortcut &amp; gesture hints</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-[#172B36] dark:text-[#E2ECEF] cursor-pointer">
              <input
                type="checkbox"
                data-testid="toggle-haptics"
                checked={prefs.hapticsEnabled}
                onChange={(e) => onUpdatePrefs({ hapticsEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#0F6B66]"
              />
              <span>
                Enable subtle haptic feedback{' '}
                {!caps.supportsVibration ? '(unsupported on this browser)' : ''}
              </span>
            </label>
          </div>

          {prefs.dismissedHints.length > 0 && (
            <button
              type="button"
              onClick={onResetHints}
              className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
            >
              Show dismissed first-use tips again ({prefs.dismissedHints.length} dismissed)
            </button>
          )}
        </section>
      </div>
    </GestureBottomSheet>
  );
};
