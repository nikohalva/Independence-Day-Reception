import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame } from '../src/logic/game.js';
const idle = { x: 0, y: 0, pressed: false, shake: 0, taps: 0 };
const run = (g, secs, input = idle) => { const ev = []; for (let t = 0; t < secs; t += 0.05) ev.push(...g.update(0.05, input)); return ev; };
const untilOffering = g => { for (let i = 0; i < 200 && g.state().guestPhase !== 'offering'; i++) g.update(0.05, idle); };
test('a guest arrives, offers, and a perfect grip greets them', () => {
  const g = createGame({ seed: 3 }); g.start(); untilOffering(g);
  const p = g.state().guestHand;
  const ev = g.update(0.016, { ...p, pressed: true, shake: 0, taps: 0 });
  const grip = ev.find(e => e.type === 'grip');
  assert.ok(['perfect', 'good'].includes(grip.quality));
  assert.equal(g.state().greeted, 1);
});
test('air grip keeps the guest offering', () => {
  const g = createGame({ seed: 3 }); g.start(); untilOffering(g);
  const h = g.state().guestHand;
  g.update(0.016, { x: h.x > 0 ? -0.9 : 0.9, y: 0.9, pressed: true, shake: 0, taps: 0 });
  assert.equal(g.state().guestPhase, 'offering'); assert.equal(g.state().greeted, 0);
});
test('huge dt is clamped (tab was backgrounded)', () => {
  const g = createGame({ seed: 3 }); g.start(); const p0 = g.state().progress;
  g.update(30, idle);
  assert.ok(g.state().progress - p0 <= 0.1 / 150 + 1e-9);
});
test('round ends exactly once and start() resets', () => {
  const g = createGame({ seed: 3 }); g.start();
  const ev = run(g, 160);
  assert.equal(ev.filter(e => e.type === 'end').length, 1);
  assert.equal(ev.filter(e => e.type === 'breakStart').length, 1);
  assert.equal(g.state().phase, 'ended'); assert.deepEqual(g.update(0.05, idle), []);
  g.start(); assert.equal(g.state().phase, 'playing'); assert.equal(g.state().score, 0);
});
test('a yapper holds until shaken loose', () => {
  const g = createGame({ seed: 3 }); g.start();
  // find a yapper by playing through guests with perfect grips
  let found = false;
  for (let i = 0; i < 4000 && !found; i++) {
    const s = g.state();
    if (s.guestPhase === 'offering') {
      g.update(0.016, { ...s.guestHand, pressed: true, shake: 0, taps: 0 });
      found = g.state().guestPhase === 'holding';
    } else g.update(0.05, idle);
  }
  assert.ok(found, 'expected a yapper within the round');
  run(g, 1, idle); assert.equal(g.state().guestPhase, 'holding');
  const ev = run(g, 1, { x: 0, y: 0, pressed: false, shake: 0.2, taps: 0 });
  assert.ok(ev.some(e => e.type === 'yapEscape'));
});
test('queue grows when behind schedule', () => {
  const g = createGame({ seed: 3 }); g.start(); const q0 = g.state().queueLength;
  untilOffering(g); run(g, 20); // ignore the guest: wait penalty
  assert.ok(g.state().queueLength > q0);
});
test('idle before start; bad dt and missing input are tolerated', () => {
  const g = createGame({ seed: 3 });
  assert.equal(g.state().phase, 'idle'); assert.deepEqual(g.update(0.05, idle), []);
  g.start();
  g.update(NaN, undefined); g.update(-1, {});
  assert.equal(g.state().progress, 0);
});
test('same seed gives the same first guest after restart', () => {
  const g = createGame({ seed: 9 }); g.start(); untilOffering(g); const a = g.state().guest;
  g.start(); untilOffering(g); assert.deepEqual(g.state().guest, a);
});
