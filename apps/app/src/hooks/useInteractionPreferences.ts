import { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
    const onChanged = () => setPrefs(readInteractionPreferences());
    window.addEventListener('casequill:interaction-prefs-changed', onChanged);
    window.addEventListener('storage', onChanged);
    return () => {
      window.removeEventListener('casequill:interaction-prefs-changed', onChanged);
      window.removeEventListener('storage', onChanged);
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
