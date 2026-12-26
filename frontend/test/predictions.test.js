import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { storageWithMemory } from '../src/demo/storageWithMemory.js';
import { readForest } from '../src/demo/forest.js';
import { predictionRoutes } from '../src/demo/predictions.js';
import { fakeStorage, readJson } from './helpers.js';

const models = Object.fromEntries(
  ['crop', 'fertilizer'].map((name) => [name, readForest(readJson(`../src/demo/models/${name}.json`))])
);

function start(storage = fakeStorage()) {
  let minutes = 0;
  return createRouter(predictionRoutes({
    store: createStore(storage),
    loadModel: async (name) => models[name],
    now: () => new Date(Date.UTC(2026, 11, 26, 9, minutes++))
  }));
}

const FIELD = { N: 80, P: 48, K: 40, temperature: 23.5, humidity: 82, ph: 6.5, rainfall: 230 };
const NEED = {
  cropType: 'Paddy', soilType: 'Loamy', nitrogen: 34, phosphorous: 28, potassium: 31, temperature: 28, humidity: 65, moisture: 40
};

test('crop: the whole answer is the answer of the Python service', async () => {
  const answer = start();
  // Crops without any share have no fixed order.
  const withShare = (result) => ({ ...result, recommendations: result.recommendations.filter(({ score }) => score > 0) });
  const rows = readJson('./python/crop.json').filter((row) => row.answer);
  assert.equal(rows.length, 100);
  for (const { input, answer: expected } of rows) {
    const result = await answer({ method: 'POST', path: '/crop/predict', body: input });
    assert.equal(result.recommendations.length, 5);
    assert.deepEqual(withShare(result), withShare(expected));
  }
});

test('fertilizer: the whole answer is the answer of the Python service', async () => {
  const answer = start();
  const rows = readJson('./python/fertilizer.json').filter((row) => row.answer);
  assert.equal(rows.length, 100);
  for (const { input, answer: expected } of rows) {
    assert.deepEqual(await answer({ method: 'POST', path: '/fertilizer/recommend', body: input }), expected);
  }
});

test('fertilizer: of two equal ones the Python service names the first and lists the last first', async () => {
  const input = {
    soilType: 'Sandy', cropType: 'Cotton', temperature: 43.9, humidity: 30, moisture: 45.165,
    nitrogen: 90, phosphorous: 130.73, potassium: 118.95
  };
  const { fertilizer, confidence, alternatives } = await start()({ method: 'POST', path: '/fertilizer/recommend', body: input });
  assert.equal(fertilizer, '28-28');
  assert.equal(confidence, 0.2389);
  assert.deepEqual(alternatives.map(({ name }) => name), ['DAP', '28-28', 'Urea']);
});

test('the history shows every prediction, the newest first', async () => {
  const storage = fakeStorage();
  const answer = start(storage);
  const crop = await answer({ method: 'POST', path: '/crop/predict', body: { ...FIELD, soilType: 'Loamy', region: 'Mandya' } });
  const fertilizer = await answer({ method: 'POST', path: '/fertilizer/recommend', body: NEED });

  const { logs } = await start(storage)({ method: 'GET', path: '/predictions/history' });
  assert.deepEqual(logs.map((log) => log.type), ['fertilizer', 'crop']);
  assert.deepEqual(logs[0].output, fertilizer);
  assert.deepEqual(logs[1].output, crop.recommendations);
  assert.deepEqual(logs[1].input, { ...FIELD, soilType: 'Loamy', region: 'Mandya' });
  assert.equal(logs[1].confidence, crop.confidence);
  assert.equal(logs[1].createdAt, '2026-12-26T09:00:00.000Z');
  assert.notEqual(logs[0]._id, logs[1]._id);

  const only = await answer({ method: 'GET', path: '/predictions/history', query: { type: 'crop' } });
  assert.deepEqual(only.logs.map((log) => log.type), ['crop']);
});

test('a missing or impossible value is refused in plain words', async () => {
  const answer = start();
  const ask = (change) => answer({ method: 'POST', path: '/crop/predict', body: { ...FIELD, ...change } });
  await assert.rejects(ask({ ph: 15 }), { status: 400, message: 'Soil pH must be a number from 0 to 14.' });
  await assert.rejects(ask({ N: '' }), { status: 400, message: 'Nitrogen must be a number from 0 to 150.' });
  await assert.rejects(ask({ rainfall: 'much' }), { status: 400 });
  assert.equal((await ask({ ph: '6.5' })).recommendations[0].crop, 'rice');
});

test('a full browser still gives the recommendation and shows it in the history', async () => {
  const answer = start(storageWithMemory(fakeStorage({}, 10)));
  const { recommendations } = await answer({ method: 'POST', path: '/crop/predict', body: FIELD });
  assert.equal(recommendations[0].crop, 'rice');
  assert.equal((await answer({ method: 'GET', path: '/predictions/history' })).logs.length, 1);
});
