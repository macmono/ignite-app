/**
 * Remembers recent failures per key and says when to hold off retrying.
 * Pure (the caller passes the time), so it is easy to test.
 */
export function createBackoff(waitMs: number) {
  const failedAt = new Map<string, number>();
  return {
    /** True if `key` failed less than `waitMs` ago. */
    blocked(key: string, now: number): boolean {
      const t = failedAt.get(key);
      if (t === undefined) return false;
      if (now - t < waitMs) return true;
      failedAt.delete(key);
      return false;
    },
    failed(key: string, now: number) {
      failedAt.set(key, now);
    },
    succeeded(key: string) {
      failedAt.delete(key);
    },
  };
}
