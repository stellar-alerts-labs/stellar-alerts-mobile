import { describe, expect, it } from 'vitest';
import { VersionedCache, type KeyValueStore } from './cache';

function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: async (k) => map.get(k) ?? null,
    setItem: async (k, v) => {
      map.set(k, v);
    },
    removeItem: async (k) => {
      map.delete(k);
    },
  };
}

describe('VersionedCache', () => {
  it('writes and reads entries and flags stale items past maxAgeMs', async () => {
    let clock = 1_000_000;
    const store = createMemoryStore();
    const cache = new VersionedCache(store, 1, () => clock);

    await cache.write('payments', [{ id: 'p1' }]);
    const fresh = await cache.read<{ id: string }[]>('payments', 60_000);
    expect(fresh).toEqual({ data: [{ id: 'p1' }], stale: false });

    clock += 120_000;
    const stale = await cache.read<{ id: string }[]>('payments', 60_000);
    expect(stale).toEqual({ data: [{ id: 'p1' }], stale: true });
  });

  it('invalidates entries when schemaVersion changes', async () => {
    const store = createMemoryStore();
    const v1 = new VersionedCache(store, 1);
    await v1.write('wallets', [{ id: 'w1' }]);

    const v2 = new VersionedCache(store, 2);
    expect(await v2.read('wallets')).toBeNull();
  });

  it('clears all tracked entries on sign-out', async () => {
    const store = createMemoryStore();
    const cache = new VersionedCache(store, 1);

    await cache.write('wallets', ['w1']);
    await cache.write('payments', ['p1']);
    await cache.clearAll();

    expect(await cache.read('wallets')).toBeNull();
    expect(await cache.read('payments')).toBeNull();
  });
});
