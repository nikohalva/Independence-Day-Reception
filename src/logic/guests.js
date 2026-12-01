import { CONFIG } from '../config.js';
import { FIRST_NAMES, LAST_NAMES, OUTFITS } from '../content.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi) => lo + rng() * (hi - lo);

function pickType(rng, progress) {
  const chance = CONFIG.yapperChanceStart + (CONFIG.yapperChanceEnd - CONFIG.yapperChanceStart) * progress;
  if (rng() < chance) return 'yapper';
  const entries = Object.entries(CONFIG.typeWeights);
  let roll = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [type, w] of entries) {
    roll -= w;
    if (roll < 0) return type;
  }
  return entries[entries.length - 1][0];
}

export function createGuestFactory(rng) {
  let nextId = 1;
  return {
    next(progress) {
      return {
        id: nextId++,
        name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`,
        type: pickType(rng, progress),
        outfit: pick(rng, OUTFITS),
        pitch: between(rng, 0.8, 1.4),
        seed: Math.floor(rng() * 2 ** 31),
        base: { x: between(rng, -0.35, 0.35), y: between(rng, -0.25, 0.15) },
      };
    },
  };
}
