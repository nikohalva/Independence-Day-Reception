import test from 'node:test'; import assert from 'node:assert/strict';
import { createGuestFactory } from '../src/logic/guests.js';
import { createRng } from '../src/logic/rng.js';
import { OUTFITS } from '../src/content.js';
const sample = (progress, n = 2000) => {
  const f = createGuestFactory(createRng(1)); return Array.from({length: n}, () => f.next(progress));
};
test('guests have unique increasing ids and a first+last name', () => {
  const g = sample(0, 10);
  g.forEach((x, i) => { assert.equal(x.id, g[0].id + i); assert.match(x.name, /^\S+ \S+$/); });
});
test('fields are within spec ranges', () => {
  for (const g of sample(0.5, 500)) {
    assert.ok(OUTFITS.includes(g.outfit));
    assert.ok(g.pitch >= 0.8 && g.pitch <= 1.4);
    assert.ok(Math.abs(g.base.x) <= 0.35 && g.base.y >= -0.25 && g.base.y <= 0.15);
  }
});
test('yappers become more common later in the evening', () => {
  const rate = p => sample(p).filter(g => g.type === 'yapper').length / 2000;
  assert.ok(Math.abs(rate(0) - 0.08) < 0.03);
  assert.ok(Math.abs(rate(1) - 0.30) < 0.04);
});
test('outfit never "tuxedo"', () => assert.ok(!OUTFITS.includes('tuxedo')));
test('seed is an integer and ids start at 1', () => {
  const g = sample(0.5, 5);
  assert.equal(g[0].id, 1);
  g.forEach(x => assert.ok(Number.isInteger(x.seed)));
});
