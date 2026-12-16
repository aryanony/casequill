import React from 'react';
import { getSaveStateLabel } from '@casequill/domain';
import type { SaveStateCode } from '@casequill/schemas';
import { Smartphone, RefreshCw, CloudCheck, PauseCircle, AlertTriangle, Copy } from 'lucide-react';

export interface SaveStateIndicatorProps {
  state: SaveStateCode;
  className?: string;
}

/**
 * Renders exact PRD Section 5 save-state labels paired with an icon (never color alone, never ambiguous "Saved").
 */
export const SaveStateIndicator: React.FC<SaveStateIndicatorProps> = ({ state, className = '' }) => {
  const label = getSaveStateLabel(state);

  const toneClasses: Record<SaveStateCode, string> = {
    saved_on_phone: 'text-[#084E4A] dark:text-[#D2F2EE]',
    syncing: 'text-[#1E4768] dark:text-[#D6EBFA]',
    synced: 'text-[#0E4B3B] dark:text-[#C8F5E6]',
    sync_paused: 'text-[#526571] dark:text-[#A3B4BE]',
    sync_needs_attention: 'text-[#6B4208] dark:text-[#F0B865]',
    conflict_saved_as_copy: 'text-[#7A2822] dark:text-[#F29D96]',
  };

  const Icon =
    state === 'saved_on_phone'
      ? Smartphone
      : state === 'syncing'
        ? RefreshCw
        : state === 'synced'
          ? CloudCheck
          : state === 'sync_paused'
            ? PauseCircle
            : state === 'conflict_saved_as_copy'
              ? Copy
              : AlertTriangle;

  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="save-state-indicator"
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${toneClasses[state]} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
