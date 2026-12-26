import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createRouter } from '../src/demo/router.js';
import { schemeRoutes } from '../src/demo/schemes.js';
import { schemes } from '../src/demo/data/schemes.js';

const { governmentSchemesSeed } = createRequire(import.meta.url)('../../backend/src/data/governmentSchemesSeed.js');
const answer = createRouter(schemeRoutes());
const list = (query) => answer({ method: 'GET', path: '/schemes', query });
const codes = async (query) => (await list({ limit: '100', ...query })).schemes.map((scheme) => scheme.schemeCode);

test('both versions show the same schemes', () => {
  assert.deepEqual(schemes, JSON.parse(JSON.stringify(governmentSchemesSeed)));
});

test('the schemes come by title, page by page', async () => {
  const first = await list({ page: '1', limit: '9' });
  const titles = first.schemes.map((scheme) => scheme.title);
  assert.deepEqual(titles, [...titles].sort());
  assert.deepEqual(first.meta, { total: schemes.length, page: 1, limit: 9, totalPages: 3 });
  assert.deepEqual(first.categories, [...new Set(schemes.map((scheme) => scheme.category))].sort());
  assert.equal((await list({ page: '3', limit: '9' })).schemes.length, schemes.length - 18);
});

test('the filters work together', async () => {
  assert.deepEqual(await codes({ search: 'pension' }), ['PMKMY']);
  assert.deepEqual(await codes({ category: 'credit', mode: 'offline' }), ['ISS']);
  assert.deepEqual(await codes({ category: 'credit', mode: 'online' }), []);
  assert.deepEqual(await codes({ category: 'organic_farming', state: 'assam' }), ['MOVCDNER', 'PKVY']);
  assert.deepEqual(await codes({ category: 'organic_farming', state: 'Karnataka' }), ['PKVY']);
  assert.equal((await codes({ state: 'All India', category: 'all', mode: 'all' })).length, schemes.length);
});
