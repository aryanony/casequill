import { useEffect, useRef } from 'react';

export const FLUSH_PENDING_DRAFTS_EVENT = 'casequill:flush-pending-drafts';

interface PendingTask {
  timer: ReturnType<typeof setTimeout>;
  commit: () => void;
}

/**
 * Pure, framework-agnostic debounced commit controller.
 * Coalesces rapid typing per field key while guaranteeing synchronous flush
 * on blur, tab switch, section switch, pagehide, visibilitychange, and unmount.
 */
export class DebouncedCommitController {
  private readonly pending = new Map<string, PendingTask>();
  private readonly delayMs: number;

  constructor(delayMs = 250) {
    this.delayMs = Math.max(0, delayMs);
  }

  schedule(key: string, commit: () => void): void {
    const existing = this.pending.get(key);
    if (existing) {
      clearTimeout(existing.timer);
    }
    const timer = setTimeout(() => {
      this.pending.delete(key);
      commit();
    }, this.delayMs);
    this.pending.set(key, { timer, commit });
  }

  flushKey(key: string): boolean {
    const task = this.pending.get(key);
    if (!task) return false;
    clearTimeout(task.timer);
    this.pending.delete(key);
    task.commit();
    return true;
  }

  flushAll(): number {
    if (this.pending.size === 0) return 0;
    const entries = Array.from(this.pending.values());
    this.pending.clear();
    for (const task of entries) {
      clearTimeout(task.timer);
      task.commit();
    }
    return entries.length;
  }

  cancelKey(key: string): void {
    const task = this.pending.get(key);
    if (!task) return;
    clearTimeout(task.timer);
    this.pending.delete(key);
  }

  cancelAll(): void {
    for (const task of this.pending.values()) {
      clearTimeout(task.timer);
    }
    this.pending.clear();
  }

  hasPending(key?: string): boolean {
    return key ? this.pending.has(key) : this.pending.size > 0;
  }

  get pendingCount(): number {
    return this.pending.size;
  }
}

export function dispatchFlushPendingDrafts(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FLUSH_PENDING_DRAFTS_EVENT));
  }
}

/**
 * React hook owning a DebouncedCommitController bound cleanly to browser
 * lifecycle flush events and component unmount.
 */
export function useDebouncedFieldBuffer(delayMs = 250): DebouncedCommitController {
  const controllerRef = useRef<DebouncedCommitController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new DebouncedCommitController(delayMs);
  }

  useEffect(() => {
    const controller = controllerRef.current!;

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        controller.flushAll();
      }
    };
    const onFlush = () => {
      controller.flushAll();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onFlush);
    window.addEventListener('beforeunload', onFlush);
    window.addEventListener(FLUSH_PENDING_DRAFTS_EVENT, onFlush);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onFlush);
      window.removeEventListener('beforeunload', onFlush);
      window.removeEventListener(FLUSH_PENDING_DRAFTS_EVENT, onFlush);
      controller.flushAll();
    };
  }, []);

  return controllerRef.current;
}
