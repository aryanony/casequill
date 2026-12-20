/**
 * Bounded in-flight request deduplication and TTL memory cache for non-sensitive
 * read-only reference payloads (never used to cache private clinical case drafts).
 */

interface CacheEntry<T> {
  value: T;
  expiresAtMs: number;
}

export class NetworkResponseCache {
  private readonly entries = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly maxEntries: number;

  constructor(maxEntries = 100) {
    this.maxEntries = Math.max(10, maxEntries);
  }

  dedupeInFlight<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key) as Promise<T> | undefined;
    if (existing) {
      return existing;
    }
    const promise = loader().finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, promise);
    return promise;
  }

  async getOrFetch<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
    nowMs: number = Date.now(),
  ): Promise<T> {
    const cached = this.entries.get(key);
    if (cached && cached.expiresAtMs > nowMs) {
      return cached.value as T;
    }
    if (cached) {
      this.entries.delete(key);
    }

    return this.dedupeInFlight(key, async () => {
      const value = await loader();
      this.set(key, value, ttlMs, nowMs);
      return value;
    });
  }

  set<T>(key: string, value: T, ttlMs: number, nowMs: number = Date.now()): void {
    if (ttlMs <= 0) return;
    if (this.entries.size >= this.maxEntries && !this.entries.has(key)) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey !== undefined) {
        this.entries.delete(oldestKey);
      }
    }
    this.entries.set(key, {
      value,
      expiresAtMs: nowMs + ttlMs,
    });
  }

  invalidatePrefix(prefix: string): number {
    let removed = 0;
    for (const key of Array.from(this.entries.keys())) {
      if (key.startsWith(prefix)) {
        this.entries.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  clear(): void {
    this.entries.clear();
    this.inFlight.clear();
  }

  get size(): number {
    return this.entries.size;
  }

  get inFlightCount(): number {
    return this.inFlight.size;
  }
}

export function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

export const sharedReferenceCache = new NetworkResponseCache(120);
