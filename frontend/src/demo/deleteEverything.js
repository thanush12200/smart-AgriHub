import { browserStorage } from '../api/siteStorage';
import { createStore } from './store';

export function deleteEverything() {
  if (!window.confirm('Delete your profile, predictions, journal, orders and questions from this device?')) return;
  createStore(browserStorage).clear();
  window.location.assign(import.meta.env.BASE_URL); // a fresh start, so that nothing stays in memory either
}
