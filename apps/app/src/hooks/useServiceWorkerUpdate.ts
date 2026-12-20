import { useCallback, useEffect, useRef, useState } from 'react';

export interface ServiceWorkerUpdateState {
  updateAvailable: boolean;
  applyingUpdate: boolean;
  swRegistered: boolean;
  applyUpdateSafely: (hasActiveUnsavedCapture: boolean) => void;
  dismissUpdateNotice: () => void;
}

/**
 * Safe Service Worker update hook (Stage 9 §13).
 * Never force-refreshes during active clinical capture; waits for explicit user confirmation.
 */
export function useServiceWorkerUpdate(): ServiceWorkerUpdateState {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [swRegistered, setSwRegistered] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const applyingUpdateRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let active = true;
    const onControllerChange = () => {
      if (applyingUpdateRef.current) {
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    void navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (!active || !reg) return;
        setSwRegistered(true);
        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
            }
          });
        });
      })
      .catch(() => {
        // Ignore restricted iframe SW errors
      });

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const applyUpdateSafely = useCallback(
    (hasActiveUnsavedCapture: boolean) => {
      if (!waitingWorker || hasActiveUnsavedCapture) return;
      applyingUpdateRef.current = true;
      setApplyingUpdate(true);
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    },
    [waitingWorker],
  );

  const dismissUpdateNotice = useCallback(() => {
    setWaitingWorker(null);
  }, []);

  return {
    updateAvailable: Boolean(waitingWorker),
    applyingUpdate,
    swRegistered,
    applyUpdateSafely,
    dismissUpdateNotice,
  };
}
