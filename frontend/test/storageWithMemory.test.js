import test from 'node:test';
import assert from 'node:assert/strict';
import { storageWithMemory } from '../src/demo/storageWithMemory.js';
import { fakeStorage } from './helpers.js';

const LONG = 'a value for which there is no room';

test('with room it is the storage of the browser', () => {
  const browser = fakeStorage();
  const storage = storageWithMemory(browser);
  storage.setItem('journal', 'one');
  assert.equal(browser.getItem('journal'), 'one');
  assert.equal(storage.getItem('journal'), 'one');
  assert.equal(storage.getItem('orders'), null);
  assert.equal(storage.onlyInMemory, false);
});

test('without room a new value is kept in memory, and the last saved one stays for the next visit', () => {
  const browser = fakeStorage({ journal: 'one' }, 10);
  const storage = storageWithMemory(browser);
  storage.setItem('journal', LONG);
  assert.equal(storage.getItem('journal'), LONG);
  assert.equal(storage.onlyInMemory, true);
  assert.equal(browser.getItem('journal'), 'one');
});

test('the next value that is saved takes everything along that waits in memory', () => {
  const browser = fakeStorage();
  const save = browser.setItem;
  browser.setItem = () => { throw new Error('No room'); };
  const storage = storageWithMemory(browser);
  storage.setItem('journal', 'one');
  storage.setItem('chats', 'two');
  browser.setItem = save;
  storage.setItem('orders', 'three');
  assert.deepEqual(['journal', 'chats', 'orders'].map((name) => browser.getItem(name)), ['one', 'two', 'three']);
  assert.equal(storage.onlyInMemory, false);
});

test('a shorter value that fits takes the place of the one in memory', () => {
  const browser = fakeStorage({}, 10);
  const storage = storageWithMemory(browser);
  storage.setItem('journal', LONG);
  storage.setItem('journal', 'short');
  assert.equal(browser.getItem('journal'), 'short');
  assert.equal(storage.getItem('journal'), 'short');
  assert.equal(storage.onlyInMemory, false);
});

test('names and removing cover both places', () => {
  const browser = fakeStorage({ journal: 'one', theme: 'dark' }, 10);
  const storage = storageWithMemory(browser);
  storage.setItem('journal', LONG);
  storage.setItem('chats', LONG);
  assert.deepEqual(Array.from({ length: storage.length }, (_, at) => storage.key(at)).sort(), ['chats', 'journal', 'theme']);
  storage.removeItem('journal');
  storage.removeItem('chats');
  assert.equal(storage.getItem('journal'), null);
  assert.equal(storage.length, 1);
  assert.equal(storage.onlyInMemory, false);
});

test('whoever listens hears of every change until it stops listening', () => {
  const storage = storageWithMemory(fakeStorage({}, 10));
  const heard = [];
  const stop = storage.subscribe(() => heard.push(storage.onlyInMemory));
  storage.setItem('chats', LONG);
  storage.removeItem('chats');
  stop();
  storage.setItem('chats', LONG);
  assert.deepEqual(heard, [true, false]);
});
