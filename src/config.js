export const CONFIG = Object.freeze({
  roundSeconds: 150,
  startMinutes: 18 * 60 + 30,
  endMinutes: 20 * 60 + 30,
  breakAtProgress: 0.5,
  breakSeconds: 3,
  maxDt: 0.1,
  typeWeights: Object.freeze({ steady: 3, nervous: 3, athlete: 2, hugger: 1 }),
  yapperChanceStart: 0.08,
  yapperChanceEnd: 0.30,
});
