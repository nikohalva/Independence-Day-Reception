import test from 'node:test'; import assert from 'node:assert/strict';
import { createSound } from '../src/audio/sound.js';

test('no AudioContext available: everything is a no-op', async () => {
  const s = createSound(undefined);
  await s.unlock(); s.babble(1, 1); s.stopBabble(); s.slap(); s.whoosh(); s.jingle();
  s.startAmbience(); s.stopAmbience(); s.setMuted(true); assert.equal(s.muted, true);
});
test('AudioContext constructor that throws is survived', async () => {
  const s = createSound(class { constructor() { throw new Error('blocked'); } });
  await assert.doesNotReject(s.unlock()); assert.doesNotThrow(() => s.slap());
});

function makeFakeCtx() {
  const log = { ctxs: [], oscStarts: 0, srcStarts: 0, buffers: 0, resumed: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, ...extra });
  class Fake {
    constructor() { this.currentTime = 0; this.state = 'suspended'; this.sampleRate = 8000;
      this.destination = node(); log.ctxs.push(this); }
    resume() { log.resumed++; this.state = 'running'; return Promise.resolve(); }
    createGain() { return node({ gain: param() }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param(), type: '' }); }
    createOscillator() { return node({ frequency: param(), type: '', start() { log.oscStarts++; }, stop() {} }); }
    createBufferSource() { return node({ buffer: null, loop: false, playbackRate: param(),
      start() { log.srcStarts++; }, stop() {} }); }
    createBuffer(ch, len) { log.buffers++; return { getChannelData: () => new Float32Array(len) }; }
  }
  return { Fake, log };
}

test('methods are no-ops before unlock; unlock creates one context and resumes it', async () => {
  const { Fake, log } = makeFakeCtx();
  const s = createSound(Fake);
  s.slap(); s.babble(1, 1); s.startAmbience();
  assert.equal(log.ctxs.length, 0);
  await s.unlock(); await s.unlock();
  assert.equal(log.ctxs.length, 1);
  assert.ok(log.resumed >= 1);
  assert.equal(log.buffers, 1);
});

test('effects start sources after unlock; ambience is idempotent', async () => {
  const { Fake, log } = makeFakeCtx();
  const s = createSound(Fake); await s.unlock();
  s.slap(); s.whoosh(); s.jingle();
  assert.ok(log.srcStarts >= 2 && log.oscStarts >= 4);
  s.startAmbience(); const afterFirst = log.oscStarts + log.srcStarts;
  s.startAmbience(); assert.equal(log.oscStarts + log.srcStarts, afterFirst);
  s.stopAmbience(); s.stopAmbience();
});

test('babble replaces the running voice and stopBabble cancels it', async () => {
  const { Fake, log } = makeFakeCtx();
  const s = createSound(Fake); await s.unlock();
  s.babble(1, 5); const n = log.oscStarts; assert.ok(n >= 1);
  s.stopBabble();
  await new Promise(r => setTimeout(r, 300));
  assert.equal(log.oscStarts, n);
  s.babble(1, 5); s.babble(1.2, 5); s.stopBabble();
});

test('muted persists before unlock', async () => {
  const { Fake } = makeFakeCtx();
  const s = createSound(Fake); s.setMuted(true); assert.equal(s.muted, true);
  await s.unlock(); s.setMuted(false); assert.equal(s.muted, false);
});
