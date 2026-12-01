// Bootstrap and game loop: wires the pure game logic to input, rendering, HUD and audio.
import { CONFIG } from './config.js';
import { CAPTIONS } from './content.js';
import { createGame } from './logic/game.js';
import { loadBest, saveBest } from './logic/best.js';
import { createInput } from './input.js';
import { createHud } from './ui/hud.js';
import { createSound } from './audio/sound.js';
import { createScene } from './render/scene.js';
import { createPeople } from './render/people.js';
import { createHands } from './render/hands.js';
import { gripRadii } from './gripRadii.js';

function storage() {
  try { return window.localStorage; } catch { return undefined; }
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const canvas = document.getElementById('game');
const hud = createHud(document.getElementById('hud'));
const sound = createSound();
const inputs = createInput(canvas);
const view = createScene(canvas);
const people = createPeople(view.scene, view.camera);
const hands = createHands(view.scene, view.camera);

hud.setMuteHandler((m) => sound.setMuted(m));

let game = createGame({ seed: 1 });
let playing = false;
let perfects = 0;
let moved = false; // before any pointer activity the hand rests at a default spot
for (const type of ['pointermove', 'pointerdown']) canvas.addEventListener(type, () => { moved = true; });

function newSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
}

// Catch-zone radii for this round: enlarged on touch screens so the zone is finger-sized in pixels.
function roundConfig() {
  const halfPx = 0.45 * Math.min(canvas.clientWidth, canvas.clientHeight);
  let coarse = false;
  try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch { /* keep fine-pointer radii */ }
  return { ...CONFIG, ...gripRadii(CONFIG, halfPx, coarse) };
}

// Resume a suspended/interrupted audio context after a lock or app switch (iOS).
canvas.addEventListener('pointerdown', () => { sound.unlock().catch(() => {}); });

// Analytics: push events to the Google Tag Manager dataLayer (no-op if GTM is blocked).
function track(event, params = {}) {
  try { (window.dataLayer = window.dataLayer || []).push({ event, ...params }); } catch { /* ignore */ }
}

function onStart() {
  track('round_start');
  // Fire-and-forget so the audio unlock stays inside the user-gesture call stack (iOS).
  sound.unlock().then(() => sound.startAmbience()).catch(() => {});
  game = createGame({ seed: newSeed(), cfg: roundConfig() });
  game.start();
  playing = true;
  perfects = 0;
  sound.stopBabble();
  hud.hideOverlays();
}

function handleEvent(e) {
  switch (e.type) {
    case 'guestArrive':
      people.arrive(e.guest);
      if (e.guest.type === 'yapper') sound.babble(e.guest.pitch, 30);
      break;
    case 'grip': {
      const q = e.quality;
      hands.onGrip(q);
      if (q === 'perfect' || q === 'good') {
        sound.slap();
        hud.nameplate(e.guest.name);
        if (e.guest.type !== 'yapper') sound.babble(e.guest.pitch, 0.6);
      } else if (q === 'air') {
        sound.whoosh();
      } else {
        sound.slap();
      }
      if (q === 'perfect') {
        perfects += 1;
        if (perfects % 5 === 0) hud.caption(pick(CAPTIONS.perfect), 'good');
      } else {
        hud.caption(pick(CAPTIONS[q]), q === 'good' ? 'good' : 'bad');
      }
      break;
    }
    case 'yapEscape':
      sound.stopBabble();
      hands.onEscape();
      hud.caption(
        pick(e.seconds <= CONFIG.escapeFastSeconds ? CAPTIONS.yapEscapeFast : CAPTIONS.yapEscapeSlow),
        'good',
      );
      sound.jingle();
      break;
    case 'guestLeave':
      people.leave(e.guest);
      sound.stopBabble();
      break;
    case 'breakStart':
      hud.showBreak(pick(CAPTIONS.break));
      sound.stopBabble();
      break;
    case 'breakEnd': {
      hud.hideOverlays();
      const s = game.state();
      if (s.guest && s.guest.type === 'yapper' && (s.guestPhase === 'offering' || s.guestPhase === 'holding')) {
        sound.babble(s.guest.pitch, 30);
      }
      break;
    }
    case 'end': {
      playing = false;
      sound.stopBabble();
      const store = storage();
      track('round_end', {
        score: e.summary.score,
        guests_greeted: e.summary.greeted,
        best_streak: e.summary.bestStreak,
        rank: e.summary.rank,
        new_best: e.summary.score > loadBest(store),
      });
      saveBest(store, e.summary.score);
      hud.showEnd(e.summary, loadBest(store), onStart);
      break;
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.stopAmbience();
  else if (playing) sound.startAmbience();
});

hud.showStart(loadBest(storage()), onStart);

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  const read = inputs.read();
  const input = moved ? read : { ...read, x: 0, y: -0.6 };
  const events = game.update(dt, input);
  for (const e of events) handleEvent(e);
  const state = game.state();
  people.setQueue(state.queueLength);
  const rdt = Math.min(dt, CONFIG.maxDt);
  people.update(rdt, state);
  hands.update(rdt, state, input);
  hud.update(state);
  view.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
