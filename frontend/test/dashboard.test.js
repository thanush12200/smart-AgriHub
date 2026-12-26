import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { dashboardRoutes } from '../src/demo/dashboard.js';
import { HttpError } from '../src/demo/httpError.js';
import { fakeStorage } from './helpers.js';

const crop = (confidence, N) => ({
  type: 'crop', input: { N, P: 48, K: 40 }, output: [{ crop: 'rice', score: confidence }, { crop: 'jute', score: 0 }], confidence, createdAt: '2026-12-26T08:00:00.000Z'
});
const FERTILIZER = {
  type: 'fertilizer', input: { nitrogen: 34, phosphorous: 28, potassium: 31 }, output: { fertilizer: '28-28', dosageKgPerAcre: 67.1 }, confidence: 0.4, createdAt: '2026-12-26T09:00:00.000Z'
};
const DRY = { current: { region: 'Mandya', area: 'Karnataka' }, alerts: [] };

function start({ predictions = [], chats = [], weatherFor = async () => DRY } = {}) {
  const store = createStore(fakeStorage());
  store.write('profile', { name: 'Guest', region: 'Mandya' });
  store.write('predictions', predictions);
  store.write('chats', chats);
  const answer = createRouter(dashboardRoutes({ store, weatherFor, now: () => new Date('2026-12-26T09:30:00Z') }));
  return {
    analytics: () => answer({ method: 'GET', path: '/dashboard/analytics' }),
    report: () => answer({ method: 'GET', path: '/dashboard/report/pdf' })
  };
}

test('before the first prediction there are no numbers to show', async () => {
  assert.deepEqual(await start().analytics(), {
    summary: { cropPredictions: 0, fertilizerRecommendations: 0, chatQueries: 0 },
    cropYieldTrend: [],
    soilHealth: [],
    alerts: []
  });
});

test('the numbers are those of the visitor, the trend runs from old to new', async () => {
  const predictions = [crop(0.7, 70), crop(0.6, 60), crop(0.5, 50), crop(0.4, 40), crop(0.3, 30), crop(0.12345, 10)];
  const { summary, cropYieldTrend, soilHealth } = await start({ predictions, chats: [{}, {}] }).analytics();
  assert.deepEqual(summary, { cropPredictions: 6, fertilizerRecommendations: 0, chatQueries: 2 });
  assert.deepEqual(cropYieldTrend.map(({ label, confidence }) => [label, confidence]),
    [['Run 2', 30], ['Run 3', 40], ['Run 4', 50], ['Run 5', 60], ['Run 6', 70]]);
  assert.deepEqual(soilHealth.map(({ value }) => value), [70, 48, 40]);
});

test('the soil values are those of the latest prediction of either kind', async () => {
  const { soilHealth } = await start({ predictions: [FERTILIZER, crop(0.5, 80)] }).analytics();
  assert.deepEqual(soilHealth, [
    { metric: 'Nitrogen (N)', value: 34 }, { metric: 'Phosphorus (P)', value: 28 }, { metric: 'Potassium (K)', value: 31 }
  ]);
});

test('the report is a PDF with the same numbers', async () => {
  const file = await start({ predictions: [FERTILIZER, crop(0.5, 80)], chats: [{}] }).report();
  assert.equal(file.type, 'application/pdf');
  const text = await file.text();
  assert.match(text, /^%PDF-/);
  for (const line of [
    'Crop predictions: 1', 'Fertilizer recommendations: 1', 'Questions to the assistant: 1', 'Nitrogen \\(N\\): 34',
    'Rice: 50%', '28-28, 67.1 kg per acre', 'Weather warnings for Mandya, Karnataka', 'No warning in the forecast.', 'Weather data by Open-Meteo.com'
  ]) assert.ok(text.includes(line), line);
  assert.equal(text.includes('jute'), false);
});

test('the report keeps every letter of a name', async () => {
  const lineFor = async (region, area) => {
    const file = await start({ weatherFor: async () => ({ current: { region, area }, alerts: [] }) }).report();
    return /Weather warnings for (.*)\) Tj/.exec(Buffer.from(await file.arrayBuffer()).toString('latin1'))?.[1];
  };
  assert.equal(await lineFor('Kolār', 'Kolar district, Karnataka'), 'Kolar, Kolar district, Karnataka');
  assert.equal(await lineFor('Hosakote', 'Pavgada, Tumkūr, Karnataka'), 'Hosakote, Pavgada, Tumkur, Karnataka');
  assert.equal(await lineFor('São Paulo', 'Brazil'), 'São Paulo, Brazil');
  assert.equal(await lineFor('Singapore', ''), 'Singapore');
});

test('without weather the report says so', async () => {
  const text = await (await start({ weatherFor: async () => { throw new HttpError(503, 'offline'); } }).report()).text();
  assert.ok(text.includes('The weather could not be loaded.'));
  assert.equal(text.includes('No warning'), false);
});
