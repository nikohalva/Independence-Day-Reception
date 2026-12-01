import test from 'node:test'; import assert from 'node:assert/strict';
import { createEscape } from '../src/logic/escape.js';
test('shaking and tapping fill the bar', () => {
  const e = createEscape(); e.addShake(1.25); assert.equal(e.progress(), 0.5); assert.ok(!e.done());
  for (let i = 0; i < 9; i++) e.addTap();
  assert.equal(e.progress(), 1); assert.ok(e.done());
});
test('ignores negative and non-finite shake', () => {
  const e = createEscape(); e.addShake(-5); e.addShake(NaN); e.addShake(Infinity);
  assert.equal(e.progress(), 0);
});
