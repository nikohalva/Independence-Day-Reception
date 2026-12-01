// Temporary wiring (Task 6): shows the start overlay only. Replaced in Task 9.
import { createHud } from './ui/hud.js';
import { createInput } from './input.js';

const hud = createHud(document.getElementById('hud'));
createInput(document.getElementById('game'));
hud.showStart(0, () => hud.hideOverlays());
