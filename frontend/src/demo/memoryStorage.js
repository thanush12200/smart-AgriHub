// Behaves like localStorage, but forgets everything on reload.
export function memoryStorage(start = {}) {
  const items = new Map(Object.entries(start));
  return {
    get length() { return items.size; },
    key: (at) => [...items.keys()][at] ?? null,
    getItem: (name) => items.get(name) ?? null,
    setItem: (name, value) => { items.set(name, value); },
    removeItem: (name) => { items.delete(name); }
  };
}
