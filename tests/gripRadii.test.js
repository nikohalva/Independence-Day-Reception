import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gripRadii } from '../src/gripRadii.js';

const base = { gripPerfect: 0.06, gripGood: 0.12, gripMax: 0.22 };

test('fine pointer keeps base radii', () => {
  assert.deepEqual(gripRadii(base, 175, false), base);
});

test('coarse pointer on a small phone enlarges radii to pixel minimums', () => {
  const r = gripRadii(base, 175, true); // 390px wide -> half ~175px
  assert.ok(r.gripPerfect * 175 >= 22 - 1e-9);
  assert.ok(r.gripGood * 175 >= 40 - 1e-9);
  assert.ok(r.gripMax * 175 >= 60 - 1e-9);
});

test('never smaller than base on a large coarse screen', () => {
  assert.deepEqual(gripRadii(base, 800, true), base);
});

test('invalid size falls back to base', () => {
  assert.deepEqual(gripRadii(base, 0, true), base);
});
