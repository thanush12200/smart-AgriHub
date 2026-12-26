import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/demo/store.js';
import { fakeStorage } from './helpers.js';

test('what a visitor enters survives a reload', () => {
  const storage = fakeStorage();
  createStore(storage).write('journal', [{ title: 'Sowed ragi' }]);
  assert.deepEqual(createStore(storage).read('journal', []), [{ title: 'Sowed ragi' }]);
});

test('nothing stored or something unreadable gives the fallback', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  assert.deepEqual(store.read('journal', []), []);
  store.write('journal', ['x']);
  storage.setItem(storage.key(0), '[broken');
  assert.deepEqual(store.read('journal', []), []);
});

test('deleting removes everything of this site and nothing of other sites on the same address', () => {
  const storage = fakeStorage({ theme: 'dark', visits: '4' });
  const store = createStore(storage);
  store.write('journal', ['x']);
  store.write('orders', ['y']);
  store.clear();
  assert.equal(storage.length, 2);
  assert.equal(storage.getItem('theme'), 'dark');
  assert.deepEqual(store.read('journal', []), []);
});

test('a full browser is reported in plain words', () => {
  const store = createStore(fakeStorage({}, 10));
  assert.throws(() => store.write('journal', ['a long entry']), { status: 507, message: /no room left/ });
});

test('what is only convenient to keep may be lost', () => {
  const store = createStore(fakeStorage({}, 10));
  store.writeIfRoom('weather', ['a long entry']);
  assert.equal(store.read('weather', null), null);
});
