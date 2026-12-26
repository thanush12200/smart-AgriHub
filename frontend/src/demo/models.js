import { readForest } from './forest.js';
import { HttpError } from './httpError.js';

export function createModelLoader(fetch, addresses) {
  const models = new Map();

  async function load(name) {
    try {
      const answer = await fetch(addresses[name]);
      if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
      return readForest(await answer.json());
    } catch {
      models.delete(name); // so that the next try loads it again
      throw new HttpError(503, 'The model could not be loaded. Check your internet connection and try again.');
    }
  }

  return (name) => {
    if (!models.has(name)) models.set(name, load(name));
    return models.get(name);
  };
}
