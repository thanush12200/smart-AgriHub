import test from 'node:test';
import assert from 'node:assert/strict';
import { CROP_LIMITS, FERTILIZER_LIMITS } from '../src/data/inputLimits.js';
import { wrongNumber } from '../src/utils/wrongNumber.js';
import { readJson } from './helpers.js';

const FIELD = { N: 50, P: 50, K: 50, temperature: 28, humidity: 70, ph: 6.5, rainfall: 120 };

test('the forms and the models have the same limits', () => {
  assert.deepEqual(CROP_LIMITS, readJson('../src/demo/models/crop.json').limits);
  assert.deepEqual(FERTILIZER_LIMITS, readJson('../src/demo/models/fertilizer.json').limits);
});

test('numbers within the limits are fine, also at the limits', () => {
  assert.equal(wrongNumber(CROP_LIMITS, FIELD), undefined);
  assert.equal(wrongNumber(CROP_LIMITS, { ...FIELD, temperature: -10, rainfall: 500, N: 0 }), undefined);
});

test('the first wrong value is named with its range', () => {
  assert.equal(wrongNumber(CROP_LIMITS, { ...FIELD, temperature: 285, rainfall: 1200 }), 'Temperature must be a number from -10 to 60.');
  assert.equal(wrongNumber(CROP_LIMITS, { ...FIELD, rainfall: 500.1 }), 'Rainfall must be a number from 0 to 500.');
  assert.equal(wrongNumber(CROP_LIMITS, { ...FIELD, ph: '' }), 'Soil pH must be a number from 0 to 14.');
  assert.equal(wrongNumber(CROP_LIMITS, { ...FIELD, humidity: undefined }), 'Humidity must be a number from 0 to 100.');
});
