import type { RepoData } from "./types";

/** Swappable cache interface (in-memory now; Redis-compatible shape later). */
export interface CacheStore {
  get(key: string): Promise<RepoData | null>;
  set(key: string, value: RepoData, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

interface CacheEntry {
  value: RepoData;
  expiresAt: number;
}

export class InMemoryCache implements CacheStore {
  private store = new Map<string, CacheEntry>();

  async get(key: string): Promise<RepoData | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: RepoData, ttlSeconds: number): Promise<void> {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }
}

export function repoCacheKey(
  owner: string,
  repo: string,
  options?: { historyMonths?: number },
): string {
  const base = `repo:${owner.toLowerCase()}/${repo.toLowerCase()}`;
  if (options?.historyMonths && options.historyMonths > 0) {
    return `${base}:history:${options.historyMonths}m`;
  }
  return base;
}

/** Default TTL: 1 hour. */
export const DEFAULT_CACHE_TTL_SECONDS = 60 * 60;

let singleton: CacheStore | null = null;

export function getCache(): CacheStore {
  if (!singleton) singleton = new InMemoryCache();
  return singleton;
}

/** Test helper. */
export function resetCache(store?: CacheStore): void {
  singleton = store ?? new InMemoryCache();
}
