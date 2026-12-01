import { CONFIG } from '../config.js';

export function createEscape(cfg = CONFIG) {
  let amount = 0;
  return {
    addShake(distance) {
      if (Number.isFinite(distance) && distance > 0) amount += distance;
    },
    addTap() { amount += cfg.escapeTapValue; },
    progress() { return Math.min(1, amount / cfg.escapeRequired); },
    done() { return amount >= cfg.escapeRequired; },
  };
}
