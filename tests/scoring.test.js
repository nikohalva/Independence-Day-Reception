import test from 'node:test'; import assert from 'node:assert/strict';
import { createScore } from '../src/logic/scoring.js';
test('points, greeted and streak', () => {
  const s = createScore();
  s.applyGrip('perfect'); s.applyGrip('good'); s.applyGrip('wrist');
  assert.equal(s.score, 475); assert.equal(s.greeted, 3); assert.equal(s.streak, 0); assert.equal(s.bestStreak, 2);
});
test('5-streak bonus', () => {
  const s = createScore(); for (let i = 0; i < 5; i++) s.applyGrip('perfect');
  assert.equal(s.score, 5 * 300 + 100);
});
test('click spamming never makes score negative and schedule stays in [0,1]', () => {
  const s = createScore();
  for (let i = 0; i < 200; i++) s.applyGrip('air');
  assert.equal(s.score, 0); assert.equal(s.schedule, 1); assert.equal(s.greeted, 0);
  for (let i = 0; i < 200; i++) s.applyGrip('perfect');
  assert.equal(s.schedule, 0);
});
test('waiting past 4 s and yapper holding push schedule', () => {
  const s = createScore(); s.applyWait(3, 1); assert.equal(s.schedule, 0);
  s.applyWait(6, 2); assert.ok(Math.abs(s.schedule - 0.06) < 1e-9);
  s.applyHold(1); assert.ok(Math.abs(s.schedule - 0.12) < 1e-9);
});
test('escape bonus fast vs slow', () => {
  const s = createScore(); assert.equal(s.applyEscape(1.5), 200); assert.equal(s.applyEscape(3), 50);
  assert.equal(s.score, 250);
});
test('air resets streak; bonus fires again at 10', () => {
  const s = createScore();
  for (let i = 0; i < 4; i++) s.applyGrip('good');
  s.applyGrip('air'); assert.equal(s.streak, 0); assert.equal(s.bestStreak, 4);
  for (let i = 0; i < 10; i++) s.applyGrip('perfect');
  assert.equal(s.score, 4 * 150 + 10 * 300 + 200);
});
