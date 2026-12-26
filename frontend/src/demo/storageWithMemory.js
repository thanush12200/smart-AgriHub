import { memoryStorage } from './memoryStorage.js';

const namesIn = (storage) => Array.from({ length: storage.length }, (_, at) => storage.key(at));

// Behaves like the storage of the browser. A value that the browser does not save, because it has no room left,
// waits in memory until there is room or the page is closed. The last value that was saved is there again after that.
export function storageWithMemory(browser) {
  const memory = memoryStorage();
  const names = () => [...new Set([...namesIn(browser), ...namesIn(memory)])];
  const save = (name) => {
    try {
      browser.setItem(name, memory.getItem(name));
      memory.removeItem(name);
    } catch {
      // It stays in memory.
    }
  };
  const listeners = new Set();
  const tellListeners = () => listeners.forEach((listener) => listener());

  return {
    get length() { return names().length; },
    key: (at) => names()[at] ?? null,
    getItem: (name) => memory.getItem(name) ?? browser.getItem(name),
    setItem(name, value) {
      memory.setItem(name, value);
      namesIn(memory).forEach(save);
      tellListeners();
    },
    removeItem(name) {
      browser.removeItem(name);
      memory.removeItem(name);
      tellListeners();
    },

    get onlyInMemory() { return memory.length > 0; },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
