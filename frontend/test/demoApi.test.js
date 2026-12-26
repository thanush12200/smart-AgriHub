import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createDemoApi } from '../src/demo/demoApi.js';
import { storageWithMemory } from '../src/demo/storageWithMemory.js';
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

const start = (storage) => createDemoApi({
  storage,
  fetch: async () => { throw new TypeError(); },
  now: () => new Date(),
  loadModel: async () => { throw new TypeError(); }
});

test('every request of the pages is known to the browser version', async () => {
  const answer = start(fakeStorage());
  const requests = requestsOfThePages();
  assert.ok(requests.length >= 15, requests.join('\n'));
  for (const request of requests) {
    const [method, path] = request.split(' ');
    const reason = await answer({ method, path }).then(() => undefined, (error) => error);
    assert.equal(/full version/.test(reason?.message), ONLY_WITH_A_SERVER.includes(request), request);
  }
});

test('in a browser without room a visitor can still enter, ask and write', async () => {
  const answer = start(storageWithMemory(fakeStorage({}, 10)));
  await answer({ method: 'POST', path: '/auth/login' });
  await answer({ method: 'POST', path: '/chatbot/query', body: { message: 'My leaves are yellow' } });
  await answer({ method: 'POST', path: '/journal', body: { title: 'Sowed ragi', date: '2026-12-26', activityType: 'sowing' } });
  assert.equal((await answer({ method: 'GET', path: '/auth/me' })).user.name, 'Guest');
  assert.equal((await answer({ method: 'GET', path: '/chatbot/history' })).chats.length, 1);
  assert.equal((await answer({ method: 'GET', path: '/journal' })).entries.length, 1);
});
