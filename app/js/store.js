/* Temalia · almacenamiento en el propio navegador (sin servidor, sin cuentas). */
const DB = (() => {
  let dbp = null;
  function open() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open('temalia', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('creaciones')) d.createObjectStore('creaciones', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('ajustes')) d.createObjectStore('ajustes', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  return {
    all: () => tx('creaciones', 'readonly', (s) => s.getAll()),
    get: (id) => tx('creaciones', 'readonly', (s) => s.get(id)),
    put: (c) => tx('creaciones', 'readwrite', (s) => s.put(c)),
    del: (id) => tx('creaciones', 'readwrite', (s) => s.delete(id)),
    async getSet(k, def) { const r = await tx('ajustes', 'readonly', (s) => s.get(k)); return r ? r.v : def; },
    setSet: (k, v) => tx('ajustes', 'readwrite', (s) => s.put({ k: k, v: v }))
  };
})();

const Resultados = {
  all() { try { return JSON.parse(localStorage.getItem(Chispa.RES_KEY) || '[]'); } catch (e) { return []; } },
  save(list) { localStorage.setItem(Chispa.RES_KEY, JSON.stringify(list)); },
  removeFor(creacionId) { this.save(this.all().filter((r) => r.creacionId !== creacionId)); }
};

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const clone = (o) => JSON.parse(JSON.stringify(o));
