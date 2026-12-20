import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyMotionPreferenceToDocument,
  detectCurrentPlatformCapabilities,
  dismissInteractionHint,
  readInteractionPreferences,
  saveInteractionPreferences,
  type InteractionPreferences,
  type PlatformCapabilities,
} from '../lib/interaction-manager.ts';

export function useInteractionPreferences(): {
  caps: PlatformCapabilities;
  prefs: InteractionPreferences;
  updatePrefs: (patch: Partial<InteractionPreferences>) => void;
  dismissHint: (hintId: string) => void;
  resetHints: () => void;
} {
  const caps = useMemo(() => detectCurrentPlatformCapabilities(), []);
  const [prefs, setPrefs] = useState<InteractionPreferences>(() => readInteractionPreferences());

  useEffect(() => {
    const syncMotion = () => {
      const current = readInteractionPreferences();
      applyMotionPreferenceToDocument(current.reducedMotionMode);
    };
    syncMotion();

    const onChanged = () => {
      const next = readInteractionPreferences();
      applyMotionPreferenceToDocument(next.reducedMotionMode);
      setPrefs(next);
    };
    const mm =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    window.addEventListener('casequill:interaction-prefs-changed', onChanged);
    window.addEventListener('storage', onChanged);
    mm?.addEventListener?.('change', syncMotion);
    return () => {
      window.removeEventListener('casequill:interaction-prefs-changed', onChanged);
      window.removeEventListener('storage', onChanged);
      mm?.removeEventListener?.('change', syncMotion);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<InteractionPreferences>) => {
    const next = saveInteractionPreferences(patch);
    setPrefs(next);
  }, []);

  const dismissHint = useCallback((hintId: string) => {
    const next = dismissInteractionHint(hintId);
    setPrefs(next);
  }, []);

  const resetHints = useCallback(() => {
    const next = saveInteractionPreferences({ hintsEnabled: true, dismissedHints: [] });
    setPrefs(next);
  }, []);

  return { caps, prefs, updatePrefs, dismissHint, resetHints };
}
