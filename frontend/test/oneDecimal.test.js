import test from 'node:test';
import assert from 'node:assert/strict';
import { oneDecimal } from '../src/utils/oneDecimal.js';

test('a difference of decimals is shown with one decimal at most', () => {
  assert.equal(oneDecimal(80 - 65.3), 14.7);
  assert.equal(oneDecimal(48 - 47.9), 0.1);
  assert.equal(oneDecimal(40 - 39.7), 0.3);
  assert.equal(oneDecimal(23), 23);
  assert.equal(oneDecimal(0), 0);
});
