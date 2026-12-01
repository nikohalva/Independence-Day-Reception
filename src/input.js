// Pointer input. No window/document access at import time (tests run in Node).

export function toPlane(clientX, clientY, rect) {
  const side = Math.min(rect.width, rect.height) * 0.9;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const x = clamp(((clientX - cx) / side) * 2);
  const y = clamp((-(clientY - cy) / side) * 2);
  return { x: x + 0, y: y + 0 }; // "+ 0" normalises -0 to 0
}

// Pure accumulator: pointermove adds travel; pointerdown only repositions.
export function createTracker() {
  let x = 0, y = 0, hasPos = false, shake = 0;
  return {
    move(p) {
      if (hasPos) shake += Math.hypot(p.x - x, p.y - y);
      x = p.x; y = p.y; hasPos = true;
    },
    jump(p) { x = p.x; y = p.y; hasPos = true; },
    take() { const out = { x, y, shake }; shake = 0; return out; },
  };
}

export function createInput(element) {
  element.style.touchAction = 'none';
  const tracker = createTracker();
  let pressed = false, taps = 0;
  let gestureCb = null;

  const plane = (e) => toPlane(e.clientX, e.clientY, element.getBoundingClientRect());

  element.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    tracker.move(plane(e));
  });
  element.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    tracker.jump(plane(e)); // hand jumps to the finger; the jump is not shake
    pressed = true;
    taps += 1;
    if (gestureCb) { const cb = gestureCb; gestureCb = null; cb(); }
  });

  return {
    read() {
      const t = tracker.take();
      const out = { x: t.x, y: t.y, pressed, shake: t.shake, taps };
      pressed = false; taps = 0;
      return out;
    },
    onFirstGesture(cb) { gestureCb = cb; },
  };
}
