import test from 'node:test'; import assert from 'node:assert/strict';
import { evaluateGrip } from '../src/logic/grip.js';
const h = { x: 0, y: 0 };
test('grip qualities by distance and side', () => {
  assert.equal(evaluateGrip({ x: 0.03, y: 0 }, h), 'perfect');
  assert.equal(evaluateGrip({ x: 0.1, y: 0 }, h), 'good');
  assert.equal(evaluateGrip({ x: 0, y: 0.18 }, h), 'fingertips');
  assert.equal(evaluateGrip({ x: 0, y: -0.18 }, h), 'wrist');
  assert.equal(evaluateGrip({ x: 0.5, y: 0 }, h), 'air');
});
