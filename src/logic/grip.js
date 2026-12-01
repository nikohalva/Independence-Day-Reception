import { CONFIG } from '../config.js';

export function evaluateGrip(player, hand, cfg = CONFIG) {
  const d = Math.hypot(player.x - hand.x, player.y - hand.y);
  if (d <= cfg.gripPerfect) return 'perfect';
  if (d <= cfg.gripGood) return 'good';
  if (d <= cfg.gripMax) return player.y > hand.y ? 'fingertips' : 'wrist';
  return 'air';
}
