import { createRng } from './rng.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const easeOut = (p) => 1 - (1 - p) ** 3;
const smooth = (p) => p * p * (3 - 2 * p);
const APPROACH_START_Y = -1.1;
const TAU = Math.PI * 2;

// Final output is clamped to [-1, 1], except the steady/nervous approach, which starts at y = -1.1 (off-screen) and may be < -1 until it crosses -1.
function out(x, y, allowBelow = false) {
  return { x: clamp(x, -1, 1), y: clamp(y, allowBelow ? APPROACH_START_Y : -1, 1) };
}

function approach(base, t, duration) {
  const e = easeOut(clamp(t / duration, 0, 1));
  return { x: base.x, y: APPROACH_START_Y + (base.y - APPROACH_START_Y) * e };
}

function yapperPoint(guest, t) {
  const { base } = guest;
  const rng = createRng(guest.seed);
  let prev = base;
  let cur = base;
  let changeAt = 0;
  for (;;) {
    const nextAt = changeAt + 0.55 + 0.4 * rng();
    const angle = rng() * TAU;
    const radius = 0.35 * Math.sqrt(rng());
    if (t < nextAt) break;
    prev = cur;
    cur = { x: base.x + radius * Math.cos(angle), y: base.y + radius * Math.sin(angle) };
    changeAt = nextAt;
  }
  const e = smooth(clamp((t - changeAt) / 0.2, 0, 1));
  return { x: prev.x + (cur.x - prev.x) * e, y: prev.y + (cur.y - prev.y) * e };
}

export function handPosition(guest, t) {
  const { base } = guest;
  switch (guest.type) {
    case 'steady': {
      const p = approach(base, t, 1.2);
      return out(p.x, p.y, true);
    }
    case 'nervous': {
      const p = approach(base, t, 0.6);
      if (t < 0.6) return out(p.x, p.y, true);
      const rng = createRng(guest.seed);
      const px = rng() * TAU;
      const py = rng() * TAU;
      return out(base.x + 0.03 * Math.sin(TAU * 9 * t + px), base.y + 0.03 * Math.sin(TAU * 9 * t + py));
    }
    case 'athlete': {
      // Start at the bottom edge, swing up past base by ~6% of the distance, then settle by 0.5 s.
      const overshoot = 0.06;
      const dy = base.y + 1;
      let e;
      if (t < 0.25) e = (1 + overshoot) * Math.sin((clamp(t, 0, 0.25) / 0.25) * Math.PI / 2);
      else e = 1 + overshoot * (1 - smooth(clamp((t - 0.25) / 0.25, 0, 1)));
      return out(base.x, -1 + dy * e);
    }
    case 'hugger': {
      const w = TAU * t / 2.5;
      return out(base.x + 0.22 * Math.sin(w), base.y + 0.22 * Math.sin(2 * w));
    }
    case 'yapper': {
      const p = yapperPoint(guest, t);
      return out(p.x, p.y);
    }
    default:
      return out(base.x, base.y);
  }
}
