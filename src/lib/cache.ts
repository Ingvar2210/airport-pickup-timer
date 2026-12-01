/**
 * A small in-memory cache with a time limit (TTL) for server code.
 *
 * Why: the flight API's free plan allows very few calls a month, so the
 * same flight must not be fetched again for every visitor or every refresh.
 *
 * - Values are kept for `ttlMs`, then fetched again on the next request.
 * - If several requests ask for the same key at once, only one load runs
 *   and they all wait for it ("request de-duplication").
 * - Failed loads are not cached, so the next request tries again.
 *
 * Note: the cache lives in the server's memory. On a serverless host each
 * running instance has its own copy, and it is emptied when the instance
 * restarts. That is fine for this project's traffic.
 */

type Entry<T> = {
  value: T;
  fetchedAt: number;
  expiresAt: number;
};

export type CacheResult<T> = {
  value: T;
  /** When the value was loaded (ms since epoch). */
  fetchedAt: number;
  /** True if the value came from the cache instead of a new load. */
  hit: boolean;
};

export type CacheOptions = {
  ttlMs: number;
  /** Oldest entries are dropped when the cache grows past this. */
  maxEntries?: number;
  /** Injectable clock, so tests can move time forward. */
  now?: () => number;
};

export function createCache<T>({
  ttlMs,
  maxEntries = 500,
  now = Date.now,
}: CacheOptions) {
  const store = new Map<string, Entry<T>>();
  const pending = new Map<string, Promise<Entry<T>>>();

  async function getOrLoad(
    key: string,
    load: () => Promise<T>,
  ): Promise<CacheResult<T>> {
    const cached = store.get(key);
    if (cached && cached.expiresAt > now()) {
      return { value: cached.value, fetchedAt: cached.fetchedAt, hit: true };
    }

    // Someone is already loading this key: wait for their result.
    const inFlight = pending.get(key);
    if (inFlight) {
      const entry = await inFlight;
      return { value: entry.value, fetchedAt: entry.fetchedAt, hit: true };
    }

    const loading = load().then((value) => {
      const fetchedAt = now();
      const entry = { value, fetchedAt, expiresAt: fetchedAt + ttlMs };
      store.delete(key); // re-insert so it counts as the newest entry
      store.set(key, entry);
      if (store.size > maxEntries) {
        // A Map keeps insertion order, so the first key is the oldest.
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      return entry;
    });

    pending.set(key, loading);
    try {
      const entry = await loading;
      return { value: entry.value, fetchedAt: entry.fetchedAt, hit: false };
    } finally {
      pending.delete(key);
    }
  }

  return {
    getOrLoad,
    /** Removes everything. Used by tests. */
    clear: () => {
      store.clear();
      pending.clear();
    },
  };
}
