import '@testing-library/jest-dom';

// Node 25/26 defines an experimental globalThis.localStorage getter returning undefined
// unless --localstorage-file is passed, overriding jsdom's Storage. Ensure standard Web Storage in tests:
function createMemoryStorage() {
  let store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map();
    },
    getItem(key) {
      const k = String(key);
      return store.has(k) ? store.get(k) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
  };
}

if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage?.clear !== 'function') {
  const mem = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: mem,
    configurable: true,
    writable: true,
  });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: mem,
      configurable: true,
      writable: true,
    });
  }
}
