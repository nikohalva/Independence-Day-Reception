// Grip radii in plane units. On coarse pointers (touch) the radii are enlarged so the catch zone
// is at least a fingertip-friendly size in pixels; never smaller than the base config values.
export const MIN_GRIP_PX = { perfect: 22, good: 40, max: 60 };

export function gripRadii(base, halfPx, coarse) {
  const { gripPerfect, gripGood, gripMax } = base;
  if (!coarse || !(halfPx > 0)) return { gripPerfect, gripGood, gripMax };
  return {
    gripPerfect: Math.max(gripPerfect, MIN_GRIP_PX.perfect / halfPx),
    gripGood: Math.max(gripGood, MIN_GRIP_PX.good / halfPx),
    gripMax: Math.max(gripMax, MIN_GRIP_PX.max / halfPx),
  };
}
