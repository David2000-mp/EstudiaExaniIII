// Store: get(store,key), put(store,key,value), all(store) -> {key:value}, replaceAll({store:{key:value}}), names().
export const STORES = ['intentos', 'sesiones', 'temas', 'config', 'tarjetas'];

export function createMemoryStore() {
  let data = Object.fromEntries(STORES.map((s) => [s, {}]));
  return {
    async get(store, key) { return data[store]?.[key]; },
    async put(store, key, value) { (data[store] ||= {})[key] = value; },
    async all(store) { return { ...(data[store] || {}) }; },
    async names() { return Object.keys(data); },
    async replaceAll(snapshot) {
      data = Object.fromEntries(STORES.map((s) => [s, { ...(snapshot[s] || {}) }]));
    },
  };
}

// Una sola pestaña guarda a la vez: la más nueva toma el candado y avisa a la anterior, que deja de escribir.
// shortcut: sin Web Locks (navegadores anteriores a 2022) no hay protección.
export function unaSolaPestana(locks, alPerder) {
  return new Promise((listo) => {
    if (!locks) return listo();
    let mio = false;
    locks.request('exani-pestana', { steal: true }, () => { mio = true; listo(); return new Promise(() => {}); })
      .catch(() => (mio ? alPerder() : listo()));
  });
}

// IndexedDB real (solo navegador). Rechaza con IDB_UNAVAILABLE si el navegador no lo permite.
export function createIdbStore(dbName = 'ceneval-lab') {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IDB_UNAVAILABLE'));
    let req;
    try { req = indexedDB.open(dbName, 1); } catch (e) { return reject(new Error('IDB_UNAVAILABLE')); }
    req.onupgradeneeded = () => STORES.forEach((s) => req.result.createObjectStore(s));
    req.onerror = () => reject(new Error('IDB_UNAVAILABLE'));
    req.onsuccess = () => {
      const db = req.result;
      const run = (store, mode, fn) => new Promise((res, rej) => {
        const tx = db.transaction(store, mode);
        const out = fn(tx);
        tx.oncomplete = () => res(out.result);
        tx.onerror = () => rej(tx.error);
      });
      resolve({
        get: (s, k) => run(s, 'readonly', (tx) => tx.objectStore(s).get(k)),
        put: (s, k, v) => run(s, 'readwrite', (tx) => tx.objectStore(s).put(v, k)),
        async all(s) {
          const keys = await run(s, 'readonly', (tx) => tx.objectStore(s).getAllKeys());
          const vals = await run(s, 'readonly', (tx) => tx.objectStore(s).getAll());
          return Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
        },
        async names() { return STORES.slice(); },
        replaceAll(snapshot) {
          return new Promise((res, rej) => {
            const tx = db.transaction(STORES, 'readwrite'); // una sola transacción: todo o nada
            for (const s of STORES) {
              const os = tx.objectStore(s);
              os.clear();
              for (const [k, v] of Object.entries(snapshot[s] || {})) os.put(v, k);
            }
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error);
            tx.onabort = () => rej(tx.error);
          });
        },
      });
    };
  });
}
