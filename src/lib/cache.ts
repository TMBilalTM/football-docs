type CacheEntry<T> = {
  expiresAt: number;
  payload: T;
};

const store = new Map<string, CacheEntry<unknown>>();

/**
 * Lightweight in-memory cache to keep API-Football requests below the daily quota.
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number,
): Promise<T> {
  const cached = store.get(key);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload as T;
  }

  const payload = await fetcher();
  store.set(key, { payload, expiresAt: Date.now() + ttlMs });
  return payload;
}

export function purgeCache(key?: string) {
  if (key) {
    store.delete(key);
    return;
  }
  store.clear();
}

export function cacheSnapshot() {
  return {
    keys: store.size,
  };
}
