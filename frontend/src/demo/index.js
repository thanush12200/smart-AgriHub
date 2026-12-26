import { browserStorage } from '../api/siteStorage';
import { createAdapter } from './adapter';
import { createDemoApi } from './demoApi';
import { createModelLoader } from './models';

const ask = (...request) => fetch(...request);

export const loadModel = createModelLoader(ask, {
  crop: new URL('./models/crop.json', import.meta.url),
  fertilizer: new URL('./models/fertilizer.json', import.meta.url)
});

export const demoAdapter = createAdapter(createDemoApi({
  storage: browserStorage,
  fetch: ask,
  now: () => new Date(),
  loadModel
}));
