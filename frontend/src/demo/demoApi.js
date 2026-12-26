import { chatRoutes } from './chat.js';
import { dashboardRoutes } from './dashboard.js';
import { journalRoutes } from './journal.js';
import { predictionRoutes } from './predictions.js';
import { profileRoutes } from './profile.js';
import { createRouter } from './router.js';
import { schemeRoutes } from './schemes.js';
import { shopRoutes } from './shop.js';
import { createStore } from './store.js';
import { createWeather, weatherRoutes } from './weather.js';

// Everything that the server of the full version answers, except accounts, photos and administration.
export function createDemoApi({ storage, fetch, now, loadModel }) {
  const store = createStore(storage);
  const tools = {
    store,
    now,
    loadModel,
    weatherFor: createWeather({ store, fetch, now })
  };
  return createRouter({
    ...profileRoutes(tools),
    ...dashboardRoutes(tools),
    ...predictionRoutes(tools),
    ...weatherRoutes(tools),
    ...chatRoutes(tools),
    ...schemeRoutes(),
    ...shopRoutes(tools),
    ...journalRoutes(tools),
    'GET /announcements': () => ({ announcements: [] })
  });
}
