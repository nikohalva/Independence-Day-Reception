import { CONFIG } from '../config.js';

export function createScore(cfg = CONFIG) {
  let score = 0, schedule = 0, streak = 0, bestStreak = 0, greeted = 0;
  const bump = (delta) => { schedule = Math.min(1, Math.max(0, schedule + delta)); };
  const add = (points) => { score = Math.max(0, score + points); };
  return {
    applyGrip(q) {
      add(cfg.points[q]);
      bump(cfg.scheduleDelta[q]);
      if (q !== 'air') greeted++;
      if (q === 'perfect' || q === 'good') {
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        if (streak % cfg.streakBonusEvery === 0) add(cfg.streakBonus);
      } else {
        streak = 0;
      }
    },
    applyWait(waitedSeconds, dt) {
      if (waitedSeconds > cfg.waitPenaltyAfter) bump(cfg.waitPenaltyPerSec * dt);
    },
    applyHold(dt) { bump(cfg.holdPenaltyPerSec * dt); },
    applyEscape(seconds) {
      const bonus = seconds <= cfg.escapeFastSeconds ? cfg.escapeBonusFast : cfg.escapeBonusSlow;
      add(bonus);
      return bonus;
    },
    get score() { return score; },
    get schedule() { return schedule; },
    get streak() { return streak; },
    get bestStreak() { return bestStreak; },
    get greeted() { return greeted; },
  };
}
