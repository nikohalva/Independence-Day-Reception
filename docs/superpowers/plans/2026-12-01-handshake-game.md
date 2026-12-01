# Linnan juhlat: The Handshake Line — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A first-person browser party game where you play the President at the Independence Day greeting line, catching and shaking guests' moving hands (including clingy "yappers") against the evening's clock, hosted on GitHub Pages.

**Architecture:** Static site, no build step. All game rules live in pure ES modules under `src/logic/` (no DOM, no three.js) and are unit-tested with Node's built-in test runner. `src/render/` (three.js), `src/audio/` (Web Audio) and `src/ui/` (DOM HUD) only *display* the state that `src/logic/game.js` produces. Both hands live in one shared 2D "handshake plane" (x, y in −1…1) so what the player sees overlapping is exactly what the logic scores.

**Tech Stack:** HTML + CSS + JavaScript ES modules; three.js `0.160.0` via import map from `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js`; Web Audio API; Node ≥ 20 `node --test` (no npm dependencies); local preview with `python -m http.server 8000`.

**Spec:** `docs/superpowers/specs/2026-12-01-handshake-game-design.md` — read it before starting any task.

## Global Constraints

- No bundler, no npm dependencies. `package.json` exists only for `"type": "module"` and the `test` script.
- All paths in HTML/JS are **relative** (`./src/main.js`, never `/src/main.js`) so the site works under `https://<user>.github.io/Independence-Day-Reception/`.
- External code only via the import map, pinned to `three@0.160.0`. No other CDNs, no fonts, no audio or image files: all sound is synthesized, all visuals are geometry.
- `src/logic/**` must not touch `window`, `document`, `three`, or `AudioContext`, so it runs under Node.
- The President is never shown beyond his own hands and dark tailcoat sleeves. All guests are invented characters with invented Finnish names. Dress code: white tie and tails, dark suits, dress uniforms, long gowns, Finnish national costumes. **No tuxedos.**
- Tone of all copy: affectionate and light-hearted, never mocking.
- Round length 150 real seconds; in-game clock 18:30 → 20:30; break interstitial at 19:30 for 3 real seconds.
- Must work with mouse (desktop) and touch (phone), portrait and landscape.
- `localStorage` access always wrapped in try/catch.
- Audio starts only after the first user gesture (the start-screen tap).

## Review Focus

1. **Tab backgrounded / huge frame delta** — when a player switches apps and comes back, the clock must not jump and guests must not pile up instantly. `update(dt)` clamps `dt` to `0.1`. Test in Task 5.
2. **Resize or phone rotation mid-round** — catches must stay fair after the canvas changes size. Pointer→plane mapping is a pure function of the element rect. Test in Task 6.
3. **Click spamming** — repeated misses penalise, but score never goes below 0 and the schedule meter stays within [0, 1]. Test in Task 4.
4. **Private browsing / blocked storage** — best score load/save must not throw when `localStorage` throws. Test in Task 4.
5. **No audio available** (old browser, autoplay blocked, Node) — `createSound()` must return a working no-op object instead of throwing, so the game stays playable silent. Test in Task 7.

---

## File Structure

```
index.html                 page shell, import map, HUD markup, start/end overlays
style.css                  HUD, lower-third, overlays, mobile layout
package.json               {"type":"module","scripts":{"test":"node --test"}}
.nojekyll                  disables Jekyll on GitHub Pages
README.md                  how to play, run locally, deploy
src/config.js              all tuning constants (single source of numbers)
src/content.js             names, outfits, captions, rank titles (copy only)
src/logic/rng.js           seeded RNG
src/logic/clock.js         evening clock, break, end
src/logic/guests.js        guest factory (type, name, outfit, pitch, seed)
src/logic/handMotion.js    guest hand position over time, per behaviour
src/logic/grip.js          grip quality from two plane positions
src/logic/scoring.js       score, streak, schedule meter
src/logic/escape.js        yapper "polite exit" bar
src/logic/best.js          best-score persistence (storage injected)
src/logic/game.js          state machine combining everything; emits events
src/input.js               pointer → plane mapping, presses, shake distance
src/render/scene.js        three.js renderer, camera, palace hall, decor
src/render/people.js       guest figures + queue
src/render/hands.js        player hand + guest hand meshes on the plane
src/audio/sound.js         Web Audio synth (babble, slap, whoosh, jingle, ambience)
src/ui/hud.js              DOM HUD: clock, score, meter, lower-third, overlays
src/main.js                bootstraps, game loop, routes events to render/audio/ui
tests/*.test.js            one test file per logic module + input mapping
```

## Shared conventions

- **Plane coordinates:** `{x, y}`, x ∈ [−1, 1] left→right, y ∈ [−1, 1] bottom→top. The guest's fingers point toward **+y**, so a player hand above the palm is on the fingertips; below the palm is the wrist.
- **Guest types:** `'steady' | 'nervous' | 'athlete' | 'hugger' | 'yapper'`.
- **Grip qualities:** `'perfect' | 'good' | 'fingertips' | 'wrist' | 'air'`.

---

### Task 1: Project scaffold, RNG and evening clock

**Files:**
- Create: `package.json`, `.nojekyll` (empty), `src/config.js`, `src/logic/rng.js`, `src/logic/clock.js`
- Test: `tests/rng.test.js`, `tests/clock.test.js`

**Interfaces:**
- Produces:
  - `src/config.js` exports `CONFIG` (frozen object) with at least:
    ```js
    roundSeconds: 150, startMinutes: 18*60+30, endMinutes: 20*60+30,
    breakAtProgress: 0.5, breakSeconds: 3, maxDt: 0.1
    ```
    Later tasks add their own keys to this object.
  - `createRng(seed: number) => () => number` — mulberry32, returns floats in [0, 1).
  - `createClock({roundSeconds, startMinutes, endMinutes, breakAtProgress, breakSeconds}) => Clock`
    - `tick(dt: number): {breakStarted: boolean, breakEnded: boolean, ended: boolean}` — flags true only on the tick where it happens.
    - `progress(): number` in [0, 1] (excludes break time), `text(): string` `"HH:MM"`, `inBreak(): boolean`, `isOver(): boolean`.

- [ ] **Step 1: Write `package.json`** with exactly `{"name":"linnan-juhlat-handshake","private":true,"type":"module","scripts":{"test":"node --test"}}` and create empty `.nojekyll`.

- [ ] **Step 2: Write the failing tests**

```js
// tests/rng.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRng } from '../src/logic/rng.js';
test('same seed gives same sequence', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
test('values are in [0,1)', () => {
  const r = createRng(7);
  for (let i = 0; i < 1000; i++) { const v = r(); assert.ok(v >= 0 && v < 1); }
});
```

```js
// tests/clock.test.js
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot find module `src/logic/rng.js`.

- [ ] **Step 4: Implement `CONFIG`, `createRng`, `createClock`.** Clock minutes = `startMinutes + progress * (endMinutes - startMinutes)`, floored; tolerate float drift so 75.0 s reads `19:30` (compare with a small epsilon).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test` — Expected: all PASS.

- [ ] **Step 6: Commit**

```bash
git add package.json .nojekyll src/config.js src/logic tests
git commit -m "feat: scaffold project with seeded rng and evening clock"
```

---

### Task 2: Content and guest factory

**Files:**
- Create: `src/content.js`, `src/logic/guests.js`
- Modify: `src/config.js` (add keys)
- Test: `tests/guests.test.js`

**Interfaces:**
- Consumes: `createRng`, `CONFIG`.
- Produces:
  - `src/content.js` exports: `FIRST_NAMES: string[]` (≥ 30 Finnish first names, mixed genders), `LAST_NAMES: string[]` (≥ 30 Finnish surnames), `OUTFITS: string[]` = `['tailcoat','dark_suit','uniform','gown','national_costume']`, `CAPTIONS: Record<'perfect'|'good'|'fingertips'|'wrist'|'air'|'yapEscapeFast'|'yapEscapeSlow'|'break', string[]>` (≥ 3 each), `RANKS: {minScore:number, title:string}[]` sorted ascending (≥ 5, first has `minScore: 0`). Example lines to set the tone: perfect → "A textbook presidential handshake."; air → "The President greets… the air."; yapEscapeFast → "The President masterfully ends the conversation."; break → "A short pause in the greeting line."
  - Config keys: `typeWeights: {steady: 3, nervous: 3, athlete: 2, hugger: 1}`, `yapperChanceStart: 0.08`, `yapperChanceEnd: 0.30`.
  - `createGuestFactory(rng: () => number) => { next(progress: number): Guest }` where
    `Guest = {id: number, name: string, type: GuestType, outfit: string, pitch: number /*0.8–1.4*/, seed: number /*int*/, base: {x: number, y: number}}`.
    `base` is the hand's resting point: x ∈ [−0.35, 0.35], y ∈ [−0.25, 0.15].
    Yapper chance = lerp(`yapperChanceStart`, `yapperChanceEnd`, progress); otherwise pick by `typeWeights`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/guests.test.js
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
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/content.js` and `createGuestFactory`.**
- [ ] **Step 4: Run** `npm test` — Expected: all PASS.
- [ ] **Step 5: Commit** — `git add src tests && git commit -m "feat: guest factory with rising yapper frequency"`

---

### Task 3: Guest hand motion

**Files:**
- Create: `src/logic/handMotion.js`
- Test: `tests/handMotion.test.js`

**Interfaces:**
- Consumes: `Guest` from Task 2, `createRng`.
- Produces: `handPosition(guest: Guest, t: number) => {x, y}` — `t` = seconds since the hand was offered. Pure and deterministic (derive any randomness from `guest.seed`; do not keep hidden state between calls). Output always clamped to [−1, 1].

Behaviours (values are the spec for the tests):
- `steady`: eases from `(base.x, -1.1)` to `base` over 1.2 s (ease-out), then exactly `base`.
- `nervous`: arrives like steady over 0.6 s, then `base` + tremble, amplitude ≤ 0.045, ~9 Hz, x and y with different phases.
- `athlete`: reaches base in 0.25 s with overshoot ≤ 0.08, settled within 0.02 of base by t ≥ 0.6.
- `hugger`: slow figure-eight drift around base, amplitude 0.22, period ~2.5 s, from t = 0.
- `yapper`: "talking with hands": every 0.55–0.95 s (seeded) picks a new point within 0.35 of base and eases there in 0.2 s. Positions for the same `t` and seed are identical across calls.

- [ ] **Step 1: Write the failing tests**

```js
// tests/handMotion.test.js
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
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement `handPosition`.** For the yapper, regenerate the gesture schedule from `createRng(guest.seed)` on each call by walking segments up to `t` (cheap: < 20 segments per round).
- [ ] **Step 4: Run** `npm test` — Expected: all PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: per-behaviour guest hand motion"` (add the new files first).

---

### Task 4: Grip, scoring, yapper escape, best score

**Files:**
- Create: `src/logic/grip.js`, `src/logic/scoring.js`, `src/logic/escape.js`, `src/logic/best.js`
- Modify: `src/config.js`
- Test: `tests/grip.test.js`, `tests/scoring.test.js`, `tests/escape.test.js`, `tests/best.test.js`

**Interfaces:**
- Produces:
  - Config keys: `gripPerfect: 0.06, gripGood: 0.12, gripMax: 0.22`, `points: {perfect: 300, good: 150, fingertips: 25, wrist: 25, air: 0}`, `scheduleDelta: {perfect: -0.08, good: -0.04, fingertips: 0.05, wrist: 0.05, air: 0.10}`, `waitPenaltyAfter: 4, waitPenaltyPerSec: 0.03`, `holdPenaltyPerSec: 0.06`, `escapeRequired: 2.5, escapeTapValue: 0.15, escapeFastSeconds: 2, escapeBonusFast: 200, escapeBonusSlow: 50`, `streakBonusEvery: 5, streakBonus: 100`.
  - `evaluateGrip(player: {x,y}, hand: {x,y}, cfg = CONFIG) => GripQuality` — d ≤ gripPerfect → perfect; ≤ gripGood → good; ≤ gripMax → (player.y > hand.y ? 'fingertips' : 'wrist'); else 'air'.
  - `createScore(cfg = CONFIG) => Score` with `applyGrip(q)`, `applyWait(waitedSeconds, dt)` (adds `waitPenaltyPerSec * dt` only when `waitedSeconds > waitPenaltyAfter`), `applyHold(dt)`, `applyEscape(seconds) => bonus:number`, and getters `score`, `schedule` (0 = on time … 1 = badly behind, clamped), `streak` (consecutive perfect/good; any other quality resets), `bestStreak`, `greeted` (count of non-air grips). Every 5th consecutive streak step adds `streakBonus`.
  - `createEscape(cfg = CONFIG) => {addShake(distance: number), addTap(), progress(): number /*0..1*/, done(): boolean}`.
  - `loadBest(storage) => number` (0 on missing/invalid/throwing), `saveBest(storage, score) => void` (keeps max, never throws). Key: `'linnan-juhlat-best'`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/grip.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { evaluateGrip } from '../src/logic/grip.js';
const h = { x: 0, y: 0 };
test('grip qualities by distance and side', () => {
  assert.equal(evaluateGrip({ x: 0.03, y: 0 }, h), 'perfect');
  assert.equal(evaluateGrip({ x: 0.1, y: 0 }, h), 'good');
  assert.equal(evaluateGrip({ x: 0, y: 0.18 }, h), 'fingertips');
  assert.equal(evaluateGrip({ x: 0, y: -0.18 }, h), 'wrist');
  assert.equal(evaluateGrip({ x: 0.5, y: 0 }, h), 'air');
});
```

```js
// tests/scoring.test.js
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
});
```

```js
// tests/escape.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { createEscape } from '../src/logic/escape.js';
test('shaking and tapping fill the bar', () => {
  const e = createEscape(); e.addShake(1.25); assert.equal(e.progress(), 0.5); assert.ok(!e.done());
  for (let i = 0; i < 9; i++) e.addTap();
  assert.equal(e.progress(), 1); assert.ok(e.done());
});
```

```js
// tests/best.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadBest, saveBest } from '../src/logic/best.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
test('round-trips and keeps the max', () => {
  const s = mem(); saveBest(s, 900); saveBest(s, 400); assert.equal(loadBest(s), 900);
});
test('missing or garbage gives 0', () => {
  const s = mem(); assert.equal(loadBest(s), 0); s.setItem('linnan-juhlat-best', 'abc'); assert.equal(loadBest(s), 0);
});
test('throwing storage never throws', () => {
  assert.equal(loadBest(broken), 0); assert.doesNotThrow(() => saveBest(broken, 5));
  assert.equal(loadBest(undefined), 0);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement the four modules and config keys.**
- [ ] **Step 4: Run** `npm test` — Expected: all PASS.
- [ ] **Step 5: Commit** — `git add src tests && git commit -m "feat: grip evaluation, scoring, yapper escape, best score"`

---

### Task 5: Game state machine

**Files:**
- Create: `src/logic/game.js`
- Modify: `src/config.js`
- Test: `tests/game.test.js`

**Interfaces:**
- Consumes: everything from Tasks 1–4.
- Produces:
  - Config keys: `approachSeconds: 0.4, shakeSeconds: 0.5, leaveSeconds: 0.4, stepUpDelayOnTime: 0.6, stepUpDelayBehind: 0.25, queueBase: 3, queueExtraMax: 6`.
  - `createGame({seed?: number, cfg?: object} = {}) => Game`
    - `start(): void` — resets everything (score, clock, factory with seed, guest) to a fresh round; phase `'playing'`.
    - `update(dt: number, input: {x: number, y: number, pressed: boolean, shake: number, taps: number}) => GameEvent[]` — `dt` is clamped to `cfg.maxDt`. `pressed` = a grip attempt at `(x, y)` this frame; `taps` = presses counted while holding (for escape); `shake` = plane distance moved this frame.
    - `state(): GameState`
  - `GameEvent` (discriminated by `type`): `{type:'guestArrive', guest}`, `{type:'grip', quality, guest}`, `{type:'yapHold', guest}`, `{type:'yapEscape', guest, bonus, seconds}`, `{type:'guestLeave', guest}`, `{type:'breakStart'}`, `{type:'breakEnd'}`, `{type:'end', summary: {score, greeted, bestStreak, rank: string}}`.
  - `GameState = {phase: 'idle'|'playing'|'break'|'ended', clockText, progress, score, schedule, streak, bestStreak, greeted, queueLength, guest: Guest|null, guestPhase: 'approaching'|'offering'|'shaking'|'holding'|'leaving'|null, guestHand: {x,y}|null, offerTime: number, escapeProgress: number}`.

Guest lifecycle (the rules the tests pin):
1. After the previous guest leaves, wait `lerp(stepUpDelayOnTime, stepUpDelayBehind, schedule)`, then a new guest from the factory: emit `guestArrive`, phase `approaching` for `approachSeconds` (presses ignored, `guestHand` null).
2. `offering`: `guestHand = handPosition(guest, offerTime)`. On `pressed`: evaluate grip. `air` → emit `grip`, apply score, guest stays. Any other quality → emit `grip`, apply score; yapper with non-air → phase `holding` (emit `yapHold`); others → `shaking` for `shakeSeconds` then `leaving`. Every frame in `offering` calls `applyWait(offerTime, dt)`.
3. `holding`: feed `input.shake` to `addShake`, `input.taps` to `addTap`, `applyHold(dt)`. When `done()`: `applyEscape(heldSeconds)`, emit `yapEscape`, → `leaving`.
4. `leaving` for `leaveSeconds`, emit `guestLeave`, guest cleared.
5. Clock break: emit `breakStart`/`breakEnd`; during break the guest machine is frozen and presses are ignored. Clock end: emit `end` once, phase `'ended'`, further updates return `[]`.
6. `queueLength = queueBase + round(schedule * queueExtraMax)`. Rank = title of the highest `RANKS` entry with `minScore <= score`.

- [ ] **Step 1: Write the failing tests** (helper drives frames)

```js
// tests/game.test.js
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
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement `createGame`.**
- [ ] **Step 4: Run** `npm test` — Expected: all PASS (if the yapper test can't find one with seed 3, change the seed in that test only, not the logic).
- [ ] **Step 5: Commit** — `git add src tests && git commit -m "feat: game state machine for the greeting line"`

---

### Task 6: Page shell, input, and HUD

**Files:**
- Create: `index.html`, `style.css`, `src/input.js`, `src/ui/hud.js`
- Test: `tests/input.test.js`

**Interfaces:**
- Produces:
  - `toPlane(clientX: number, clientY: number, rect: {left, top, width, height}) => {x, y}` — maps the **central square** of the rect (side = `min(width, height) * 0.9`) to [−1, 1], +y up; points outside are clamped; normalise `-0` to `0` (tests use `deepEqual`). Exported from `src/input.js`.
  - `createInput(element: HTMLElement) => { read(): {x, y, pressed, shake, taps}, onFirstGesture(cb: () => void) }` — pointer events (`pointermove`, `pointerdown`), `touch-action: none` on the element, re-reads `getBoundingClientRect()` on every event. `read()` returns accumulated values since the last call and resets `pressed`, `shake`, `taps`. On touch, a `pointerdown` also moves the hand to that point before pressing.
  - `createHud(root: HTMLElement) => { update(state: GameState), caption(text: string, kind: 'good'|'bad'|'info'), nameplate(name: string), showStart(best: number, onStart: () => void), showEnd(summary, best: number, onAgain: () => void), showBreak(text: string), hideOverlays(), setMuteHandler(cb: (muted: boolean) => void) }`.
- `index.html`: `<canvas id="game">`, `<div id="hud">` with clock, score, schedule meter ("On schedule" ↔ "Behind schedule"), escape bar (visible only when `guestPhase === 'holding'`), "LIVE ●" bug top-left, lower-third for nameplate + caption, mute button, start overlay (title "Linnan juhlat", subtitle "The Handshake Line", one line "Catch each guest's hand. Shake loose the talkers.", best score, "Tap to begin"), end overlay (score, guests greeted, best streak, rank, best, "Play again"). Import map for `three` exactly as in Tech Stack. Script: `<script type="module" src="./src/main.js">`. `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- `style.css`: full-viewport canvas, broadcast-style lower-third (dark navy band, white text, thin blue-and-white accent), HUD readable at 375 px width, safe-area insets.

- [ ] **Step 1: Write the failing test**

```js
// tests/input.test.js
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
```

`src/input.js` must not touch `window`/`document` at import time, so the test can import it in Node.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement `toPlane`, `createInput`, `createHud`, `index.html`, `style.css`.** Create a temporary `src/main.js` that only wires `createHud` + `showStart` so the page can be checked.
- [ ] **Step 4: Run** `npm test` — Expected: all PASS.
- [ ] **Step 5: Manual check.** Run `python -m http.server 8000` from the repo root, open `http://localhost:8000`. Expected: start overlay visible, no console errors, layout fine at 375×812 and at desktop width.
- [ ] **Step 6: Commit** — `git add index.html style.css src tests && git commit -m "feat: page shell, pointer input and broadcast HUD"`

---

### Task 7: Sound

**Files:**
- Create: `src/audio/sound.js`
- Test: `tests/sound.test.js`

**Interfaces:**
- Produces: `createSound(AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext) => Sound` with `unlock(): Promise<void>`, `babble(pitch: number, seconds: number): void`, `stopBabble(): void`, `slap(): void`, `whoosh(): void`, `jingle(): void`, `startAmbience(): void`, `stopAmbience(): void`, `setMuted(m: boolean): void`, `muted: boolean`. If `AudioCtx` is undefined or construction throws, every method is a safe no-op. The context is only created inside `unlock()`.

Sound recipes (builder tunes by ear):
- **babble:** sequence of 70–140 ms "syllables": a square/sawtooth oscillator through a band-pass filter whose frequency jumps between 2–3 formant-ish values; base pitch `180 * pitch` Hz with random ±15 % per syllable; short gain envelope per syllable. Looping until `seconds` elapse or `stopBabble()`.
- **slap:** 60 ms white-noise burst through low-pass ~1.5 kHz + a 120 Hz thump.
- **whoosh:** 250 ms noise through a band-pass sweeping 2 kHz → 400 Hz.
- **jingle:** three quick sine notes (e.g. G5–C6–E6), soft.
- **ambience:** low pink-ish noise murmur (quiet) + a gentle chamber-style loop: slow triangle-wave arpeggio over a sustained chord, about −24 dB.

- [ ] **Step 1: Write the failing test**

```js
// tests/sound.test.js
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
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement `createSound`.**
- [ ] **Step 4: Run** `npm test` — Expected: all PASS.
- [ ] **Step 5: Commit** — `git add src tests && git commit -m "feat: synthesized babble and effects"`

---

### Task 8: Palace hall, guests and hands in three.js

**Files:**
- Create: `src/render/scene.js`, `src/render/people.js`, `src/render/hands.js`

**Interfaces:**
- Consumes: `GameState`, `Guest`, plane coordinate convention.
- Produces:
  - `createScene(canvas: HTMLCanvasElement) => { scene, camera, renderer, resize(): void, render(): void }` — `PerspectiveCamera` fov 60 at eye height 1.7 m looking down the hall; pixel ratio `min(devicePixelRatio, 2)`; `resize()` called on `window` resize/orientation change.
  - `planeToWorld(p: {x, y}, camera) => THREE.Vector3` — the handshake plane is 0.6 m in front of the camera; its visible square must match `toPlane`'s central square (size computed from camera fov and aspect so that plane x=±1 / y=±1 lands on the same screen pixels as `toPlane`'s square edges). Exported from `hands.js`.
  - `createPeople(scene) => { arrive(guest), leave(guest), setQueue(n: number), update(dt, state) }` — the current guest stands ~1.1 m in front; queued guests stand in a line receding down the hall; walking on/off is a simple slide. Each outfit is a distinct silhouette/colour built from boxes, cylinders and spheres: tailcoat (black with white bow tie and tails), dark suit, uniform (dark with gold buttons), gown (long cone skirt, varied colours), national costume (striped skirt, vest). Yappers get a floating "…" speech bubble sprite while offering/holding.
  - `createHands(scene, camera) => { update(dt, state, input: {x, y}), onGrip(quality), onEscape() }` — player hand: skin-tone mitten (palm box + thumb) on a dark tailcoat sleeve with white cuff entering from the bottom of the screen, follows `input` via `planeToWorld`. Guest hand: mitten at `state.guestHand` with a sleeve matching the outfit; hidden when `guestHand` is null. `onGrip('perfect'|'good')`: brief up-down shake animation of both hands together; fingertips/wrist: hands meet offset with a squeeze wobble; `air`: player hand snaps closed on nothing.
- Hall (in `scene.js`): parquet-coloured floor, white walls with pale-gold trims, a chandelier (cluster of small emissive spheres + point light), warm ambient light; Finnish-nature 2026 decor: several birch trunks (white cylinders with dark bands) and spruce trees (stacked green cones) along the walls, lingonberry-red accents (bowls of red spheres). A couple of TV cameras on tripods near the walls.

- [ ] **Step 1: Implement `scene.js`, `people.js`, `hands.js`.**
- [ ] **Step 2: Temporary wiring** in `src/main.js`: render the hall, one static guest of each outfit in the queue, the player hand following the pointer, a guest hand at `(0, 0)`.
- [ ] **Step 3: Manual check (fairness).** Serve on `http://localhost:8000`; place the cursor exactly on the guest hand at (0, 0) and at a corner of the plane; log `toPlane` output on click — expected within 0.02 of where the meshes visually are. Repeat after resizing the window to portrait. No console errors.
- [ ] **Step 4: Run** `npm test` — Expected: all PASS (logic unaffected).
- [ ] **Step 5: Commit** — `git add src && git commit -m "feat: palace hall, guests and hands in three.js"`

---

### Task 9: Wire the game loop (playable)

**Files:**
- Modify: `src/main.js` (replace temporary wiring)

**Interfaces:**
- Consumes: `createGame`, `createInput`, `createHud`, `createSound`, `createScene`, `createPeople`, `createHands`, `loadBest`, `saveBest`, `CAPTIONS`, `CONFIG`.

Wiring rules:
- On load: build everything, `hud.showStart(loadBest(localStorage?), onStart)`. Access `localStorage` inside a try/catch getter and pass the result (or `undefined`) to `loadBest`/`saveBest`.
- `onStart`: `await sound.unlock()`, `sound.startAmbience()`, `game.start()`, `hud.hideOverlays()`.
- Loop via `requestAnimationFrame`: `dt = (now - last) / 1000`; `const input = inputs.read()`; `events = game.update(dt, input)`; for each event:
  - `guestArrive` → `people.arrive(guest)`; if yapper `sound.babble(guest.pitch, 30)`.
  - `grip` → `hands.onGrip(q)`; `perfect|good`: `sound.slap()`, `hud.nameplate(guest.name)`, `sound.babble(guest.pitch, 0.6)` (name being said) unless yapper; `fingertips|wrist`: `sound.slap()` + caption kind `'bad'`; `air`: `sound.whoosh()` + caption `'bad'`. Captions are random picks from `CAPTIONS[quality]`; show a caption on every non-perfect grip and on every 5th perfect.
  - `yapEscape` → `sound.stopBabble()`, `hands.onEscape()`, caption from `yapEscapeFast` if `seconds <= CONFIG.escapeFastSeconds` else `yapEscapeSlow`, `sound.jingle()`.
  - `guestLeave` → `people.leave(guest)`, `sound.stopBabble()`.
  - `breakStart` → `hud.showBreak(random CAPTIONS.break)`; `breakEnd` → `hud.hideOverlays()`.
  - `end` → `sound.stopBabble()`, `saveBest(storage, summary.score)`, `hud.showEnd(summary, loadBest(storage), onStart)`.
- Every frame: `people.setQueue(state.queueLength)`, `people.update(dt, state)`, `hands.update(dt, state, input)`, `hud.update(state)`, `scene.render()`.
- Mute button → `sound.setMuted`.
- `document.visibilitychange` hidden → `sound.stopAmbience()`; visible and playing → `sound.startAmbience()` (dt clamp in `game.update` handles the time jump).

- [ ] **Step 1: Implement `src/main.js`.**
- [ ] **Step 2: Run** `npm test` — Expected: all PASS.
- [ ] **Step 3: Manual playtest** at `http://localhost:8000` (desktop) and with the browser's mobile emulation at 375×812:
  - Start → ambience plays; guests step up; perfect grip shows name + slap.
  - Missing shows "air" caption + whoosh; the queue grows when you dawdle.
  - A yapper arrives babbling with a speech bubble, holds on, escape bar fills when wiggling/tapping, fast-escape caption appears.
  - Break interstitial around 19:30; end screen at 20:30 with rank; "Play again" works; best score persists after reload.
  - Switch tabs for 20 s and come back: clock has not jumped.
  - No console errors.
- [ ] **Step 4: Tune** values in `src/config.js` only if a full round feels too easy or unfair (target: a first-time player greets ~25–40 guests). Re-run `npm test` after any change; update tests only where a pinned spec value was deliberately changed and note it in the commit message.
- [ ] **Step 5: Commit** — `git add src && git commit -m "feat: playable greeting-line game loop"`

---

### Task 10: README and GitHub Pages deploy

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**: one-paragraph pitch, how to play (mouse/touch, catch hands, shake loose yappers), run locally (`python -m http.server 8000`), run tests (`npm test`), deploy note (GitHub Pages from `main` / root), and a line that all characters are invented and the game is an affectionate tribute.
- [ ] **Step 2: Run** `npm test` — Expected: all PASS.
- [ ] **Step 3: Commit** — `git add README.md && git commit -m "docs: readme"`
- [ ] **Step 4: Ask the user before pushing.** After their yes: `git push -u origin main`.
- [ ] **Step 5: Ask the user to enable Pages** (repo Settings → Pages → Deploy from a branch → `main` / `/ (root)`), or with their yes run `gh api -X POST repos/nikohalva/Independence-Day-Reception/pages -f "source[branch]=main" -f "source[path]=/"`.
- [ ] **Step 6: Verify** `https://nikohalva.github.io/Independence-Day-Reception/` loads, the start screen appears, and a round plays with no console errors (three.js loads from the CDN, no 404s for `./src/*`).
