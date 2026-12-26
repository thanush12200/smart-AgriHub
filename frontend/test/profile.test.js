import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { profileRoutes } from '../src/demo/profile.js';
import { fakeStorage } from './helpers.js';

const start = () => createRouter(profileRoutes({ store: createStore(fakeStorage()) }));

test('a guest enters without name, e-mail address or password', async () => {
  const answer = start();
  const { token, user } = await answer({ method: 'POST', path: '/auth/login' });
  assert.ok(token);
  assert.equal(user.name, 'Guest');
  assert.equal('email' in user, false);
  assert.deepEqual(await answer({ method: 'GET', path: '/auth/me' }), { user });
});

test('the guest profile can be changed, and entering again keeps it', async () => {
  const answer = start();
  await answer({ method: 'POST', path: '/auth/login' });
  const { user } = await answer({ method: 'PATCH', path: '/auth/profile', body: { name: ' Asha ', region: 'Mandya', role: 'admin' } });
  assert.equal(user.name, 'Asha');
  assert.equal(user.region, 'Mandya');
  assert.equal(user.role, 'farmer');
  assert.deepEqual(await answer({ method: 'POST', path: '/auth/login' }).then((data) => data.user), user);
});

test('an empty name or town is refused', async () => {
  const answer = start();
  await answer({ method: 'POST', path: '/auth/login' });
  await assert.rejects(answer({ method: 'PATCH', path: '/auth/profile', body: { name: ' ', region: 'Mandya' } }), { status: 400 });
});

test('after deleting everything nobody is signed in', async () => {
  await assert.rejects(start()({ method: 'GET', path: '/auth/me' }), { status: 401 });
});
