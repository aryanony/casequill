import React from 'react';
import { getLocalSaveHealthLabel, getSaveStateLabel } from '@casequill/domain';
import type { LocalSaveHealth, SaveStateCode } from '@casequill/schemas';
import {
  AlertTriangle,
  CloudCheck,
  Copy,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

export interface SaveStateIndicatorProps {
  state: SaveStateCode;
  healthState?: LocalSaveHealth;
  isPersistent?: boolean;
  className?: string;
}

/**
 * Renders exact PRD Section 5 save-state labels paired with an icon (never color alone, never ambiguous "Saved").
 * Optionally overrides display when active saving, save failure, or storage quota warning occurs.
 */
export const SaveStateIndicator: React.FC<SaveStateIndicatorProps> = ({
  state,
  healthState,
  isPersistent,
  className = '',
}) => {
  const useHealthOverride =
    healthState === 'saving' ||
    healthState === 'save_failed' ||
    healthState === 'storage_nearly_full';

  const label = useHealthOverride
    ? getLocalSaveHealthLabel(healthState)
    : getSaveStateLabel(state);

  const toneClasses: Record<SaveStateCode, string> = {
    saved_on_phone: 'text-[#084E4A] dark:text-[#D2F2EE]',
    syncing: 'text-[#1E4768] dark:text-[#D6EBFA]',
    synced: 'text-[#0E4B3B] dark:text-[#C8F5E6]',
    sync_paused: 'text-[#526571] dark:text-[#A3B4BE]',
    sync_needs_attention: 'text-[#6B4208] dark:text-[#F0B865]',
    conflict_saved_as_copy: 'text-[#7A2822] dark:text-[#F29D96]',
  };

  const healthToneClasses: Record<LocalSaveHealth, string> = {
    idle: toneClasses.saved_on_phone,
    saving: 'text-[#1E4768] dark:text-[#D6EBFA]',
    saved_on_device: toneClasses.saved_on_phone,
    save_failed: 'text-[#7A2822] dark:text-[#F29D96]',
    storage_nearly_full: 'text-[#6B4208] dark:text-[#F0B865]',
  };

  const Icon =
    healthState === 'saving'
      ? RefreshCw
      : healthState === 'save_failed' || healthState === 'storage_nearly_full'
        ? AlertTriangle
        : state === 'saved_on_phone'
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

  const isSpinning = healthState === 'saving' || (!useHealthOverride && state === 'syncing');

  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="save-state-indicator"
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
        useHealthOverride && healthState ? healthToneClasses[healthState] : toneClasses[state]
      } ${className}`}
    >
      <Icon
        className={`w-3.5 h-3.5 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{label}</span>
      {isPersistent && (
        <span
          title="Browser marked storage persistent (eviction-resistant)"
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A]/70 text-[10px] font-semibold text-[#084E4A] dark:text-[#D2F2EE]"
        >
          <ShieldCheck className="w-2.5 h-2.5" aria-hidden="true" />
          Persistent
        </span>
      )}
    </span>
  );
};

