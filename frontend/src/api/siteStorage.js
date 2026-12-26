import { memoryStorage } from '../demo/memoryStorage';
import { storageWithMemory } from '../demo/storageWithMemory';
import { PREFIX } from '../demo/store';
import { IS_DEMO } from './mode';

function openStorage() {
  try {
    localStorage.getItem('theme');
    return localStorage;
  } catch {
    // The browser does not allow it, for example because all cookies are blocked.
    return { ...memoryStorage(), setItem: () => { throw new Error('Not allowed'); } };
  }
}

export const browserStorage = storageWithMemory(openStorage());

const named = (name) => (IS_DEMO ? PREFIX + name : name);

export const siteStorage = {
  getItem: (name) => browserStorage.getItem(named(name)),
  removeItem: (name) => browserStorage.removeItem(named(name)),
  setItem: (name, value) => browserStorage.setItem(named(name), value)
};
