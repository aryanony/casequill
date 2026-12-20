/**
 * Idle & Connection-Aware Chunk Prefetching (Stage 21).
 *
 * - Never prefetches when offline (`navigator.onLine === false`).
 * - Respects Data-Saver (`connection.saveData`) and slow 2G connections.
 * - Schedules via `requestIdleCallback` so first paint and user typing are never blocked.
 */

export interface NetworkConnectionHint {
  saveData?: boolean;
  effectiveType?: string;
}

export function shouldAllowIdlePrefetch(
  isOnline = typeof navigator !== 'undefined' ? navigator.onLine : false,
  connection?: NetworkConnectionHint | null,
): boolean {
  if (!isOnline) return false;
  const conn =
    connection ??
    (typeof navigator !== 'undefined'
      ? ((navigator as Navigator & { connection?: NetworkConnectionHint }).connection ?? null)
      : null);
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  return true;
}

function runWhenIdle(fn: () => void, timeoutMs = 1500): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(fn, { timeout: timeoutMs });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(fn, 220);
  return () => window.clearTimeout(timer);
}

let primaryPrefetched = false;
export function schedulePrimaryRoutePrefetch(): () => void {
  if (primaryPrefetched || !shouldAllowIdlePrefetch()) return () => {};
  return runWhenIdle(() => {
    if (primaryPrefetched || !shouldAllowIdlePrefetch()) return;
    primaryPrefetched = true;
    void import('../features/CasesListView.tsx');
    void import('../features/CaseWorkspace.tsx');
    void import('../features/LearnView.tsx');
  }, 2000);
}

let workspaceTabsPrefetched = false;
export function scheduleWorkspaceTabPrefetch(): () => void {
  if (workspaceTabsPrefetched || !shouldAllowIdlePrefetch()) return () => {};
  return runWhenIdle(() => {
    if (workspaceTabsPrefetched || !shouldAllowIdlePrefetch()) return;
    workspaceTabsPrefetched = true;
    void import('../features/CompletenessView.tsx');
    void import('../features/CaseSheetView.tsx');
    void import('../features/IsbarView.tsx');
    void import('../features/PresentationView.tsx');
    void import('../features/ExportView.tsx');
  }, 1800);
}
