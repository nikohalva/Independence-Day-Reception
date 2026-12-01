import test from 'node:test'; import assert from 'node:assert/strict';
import { createClock } from '../src/logic/clock.js';
import { CONFIG } from '../src/config.js';
const mk = () => createClock(CONFIG);
test('starts at 18:30', () => assert.equal(mk().text(), '18:30'));
test('halfway reaches 19:30 and starts the break', () => {
  const c = mk(); let f;
  for (let i = 0; i < 750; i++) f = c.tick(0.1); // 75 s
  assert.equal(c.text(), '19:30'); assert.ok(c.inBreak());
});
test('clock does not advance during break; break ends after 3 s', () => {
  const c = mk(); for (let i = 0; i < 750; i++) c.tick(0.1);
  const p = c.progress(); let ended = false;
  for (let i = 0; i < 30; i++) ended = c.tick(0.1).breakEnded || ended;
  assert.equal(c.progress(), p); assert.ok(ended); assert.ok(!c.inBreak());
});
test('ends at 20:30 after 150 s of play + break', () => {
  const c = mk(); let ended = 0;
  for (let i = 0; i < 1600; i++) if (c.tick(0.1).ended) ended++;
  assert.equal(ended, 1); assert.ok(c.isOver()); assert.equal(c.text(), '20:30');
});
