import { readFileSync } from 'node:fs';

export const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

// Behaves like localStorage. With "room" it is full after that many letters.
export function fakeStorage(start = {}, room = Infinity) {
  const items = new Map(Object.entries(start));
  return {
    get length() { return items.size; },
    key: (at) => [...items.keys()][at] ?? null,
    getItem: (name) => items.get(name) ?? null,
    removeItem: (name) => { items.delete(name); },
    setItem: (name, value) => {
      if (value.length > room) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      items.set(name, value);
    }
  };
}
