const EPS = 1e-6;

export function createClock({ roundSeconds, startMinutes, endMinutes, breakAtProgress, breakSeconds }) {
  let elapsed = 0; // play seconds, excludes break
  let breakTimer = 0;
  let inBreak = false;
  let breakDone = false;
  let over = false;

  const progress = () => Math.min(1, elapsed / roundSeconds);

  return {
    tick(dt) {
      const flags = { breakStarted: false, breakEnded: false, ended: false };
      if (over) return flags;
      if (inBreak) {
        breakTimer += dt;
        if (breakTimer >= breakSeconds - EPS) {
          inBreak = false;
          breakDone = true;
          flags.breakEnded = true;
        }
        return flags;
      }
      elapsed += dt;
      const p = elapsed / roundSeconds;
      if (!breakDone && p >= breakAtProgress - EPS) {
        elapsed = breakAtProgress * roundSeconds; // snap away float drift
        inBreak = true;
        flags.breakStarted = true;
      } else if (p >= 1 - EPS) {
        elapsed = roundSeconds;
        over = true;
        flags.ended = true;
      }
      return flags;
    },
    progress,
    text() {
      const m = Math.floor(startMinutes + progress() * (endMinutes - startMinutes) + EPS);
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    },
    inBreak: () => inBreak,
    isOver: () => over,
  };
}
