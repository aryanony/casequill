import React from 'react';
import { Keyboard, Smartphone, X } from 'lucide-react';
import {
  formatShortcutForPlatform,
  getActiveComboForAction,
  isHintVisible,
  type InteractionPreferences,
  type PlatformCapabilities,
} from '../../lib/interaction-manager.ts';

export interface InteractionHintBannerProps {
  hintId: string;
  caps: PlatformCapabilities;
  prefs: InteractionPreferences;
  onDismiss: (hintId: string) => void;
  onOpenGuide: () => void;
  touchText?: string;
  desktopText?: string;
}

/**
 * Quiet, dismissible first-use discovery hint. Never reappears once dismissed.
 */
export const InteractionHintBanner: React.FC<InteractionHintBannerProps> = ({
  hintId,
  caps,
  prefs,
  onDismiss,
  onOpenGuide,
  touchText,
  desktopText,
}) => {
  if (!isHintVisible(hintId, prefs)) return null;

  const paletteKey = formatShortcutForPlatform(
    getActiveComboForAction('command_palette', prefs),
    caps,
  );
  const resolvedText = caps.isCoarsePointer
    ? touchText ??
      'Tip: Swipe left on a draft for Copy/Archive, pull down to refresh, or open the Gestures Guide.'
    : desktopText ??
      `Tip: Press ${paletteKey} for Command Palette or ? anytime to view & customize shortcuts.`;

  return (
    <div
      role="region"
      aria-label="Interaction shortcut tip"
      data-testid={`interaction-hint-${hintId}`}
      className="rounded-xl bg-[#E6F3F1]/75 dark:bg-[#084E4A]/45 border border-[#0F6B66]/20 dark:border-[#72C8C0]/25 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-[#084E4A] dark:text-[#D2F2EE]"
    >
      <div className="flex items-center gap-2 min-w-0">
        {caps.isCoarsePointer ? (
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Keyboard className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span className="leading-snug">{resolvedText}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenGuide}
          className="min-h-[32px] px-2.5 rounded-lg bg-white/80 dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] font-semibold hover:bg-white transition-colors"
        >
          Guide
        </button>
        <button
          type="button"
          onClick={() => onDismiss(hintId)}
          aria-label="Dismiss shortcut tip"
          data-testid={`dismiss-hint-${hintId}`}
          className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg hover:bg-black/10"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
