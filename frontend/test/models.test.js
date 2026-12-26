import test from 'node:test';
import assert from 'node:assert/strict';
import { createModelLoader } from '../src/demo/models.js';
import { readJson } from './helpers.js';

const file = readJson('../src/demo/models/crop.json');

test('a model is loaded once, also when two parts ask for it', async () => {
  const asked = [];
  const loadModel = createModelLoader(async (address) => { asked.push(address); return Response.json(file); }, { crop: '/crop.json' });
  const [first, second] = await Promise.all([loadModel('crop'), loadModel('crop')]);
  assert.equal(first, second);
  assert.equal(first.classes.length, 22);
  assert.deepEqual(asked, ['/crop.json']);
});

test('after a failure the next try loads it again', async () => {
  const answers = [() => { throw new TypeError('Failed to fetch'); }, () => new Response('', { status: 404 }), () => Response.json(file)];
  const loadModel = createModelLoader(async () => answers.shift()(), { crop: '/crop.json' });
  await assert.rejects(loadModel('crop'), { status: 503, message: /could not be loaded/ });
  await assert.rejects(loadModel('crop'), { status: 503 });
  assert.equal((await loadModel('crop')).version, 'v3');
});
