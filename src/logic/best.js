const KEY = 'linnan-juhlat-best';

export function loadBest(storage) {
  try {
    const n = Number(storage.getItem(KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(storage, score) {
  try {
    if (Number.isFinite(score) && score > loadBest(storage)) storage.setItem(KEY, score);
  } catch {
    // storage unavailable: best score simply isn't kept
  }
}
