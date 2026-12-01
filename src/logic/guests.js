import { CONFIG } from '../config.js';
import { FEMALE_FIRST_NAMES, MALE_FIRST_NAMES, LAST_NAMES, OUTFIT_WEIGHTS } from '../content.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi) => lo + rng() * (hi - lo);

// Pick from [[value, weight], ...] proportionally to weight.
export function pickWeighted(rng, entries) {
  let roll = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [value, w] of entries) {
    roll -= w;
    if (roll < 0) return value;
  }
  return entries[entries.length - 1][0];
}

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
      const gender = rng() < 0.5 ? 'female' : 'male';
      const firstNames = gender === 'female' ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
      return {
        id: nextId++,
        gender,
        name: `${pick(rng, firstNames)} ${pick(rng, LAST_NAMES)}`,
        type: pickType(rng, progress),
        outfit: pickWeighted(rng, OUTFIT_WEIGHTS[gender]),
        pitch: between(rng, 0.8, 1.4),
        seed: Math.floor(rng() * 2 ** 31),
        base: { x: between(rng, -0.35, 0.35), y: between(rng, -0.25, 0.15) },
      };
    },
  };
}
