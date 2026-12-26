import { readFileSync } from 'node:fs';
import { memoryStorage } from '../src/demo/memoryStorage.js';

export const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

// With "room" the storage is full after that many letters.
export function fakeStorage(start, room = Infinity) {
  const storage = memoryStorage(start);
  const { setItem } = storage;
  storage.setItem = (name, value) => {
    if (value.length > room) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    setItem(name, value);
  };
  return storage;
}
