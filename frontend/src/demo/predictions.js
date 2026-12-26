import { checkNumbers } from './checkNumbers.js';
import { recommendCrops } from './crop.js';
import { recommendFertilizer } from './fertilizer.js';
import { newId } from './newId.js';

export const savedPredictions = (store, type) =>
  store.read('predictions', []).filter((log) => !type || log.type === type);

export const predictionRoutes = ({ store, loadModel, now }) => {
  // The visitor gets the answer even when the browser has no room left for the history.
  function save(type, input, output, { confidence, modelVersion }) {
    const log = { _id: newId(), type, input, output, confidence, modelVersion, createdAt: now().toISOString() };
    try {
      store.write('predictions', [log, ...savedPredictions(store)]);
    } catch (reason) {
      console.warn(reason.message);
    }
  }

  return {
    'POST /crop/predict': async ({ body }) => {
      const model = await loadModel('crop');
      const numbers = checkNumbers(model.limits, body);
      const answer = recommendCrops(model, numbers);
      save('crop', { ...numbers, soilType: body.soilType, region: body.region }, answer.recommendations, answer);
      return answer;
    },

    'POST /fertilizer/recommend': async ({ body }) => {
      const model = await loadModel('fertilizer');
      const input = { cropType: body.cropType, soilType: body.soilType, ...checkNumbers(model.limits, body) };
      const answer = recommendFertilizer(model, input);
      save('fertilizer', input, answer, answer);
      return answer;
    },

    'GET /predictions/history': ({ query }) => ({ logs: savedPredictions(store, query.type) })
  };
};
