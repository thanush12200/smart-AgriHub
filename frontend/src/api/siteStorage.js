import { memoryStorage } from '../demo/memoryStorage';
import { PREFIX } from '../demo/store';
import { IS_DEMO } from './mode';

function openStorage() {
  try {
    localStorage.getItem('theme');
    return localStorage;
  } catch {
    return memoryStorage(); // the browser refuses it, for example because all cookies are blocked
  }
}

export const browserStorage = openStorage();

const named = (name) => (IS_DEMO ? PREFIX + name : name);

export const siteStorage = {
  getItem: (name) => browserStorage.getItem(named(name)),
  removeItem: (name) => browserStorage.removeItem(named(name)),
  setItem: (name, value) => {
    try {
      browserStorage.setItem(named(name), value);
    } catch (reason) {
      console.warn(reason.message); // no room left: it works until the next reload
    }
  }
};
