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

export function createInput(element) {
  element.style.touchAction = 'none';
  let x = 0, y = 0;
  let pressed = false, shake = 0, taps = 0;
  let hasPos = false;
  let gestureCb = null;

  function moveTo(e) {
    const p = toPlane(e.clientX, e.clientY, element.getBoundingClientRect());
    if (hasPos) shake += Math.hypot(p.x - x, p.y - y);
    x = p.x; y = p.y; hasPos = true;
  }

  element.addEventListener('pointermove', moveTo);
  element.addEventListener('pointerdown', (e) => {
    moveTo(e); // on touch the hand jumps to the finger before pressing
    pressed = true;
    taps += 1;
    if (gestureCb) { const cb = gestureCb; gestureCb = null; cb(); }
  });

  return {
    read() {
      const out = { x, y, pressed, shake, taps };
      pressed = false; shake = 0; taps = 0;
      return out;
    },
    onFirstGesture(cb) { gestureCb = cb; },
  };
}
