export interface KeyValueStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

interface CacheEnvelope<T> {
  version: number;
  cachedAt: number;
  data: T;
}

export class VersionedCache {
  private readonly keys = new Set<string>();

  constructor(
    private readonly store: KeyValueStore,
    private readonly schemaVersion = 1,
    private readonly now: () => number = () => Date.now(),
  ) {}

  async write<T>(key: string, data: T): Promise<void> {
    this.keys.add(key);
    const envelope: CacheEnvelope<T> = {
      version: this.schemaVersion,
      cachedAt: this.now(),
      data,
    };
    await this.store.setItem(key, JSON.stringify(envelope));
  }

  async read<T>(key: string, maxAgeMs?: number): Promise<{ data: T; stale: boolean } | null> {
    const raw = await this.store.getItem(key);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw) as CacheEnvelope<T>;
      if (parsed.version !== this.schemaVersion) {
        await this.store.removeItem(key);
        return null;
      }
      const ageMs = this.now() - parsed.cachedAt;
      const stale = maxAgeMs !== undefined && ageMs > maxAgeMs;
      return { data: parsed.data, stale };
    } catch {
      await this.store.removeItem(key);
      return null;
    }
  }

  async clearAll(extraKeys: string[] = []): Promise<void> {
    const targets = new Set([...this.keys, ...extraKeys]);
    await Promise.all(Array.from(targets).map((k) => this.store.removeItem(k)));
    this.keys.clear();
  }
}
