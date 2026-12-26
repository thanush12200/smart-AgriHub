import { HttpError } from './httpError.js';

// Other websites below the same domain use the same localStorage. Every name of this site starts with this.
export const PREFIX = 'smart-agri-hub:';

export function createStore(storage) {
  return {
    read(name, fallback) {
      try {
        return JSON.parse(storage.getItem(PREFIX + name)) ?? fallback;
      } catch {
        return fallback;
      }
    },
    write(name, value) {
      try {
        storage.setItem(PREFIX + name, JSON.stringify(value));
      } catch {
        throw new HttpError(507, 'This browser has no room left, so nothing was saved. Delete some entries first.');
      }
    },
    clear() {
      const names = Array.from({ length: storage.length }, (_, at) => storage.key(at));
      names.filter((name) => name.startsWith(PREFIX)).forEach((name) => storage.removeItem(name));
    }
  };
}
