import { useCallback, useEffect, useState } from 'react';
import {
  inspectPlatformCapabilities,
  shouldShowIosInstallHint,
  type PlatformCapabilitySummary,
} from '../lib/pwa-capabilities.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VISIT_COUNT_KEY = 'casequill_visit_count_v1';
const IOS_HINT_DISMISSED_KEY = 'casequill_ios_hint_dismissed_v1';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [capabilities, setCapabilities] = useState<PlatformCapabilitySummary>(() =>
    inspectPlatformCapabilities(),
  );
  const [visitCount, setVisitCount] = useState<number>(1);
  const [iosHintDismissed, setIosHintDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setCapabilities(inspectPlatformCapabilities());

    try {
      const prev = Number(window.localStorage.getItem(VISIT_COUNT_KEY) || '0');
      const next = Number.isFinite(prev) ? prev + 1 : 1;
      window.localStorage.setItem(VISIT_COUNT_KEY, String(next));
      setVisitCount(next);
      setIosHintDismissed(window.localStorage.getItem(IOS_HINT_DISMISSED_KEY) === 'true');
    } catch {
      setVisitCount(1);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setCapabilities(inspectPlatformCapabilities());
    };

    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = () => setCapabilities(inspectPlatformCapabilities());

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    standaloneQuery?.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      standaloneQuery?.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setCapabilities(inspectPlatformCapabilities());
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const dismissIosHint = useCallback(() => {
    setIosHintDismissed(true);
    try {
      window.localStorage.setItem(IOS_HINT_DISMISSED_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    canPromptInstall: Boolean(deferredPrompt) && !capabilities.isStandalone,
    isInstalled: capabilities.isStandalone,
    isIos: capabilities.isIos,
    isAndroid: capabilities.isAndroid,
    platform: capabilities.platform,
    capabilities,
    showSubtleIosHint: shouldShowIosInstallHint({
      isIos: capabilities.isIos,
      isStandalone: capabilities.isStandalone,
      visitCount,
      dismissed: iosHintDismissed,
    }),
    dismissIosHint,
    promptInstall,
  };
}
