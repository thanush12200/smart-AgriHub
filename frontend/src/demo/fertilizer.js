import { ranked } from './ranked.js';
import { roundLikePython } from './rounding.js';

const OTHER_CROPS = { n: 55, p: 35, k: 35 };
const OTHER_FERTILIZERS = ['Compost', 'Vermicompost'];

// Like predict_fertilizer in ml-service/app/main.py.
export function recommendFertilizer(model, input) {
  const shares = model.probabilities(input);
  const largest = Math.max(...shares);
  const fertilizer = model.classes[shares.indexOf(largest)];

  const ideal = model.idealNpk[input.cropType.toLowerCase()] ?? OTHER_CROPS;
  const deficits = {
    n: Math.max(0, ideal.n - input.nitrogen),
    p: Math.max(0, ideal.p - input.phosphorous),
    k: Math.max(0, ideal.k - input.potassium)
  };

  return {
    fertilizer,
    dosageKgPerAcre: roundLikePython(25 + deficits.n * 0.6 + deficits.p * 0.5 + deficits.k * 0.5, 2),
    organicAlternatives: model.organicChoices[fertilizer] ?? OTHER_FERTILIZERS,
    confidence: roundLikePython(largest, 4),
    alternatives: ranked(model.classes, shares, 3),
    deficits,
    modelVersion: model.version
  };
}
