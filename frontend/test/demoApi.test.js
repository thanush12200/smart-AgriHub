import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createDemoApi } from '../src/demo/demoApi.js';
import { fakeStorage } from './helpers.js';

const ONLY_WITH_A_SERVER = ['POST /auth/signup', 'PATCH /auth/password', 'POST /crop/detect-plant', 'GET /health'];

// Finds calls such as api.patch(`/journal/${id}`, form) in the source of the website.
function requestsOfThePages() {
  const source = new URL('../src/', import.meta.url);
  const files = readdirSync(source, { recursive: true }).filter((name) => /\.jsx?$/.test(name) && !/^demo|Admin/.test(name));
  return files.flatMap((name) => {
    const text = readFileSync(new URL(name, source), 'utf8');
    return [...text.matchAll(/\bapi\.(get|post|patch|delete)\(['`]([^'`]+)/g)]
      .map(([, method, path]) => `${method.toUpperCase()} ${path.replace(/\$\{\w+\}/, '7')}`);
  });
}

test('every request of the pages is known to the browser version', async () => {
  const answer = createDemoApi({ storage: fakeStorage(), fetch: async () => { throw new TypeError(); }, now: () => new Date(), loadModel: async () => { throw new TypeError(); } });
  const requests = requestsOfThePages();
  assert.ok(requests.length >= 15, requests.join('\n'));
  for (const request of requests) {
    const [method, path] = request.split(' ');
    const reason = await answer({ method, path }).then(() => undefined, (error) => error);
    assert.equal(/full version/.test(reason?.message), ONLY_WITH_A_SERVER.includes(request), request);
  }
});
