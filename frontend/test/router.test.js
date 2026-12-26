import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';

const answer = createRouter({
  'GET /journal': ({ query }) => ({ type: query.type }),
  'PATCH /journal/:id': ({ params, body }) => ({ id: params.id, ...body })
});

test('a request reaches its handler with query, name in the path and body', async () => {
  assert.deepEqual(await answer({ method: 'GET', path: '/journal', query: { type: 'harvest' } }), { type: 'harvest' });
  assert.deepEqual(
    await answer({ method: 'PATCH', path: '/journal/a%201', body: { title: 'New' } }),
    { id: 'a 1', title: 'New' }
  );
});

test('what the browser version does not have is refused in plain words', async () => {
  await assert.rejects(answer({ method: 'DELETE', path: '/journal' }), { status: 404, message: /needs the full version/ });
  await assert.rejects(answer({ method: 'GET', path: '/admin/stats' }), { status: 404 });
});
