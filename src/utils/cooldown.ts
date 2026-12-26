/**
 * In-memory TTL map that prunes expired entries automatically so
 * cooldowns and transient UI state never leak memory.
 */
export class ExpiringMap<T> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  set(key: string, value: T, ttlMs: number): void {
    this.prune();
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  remainingMs(key: string): number {
    const entry = this.store.get(key);
    if (!entry) return 0;
    const remaining = entry.expiresAt - Date.now();
    if (remaining <= 0) {
      this.store.delete(key);
      return 0;
    }
    return remaining;
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  prune(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }
}

export const exploreCooldowns = new ExpiringMap<true>();
export const encounterCooldowns = new ExpiringMap<true>();
