import test from 'node:test'; import assert from 'node:assert/strict';
import { handPosition } from '../src/logic/handMotion.js';
const g = (type, seed = 5) => ({ id: 1, type, seed, base: { x: 0.1, y: -0.1 } });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
test('steady rests exactly on base after 1.2 s', () => {
  assert.ok(dist(handPosition(g('steady'), 1.5), { x: 0.1, y: -0.1 }) < 1e-9);
  assert.ok(handPosition(g('steady'), 0).y < -1);
});
test('nervous stays within tremble of base after arriving', () => {
  for (let t = 0.6; t < 5; t += 0.037) assert.ok(dist(handPosition(g('nervous'), t), g('nervous').base) <= 0.046);
});
test('athlete settles by 0.6 s', () => {
  for (let t = 0.6; t < 3; t += 0.05) assert.ok(dist(handPosition(g('athlete'), t), g('athlete').base) <= 0.02);
});
test('hugger keeps moving', () => {
  assert.ok(dist(handPosition(g('hugger'), 1), handPosition(g('hugger'), 1.6)) > 0.05);
});
test('yapper moves to different points and stays in bounds', () => {
  const pts = [0.1, 1.2, 2.4, 3.6].map(t => handPosition(g('yapper'), t));
  assert.ok(new Set(pts.map(p => p.x.toFixed(3))).size >= 3);
  for (let t = 0; t < 10; t += 0.05) {
    const p = handPosition(g('yapper'), t);
    assert.ok(Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && dist(p, g('yapper').base) <= 0.351);
  }
});
test('deterministic for same guest and t', () => {
  for (const type of ['nervous', 'hugger', 'yapper'])
    assert.deepEqual(handPosition(g(type, 9), 2.345), handPosition(g(type, 9), 2.345));
});
