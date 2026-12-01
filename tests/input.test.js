import test from 'node:test'; import assert from 'node:assert/strict';
import { toPlane } from '../src/input.js';
test('centre maps to origin, top of square to +y', () => {
  const r = { left: 0, top: 0, width: 1000, height: 500 };
  assert.deepEqual(toPlane(500, 250, r), { x: 0, y: 0 });
  const top = toPlane(500, 250 - 225, r); assert.ok(Math.abs(top.y - 1) < 1e-9);
});
test('resize / rotation: same relative point maps the same', () => {
  const a = toPlane(200, 400, { left: 0, top: 0, width: 400, height: 800 });
  const b = toPlane(400, 200, { left: 0, top: 0, width: 800, height: 400 });
  assert.deepEqual(a, { x: 0, y: 0 }); assert.deepEqual(b, { x: 0, y: 0 });
});
test('outside the square is clamped', () => {
  const p = toPlane(0, 0, { left: 0, top: 0, width: 1000, height: 500 });
  assert.deepEqual(p, { x: -1, y: 1 });
});
test('pointerdown jump adds no shake; later moves add their distance', async () => {
  const { createTracker } = await import('../src/input.js');
  const t = createTracker();
  t.move({ x: 0, y: 0 });
  t.take();
  t.jump({ x: 0.9, y: 0.9 });
  assert.equal(t.take().shake, 0);
  t.move({ x: 0.9, y: -0.1 });
  const r = t.take();
  assert.ok(Math.abs(r.shake - 1) < 1e-9);
  assert.deepEqual([r.x, r.y], [0.9, -0.1]);
});
