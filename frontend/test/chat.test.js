import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { chatRoutes, answerQuestion } from '../src/demo/chat.js';
import { fakeStorage, readJson } from './helpers.js';

test('the tips are the tips of the Python service', () => {
  for (const { question, answer } of readJson('./python/chat.json')) {
    assert.equal(answerQuestion(question), answer, question);
  }
});

test('the suggestions on the page get an answer that fits', () => {
  assert.match(answerQuestion('What crop is best for black soil with moderate rainfall?'), /Crops page/);
  assert.match(answerQuestion('My plant leaves have yellow spots. What should I do?'), /^Leaf spot/);
  assert.match(answerQuestion('How much NPK fertilizer should I use for rice per acre?'), /Fertilizer page/);
  assert.match(answerQuestion('What should I plant during the kharif season in Karnataka?'), /^For Kharif season/);
});

test('the special word counts more than the general one', () => {
  assert.match(answerQuestion('Yellow mosaic virus in my crop'), /^Viral mosaic/);
  assert.match(answerQuestion('How often should I water my crop?'), /^Irrigation needs/);
  assert.match(answerQuestion('Where can I sell my crop?'), /^Check e-NAM/);
});

test('a word inside another word does not count', () => {
  assert.doesNotMatch(answerQuestion('How do I protect my crop?'), /rot/i);
  assert.doesNotMatch(answerQuestion('Which crop rotation is good?'), /Root rot/);
  assert.doesNotMatch(answerQuestion('Whom can I trust?'), /rust/i);
});

test('without a season in the question both seasons are named', () => {
  const answer = answerQuestion('What should I plant this season?');
  assert.match(answer, /Kharif/);
  assert.match(answer, /Rabi/);
});

test('a question without a rule is not answered with a guess', () => {
  assert.match(answerQuestion('Who won the match?'), /^I have no rule for this question/);
});

test('the conversation survives a reload', async () => {
  const storage = fakeStorage();
  const start = () => createRouter(chatRoutes({ store: createStore(storage), now: () => new Date(0) }));
  const { answer, source } = await start()({ method: 'POST', path: '/chatbot/query', body: { message: ' Red rust on wheat ' } });
  assert.equal(source, 'rules');
  assert.deepEqual(await start()({ method: 'GET', path: '/chatbot/history' }), {
    chats: [{ question: 'Red rust on wheat', answer, createdAt: '1970-01-01T00:00:00.000Z' }]
  });
  await assert.rejects(start()({ method: 'POST', path: '/chatbot/query', body: { message: ' ' } }), { status: 400 });
});
