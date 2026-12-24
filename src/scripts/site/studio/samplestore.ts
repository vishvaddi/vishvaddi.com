// Imported and recorded audio lives in IndexedDB: localStorage is far too small
// for it. Projects saved in localStorage refer to each sound by key.

const DB_NAME = "vishamp-samples";
const STORE = "samples";
const KEEP_UNUSED_MS = 24 * 60 * 60 * 1000;

interface SampleRecord { data: string; at: number }

const keyByData = new Map<string, string>();
const stored = new Set<string>();

export function sampleKey(data: string): string {
  let key = keyByData.get(data);
  if (!key) {
    key = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    keyByData.set(data, key);
  }
  return key;
}

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onblocked = () => reject(new Error("Sample storage is blocked"));
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(request ? request.result : undefined); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export async function storeSamples(sounds: Iterable<string>): Promise<void> {
  const fresh = [...new Set(sounds)].filter((data) => !stored.has(sampleKey(data)));
  if (!fresh.length) return;
  await withStore("readwrite", (store) => { fresh.forEach((data) => store.put({ data, at: Date.now() } satisfies SampleRecord, sampleKey(data))); });
  fresh.forEach((data) => stored.add(sampleKey(data)));
}

export async function loadSamples(keys: Iterable<string>): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  const wanted = [...new Set(keys)];
  if (!wanted.length) return found;
  await withStore("readonly", (store) => {
    wanted.forEach((key) => {
      const get = store.get(key) as IDBRequest<SampleRecord | undefined>;
      get.onsuccess = () => {
        if (!get.result) return;
        found.set(key, get.result.data);
        keyByData.set(get.result.data, key);
        stored.add(key);
      };
    });
  });
  return found;
}

/** Drops sounds no saved project mentions. Recent ones stay, in case another tab is mid-save. */
export async function pruneSamples(savedProjects: string): Promise<void> {
  await withStore("readwrite", (store) => {
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      const { at } = row.value as SampleRecord;
      if (Date.now() - at > KEEP_UNUSED_MS && !savedProjects.includes(`"${String(row.key)}"`)) row.delete();
      row.continue();
    };
  });
}
