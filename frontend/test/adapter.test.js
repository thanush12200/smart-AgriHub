import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { createAdapter } from '../src/demo/adapter.js';
import { HttpError } from '../src/demo/httpError.js';

const client = (answer) => axios.create({ adapter: createAdapter(answer) });

test('the pages get the answer as from a server', async () => {
  const asked = [];
  const api = client(async (request) => { asked.push(request); return { entries: [1] }; });

  const { data, status } = await api.get('/journal?sort=new', { params: { type: 'all', search: undefined } });
  assert.deepEqual(data, { entries: [1] });
  assert.equal(status, 200);
  assert.deepEqual(asked[0], { method: 'GET', path: '/journal', query: { sort: 'new', type: 'all' }, body: undefined });

  await api.post('/journal', { title: 'Sowed ragi', date: undefined });
  assert.deepEqual(asked[1], { method: 'POST', path: '/journal', query: {}, body: { title: 'Sowed ragi' } });
});

test('a refusal looks like the refusal of a server', async () => {
  const api = client(async () => { throw new HttpError(404, 'Journal entry not found'); });
  const error = await api.delete('/journal/7').catch((reason) => reason);
  assert.ok(axios.isAxiosError(error));
  assert.equal(error.response.status, 404);
  assert.deepEqual(error.response.data, { message: 'Journal entry not found' });
});

test('a mistake in the program is not hidden behind an answer', async () => {
  const api = client(async () => { throw new TypeError('x is not a function'); });
  await assert.rejects(api.get('/journal'), TypeError);
});

test('a file arrives unchanged', async () => {
  const file = new Blob(['%PDF-'], { type: 'application/pdf' });
  const { data } = await client(async () => file).get('/dashboard/report/pdf', { responseType: 'blob' });
  assert.equal(data, file);
});
