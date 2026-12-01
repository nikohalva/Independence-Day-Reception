// Temporary wiring (Task 8): renders the hall, a queue of every outfit, the player hand and a guest hand at (0, 0).
// Replaced in Task 9; the window.__debug hook is for the fairness check and is removed then.
import { createHud } from './ui/hud.js';
import { createInput, toPlane } from './input.js';
import { createScene } from './render/scene.js';
import { createPeople } from './render/people.js';
import { createHands, planeToWorld } from './render/hands.js';

const canvas = document.getElementById('game');
const hud = createHud(document.getElementById('hud'));
const input = createInput(canvas);
hud.showStart(0, () => hud.hideOverlays());

const view = createScene(canvas);
const people = createPeople(view.scene, view.camera);
const hands = createHands(view.scene, view.camera);
people.setQueue(5);

const state = {
  guest: { id: 1, name: 'Test', type: 'steady', outfit: 'tailcoat', pitch: 1, seed: 1, base: { x: 0, y: 0 } },
  guestPhase: 'offering',
  guestHand: { x: 0, y: 0 },
};

window.__debug = { toPlane, planeToWorld, camera: view.camera, canvas };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const p = input.read();
  people.update(dt, state);
  hands.update(dt, state, p);
  view.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
