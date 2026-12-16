// Storage abstraction. Local dev uses JSON files under .data/; the Wix deploy uses Wix Data
// collections behind the same interface (PLAN.md 16.2).
declare const __STEP_LOCAL__: boolean;

export interface FindOpts { sort?: string; desc?: boolean; limit?: number; gt?: { field: string; value: number } }
export interface Store {
  get<T>(coll: string, id: string): Promise<T | null>;
  put<T extends { id: string }>(coll: string, item: T): Promise<void>;
  insertMany<T extends { id: string }>(coll: string, items: T[]): Promise<void>;
  find<T>(coll: string, where?: Record<string, string | number | boolean>, opts?: FindOpts): Promise<T[]>;
  remove(coll: string, id: string): Promise<void>;
}

const g = globalThis as unknown as { __stepStore?: Promise<Store>; __stepLocks?: Map<string, Promise<unknown>> };

export function getStore(): Promise<Store> {
  if (!g.__stepStore) {
    // Local mode (npm run dev:local) keeps data in .data/; the Wix build uses Wix Data.
    g.__stepStore = __STEP_LOCAL__ ? import('./fileStore').then((m) => new m.FileStore()) : import('./wixStore').then((m) => new m.WixStore());
  }
  return g.__stepStore;
}

/** Serialise work on the same key (one run) so parallel requests cannot overwrite each other. */
export async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const locks = (g.__stepLocks ??= new Map());
  const prev = locks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((r) => (release = r));
  const chain = prev.then(() => next);
  locks.set(key, chain);
  await prev.catch(() => {});
  try { return await fn(); } finally {
    release();
    if (locks.get(key) === chain) locks.delete(key);
  }
}
