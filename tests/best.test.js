import test from 'node:test'; import assert from 'node:assert/strict';
import { loadBest, saveBest } from '../src/logic/best.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
test('round-trips and keeps the max', () => {
  const s = mem(); saveBest(s, 900); saveBest(s, 400); assert.equal(loadBest(s), 900);
});
test('missing or garbage gives 0', () => {
  const s = mem(); assert.equal(loadBest(s), 0); s.setItem('linnan-juhlat-best', 'abc'); assert.equal(loadBest(s), 0);
  s.setItem('linnan-juhlat-best', '-5'); assert.equal(loadBest(s), 0);
  s.setItem('linnan-juhlat-best', 'Infinity'); assert.equal(loadBest(s), 0);
});
test('throwing storage never throws', () => {
  assert.equal(loadBest(broken), 0); assert.doesNotThrow(() => saveBest(broken, 5));
  assert.equal(loadBest(undefined), 0);
});
