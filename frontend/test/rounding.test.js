import test from 'node:test';
import assert from 'node:assert/strict';
import { roundLikePython } from '../src/demo/rounding.js';

test('numbers are rounded the way Python rounds them', () => {
  assert.equal(roundLikePython(0.71236, 4), 0.7124);
  assert.equal(roundLikePython(2.675, 2), 2.67, 'stored a little below the half');
  assert.equal(roundLikePython(73, 2), 73);
});

test('an exact half goes to the even digit', () => {
  assert.equal(roundLikePython(0.125, 2), 0.12);
  assert.equal(roundLikePython(0.375, 2), 0.38);
  assert.equal(roundLikePython(25.125, 2), 25.12);
  assert.equal(roundLikePython(0.03125, 4), 0.0312);
});
