import { ranked } from './ranked.js';

// Like predict_crop in ml-service/app/main.py.
export function recommendCrops(model, input) {
  const recommendations = ranked(model.classes, model.probabilities(input), 5)
    .map(({ name, score }) => ({ crop: name, score, ...model.cropInfo[name] }));
  return {
    recommendations,
    confidence: recommendations[0].score,
    featureImportance: model.featureImportance,
    modelVersion: model.version
  };
}
