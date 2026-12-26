import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { journalRoutes } from '../src/demo/journal.js';
import { fakeStorage } from './helpers.js';

function start(storage = fakeStorage()) {
  let minutes = 0;
  const now = () => new Date(Date.UTC(2026, 11, 26, 9, minutes++));
  return createRouter(journalRoutes({ store: createStore(storage), now }));
}

const SOWING = { title: 'Sowed ragi', date: '2026-12-20', activityType: 'sowing', cropName: 'Ragi', notes: 'North field' };
const add = (answer, entry) => answer({ method: 'POST', path: '/journal', body: { ...SOWING, ...entry } }).then((data) => data.entry);
const titles = async (answer, query) =>
  (await answer({ method: 'GET', path: '/journal', query })).entries.map((entry) => entry.title);

test('an entry can be added, changed and deleted, and survives a reload', async () => {
  const storage = fakeStorage();
  const { _id } = await add(start(storage));
  const path = `/journal/${_id}`;

  const { entry } = await start(storage)({ method: 'PATCH', path, body: { title: 'Sowed maize', cropName: 'Maize', _id: 'other' } });
  assert.equal(entry.title, 'Sowed maize');
  assert.equal(entry.notes, 'North field');
  assert.equal(entry._id, _id);
  assert.deepEqual((await start(storage)({ method: 'GET', path: '/journal' })).entries, [entry]);

  await start(storage)({ method: 'DELETE', path });
  assert.deepEqual(await titles(start(storage)), []);
});

test('the latest day comes first, on the same day the latest entry', async () => {
  const answer = start();
  await add(answer, { title: 'first', date: '2026-12-20' });
  await add(answer, { title: 'second', date: '2026-12-22' });
  await add(answer, { title: 'third', date: '2026-12-20' });
  assert.deepEqual(await titles(answer), ['second', 'third', 'first']);
});

test('entries are found by activity and by any part of the text', async () => {
  const answer = start();
  await add(answer);
  await add(answer, { title: 'Watered (drip)', activityType: 'irrigation', cropName: '', notes: '' });
  assert.deepEqual(await titles(answer, { type: 'irrigation', search: '' }), ['Watered (drip)']);
  assert.deepEqual(await titles(answer, { type: 'all', search: 'RAGI' }), ['Sowed ragi']);
  assert.deepEqual(await titles(answer, { type: 'all', search: 'north' }), ['Sowed ragi']);
  assert.deepEqual(await titles(answer, { type: 'all', search: '(drip' }), ['Watered (drip)']);
});

test('an entry needs a title, and an unknown entry is reported', async () => {
  const answer = start();
  const { _id } = await add(answer);
  await assert.rejects(add(answer, { title: ' ' }), { status: 400, message: 'Title is required' });
  await assert.rejects(answer({ method: 'PATCH', path: `/journal/${_id}`, body: { title: '' } }), { status: 400 });
  await assert.rejects(answer({ method: 'PATCH', path: '/journal/7', body: SOWING }), { status: 404 });
  await assert.rejects(answer({ method: 'DELETE', path: '/journal/7' }), { status: 404 });
});
