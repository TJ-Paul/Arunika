/**
 * Tiny typed wrapper around a key-value store (localStorage in the browser).
 * Falls back to memory when storage is unavailable (tests, private mode).
 */
export interface KeyValueStore {
  read<T>(key: string, fallback: T): T;
  write<T>(key: string, value: T): void;
}

const NAMESPACE = 'arunika:v1:';

export function createBrowserStore(): KeyValueStore {
  const memory = new Map<string, string>();

  const backend = (() => {
    try {
      const probe = `${NAMESPACE}probe`;
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    } catch {
      return null;
    }
  })();

  return {
    read(key, fallback) {
      const raw = backend ? backend.getItem(NAMESPACE + key) : memory.get(key);
      if (raw == null) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      const raw = JSON.stringify(value);
      if (backend) backend.setItem(NAMESPACE + key, raw);
      else memory.set(key, raw);
    },
  };
}
