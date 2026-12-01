import { CONFIG } from '../config.js';
import { RANKS } from '../content.js';
import { createRng } from './rng.js';
import { createClock } from './clock.js';
import { createGuestFactory } from './guests.js';
import { handPosition } from './handMotion.js';
import { evaluateGrip } from './grip.js';
import { createScore } from './scoring.js';
import { createEscape } from './escape.js';

const EPS = 1e-9;
const num = (v) => (Number.isFinite(v) ? v : 0);
const lerp = (a, b, t) => a + (b - a) * t;

export function createGame({ seed, cfg = CONFIG } = {}) {
  const baseSeed = Number.isFinite(seed) ? seed : Date.now() & 0x7fffffff;
  let phase = 'idle';
  let clock, score, factory, escape;
  let guest, guestPhase, guestHand, timer, offerTime, heldSeconds, stepDelay;

  function waitForNext() {
    guest = null; guestPhase = null; guestHand = null; timer = 0;
    stepDelay = lerp(cfg.stepUpDelayOnTime, cfg.stepUpDelayBehind, score.schedule);
  }

  function start() {
    factory = createGuestFactory(createRng(baseSeed));
    clock = createClock(cfg);
    score = createScore(cfg);
    escape = null;
    offerTime = 0; heldSeconds = 0;
    waitForNext();
    phase = 'playing';
  }

  function stepGuest(dt, input, events) {
    if (!guest) {
      timer += dt;
      if (timer >= stepDelay - EPS) {
        guest = factory.next(clock.progress());
        guestPhase = 'approaching'; timer = 0; offerTime = 0;
        events.push({ type: 'guestArrive', guest });
      }
    } else if (guestPhase === 'approaching') {
      timer += dt;
      if (timer >= cfg.approachSeconds - EPS) {
        guestPhase = 'offering'; offerTime = 0; guestHand = handPosition(guest, 0);
      }
    } else if (guestPhase === 'offering') {
      // The press is judged against the hand as currently shown, before time advances.
      if (input.pressed) {
        const quality = evaluateGrip({ x: input.x, y: input.y }, guestHand, cfg);
        score.applyGrip(quality);
        events.push({ type: 'grip', quality, guest });
        if (quality !== 'air') {
          timer = 0;
          if (guest.type === 'yapper') {
            guestPhase = 'holding'; escape = createEscape(cfg); heldSeconds = 0;
            events.push({ type: 'yapHold', guest });
          } else {
            guestPhase = 'shaking';
          }
          return;
        }
      }
      score.applyWait(offerTime, dt);
      offerTime += dt;
      guestHand = handPosition(guest, offerTime);
    } else if (guestPhase === 'shaking') {
      timer += dt;
      if (timer >= cfg.shakeSeconds - EPS) { guestPhase = 'leaving'; timer = 0; }
    } else if (guestPhase === 'holding') {
      escape.addShake(input.shake);
      for (let i = 0; i < input.taps; i++) escape.addTap();
      score.applyHold(dt);
      heldSeconds += dt;
      if (escape.done()) {
        const bonus = score.applyEscape(heldSeconds);
        events.push({ type: 'yapEscape', guest, bonus, seconds: heldSeconds });
        guestPhase = 'leaving'; timer = 0;
      }
    } else if (guestPhase === 'leaving') {
      timer += dt;
      if (timer >= cfg.leaveSeconds - EPS) {
        events.push({ type: 'guestLeave', guest });
        waitForNext();
      }
    }
  }

  function rank() {
    let title = RANKS[0].title;
    for (const r of RANKS) if (r.minScore <= score.score) title = r.title;
    return title;
  }

  function update(rawDt, rawInput) {
    if (phase === 'idle' || phase === 'ended') return [];
    const dt = Math.min(Math.max(0, num(rawDt)), cfg.maxDt);
    const i = rawInput || {};
    const input = {
      x: num(i.x), y: num(i.y), pressed: i.pressed === true,
      shake: num(i.shake), taps: Math.max(0, Math.floor(num(i.taps))),
    };
    const events = [];
    if (phase === 'playing') stepGuest(dt, input, events);
    const flags = clock.tick(dt);
    if (flags.breakStarted) { phase = 'break'; events.push({ type: 'breakStart' }); }
    if (flags.breakEnded) { phase = 'playing'; events.push({ type: 'breakEnd' }); }
    if (flags.ended) {
      phase = 'ended';
      events.push({
        type: 'end',
        summary: { score: score.score, greeted: score.greeted, bestStreak: score.bestStreak, rank: rank() },
      });
    }
    return events;
  }

  function state() {
    if (phase === 'idle') {
      return {
        phase, clockText: '', progress: 0, score: 0, schedule: 0, streak: 0, bestStreak: 0, greeted: 0,
        queueLength: cfg.queueBase, guest: null, guestPhase: null, guestHand: null, offerTime: 0, escapeProgress: 0,
      };
    }
    return {
      phase,
      clockText: clock.text(),
      progress: clock.progress(),
      score: score.score,
      schedule: score.schedule,
      streak: score.streak,
      bestStreak: score.bestStreak,
      greeted: score.greeted,
      queueLength: cfg.queueBase + Math.round(score.schedule * cfg.queueExtraMax),
      guest,
      guestPhase,
      guestHand: guestHand ? { ...guestHand } : null,
      offerTime,
      escapeProgress: guestPhase === 'holding' && escape ? escape.progress() : 0,
    };
  }

  return { start, update, state };
}
