// Guests: low-poly figures built from primitives, a receding queue, slide-on/off, yapper speech bubble.
import * as THREE from 'three';

export const OUTFITS = ['tailcoat', 'dark_suit', 'uniform', 'gown', 'national_costume'];
const MAX_QUEUE_SHOWN = 8;
const GUEST_Z = -1.1;
const QUEUE_X = -1.1;
const QUEUE_Z0 = -1.9;
const QUEUE_SPACING = 0.95;
const SKINS = [0xf2c7a5, 0xe0a982, 0xc68863, 0x8d5a3b, 0xf6d5b8];
const GOWNS = [0x7a1f3d, 0x1f4e79, 0x2e6b4f, 0x6b3fa0, 0xa8323e, 0x0f5f6b];
const HAIRS = [0x2b1d14, 0x6b4a2b, 0xc9a45c, 0x8a8a8a, 0x1a1a1a];

const matCache = new Map();
const mat = (color) => {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return matCache.get(color);
};
const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
const box = (w, h, d) => geo('b' + [w, h, d], () => new THREE.BoxGeometry(w, h, d));
const sphere = (r) => geo('s' + r, () => new THREE.SphereGeometry(r, 8, 6));
const cyl = (rt, rb, h) => geo('c' + [rt, rb, h], () => new THREE.CylinderGeometry(rt, rb, h, 10));

function add(g, geometry, color, x, y, z) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

// Sleeve and cuff colours per outfit; the guest hand in hands.js reads these.
export function outfitColors(guest) {
  const gown = GOWNS[(guest.seed >>> 0) % GOWNS.length];
  switch (guest.outfit) {
    case 'tailcoat': return { sleeve: 0x151515, cuff: 0xffffff };
    case 'dark_suit': return { sleeve: 0x2d3340, cuff: 0xf2f2f2 };
    case 'uniform': return { sleeve: 0x1d2b45, cuff: 0xd9b84a };
    case 'gown': return { sleeve: gown, cuff: SKINS[0] };
    default: return { sleeve: 0xb3202f, cuff: 0xffffff }; // national_costume
  }
}

function buildHead(g, seed, y) {
  const s = seed >>> 0;
  add(g, sphere(0.1), SKINS[s % SKINS.length], 0, y, 0);
  add(g, sphere(0.104), HAIRS[(s >>> 3) % HAIRS.length], 0, y + 0.03, -0.012).scale.set(1, 0.8, 1);
  const eye = sphere(0.013);
  add(g, eye, 0x151515, -0.035, y + 0.01, 0.094);
  add(g, eye, 0x151515, 0.035, y + 0.01, 0.094);
}

export function buildFigure(outfit, seed = 0) {
  const g = new THREE.Group();
  const s = seed >>> 0;
  const arms = (color) => {
    add(g, box(0.09, 0.55, 0.09), color, -0.26, 1.15, 0.02);
    add(g, box(0.09, 0.55, 0.09), color, 0.26, 1.15, 0.02);
  };
  switch (outfit) {
    case 'tailcoat':
      add(g, box(0.34, 0.8, 0.2), 0x151515, 0, 0.4, 0);
      add(g, box(0.4, 0.55, 0.22), 0x151515, 0, 1.2, 0);
      add(g, box(0.14, 0.4, 0.02), 0xffffff, 0, 1.25, 0.115); // shirt front
      add(g, box(0.14, 0.05, 0.03), 0xffffff, 0, 1.45, 0.12); // bow tie
      add(g, box(0.34, 0.5, 0.06), 0x151515, 0, 0.75, -0.12); // tails
      arms(0x151515);
      break;
    case 'dark_suit':
      add(g, box(0.34, 0.8, 0.2), 0x2d3340, 0, 0.4, 0);
      add(g, box(0.42, 0.55, 0.22), 0x2d3340, 0, 1.2, 0);
      add(g, box(0.05, 0.3, 0.02), 0xb3202f, 0, 1.25, 0.115); // tie
      arms(0x2d3340);
      break;
    case 'uniform':
      add(g, box(0.34, 0.8, 0.2), 0x1d2b45, 0, 0.4, 0);
      add(g, box(0.44, 0.55, 0.24), 0x1d2b45, 0, 1.2, 0);
      for (const y of [1.1, 1.22, 1.34]) add(g, sphere(0.02), 0xd9b84a, 0, y, 0.125);
      add(g, box(0.46, 0.05, 0.25), 0xd9b84a, 0, 1.46, 0);
      arms(0x1d2b45);
      break;
    case 'gown': {
      const c = GOWNS[s % GOWNS.length];
      add(g, cyl(0.12, 0.42, 1.0), c, 0, 0.5, 0);
      add(g, box(0.34, 0.45, 0.2), c, 0, 1.22, 0);
      add(g, box(0.18, 0.04, 0.02), 0xd9b84a, 0, 1.4, 0.105);
      arms(c);
      break;
    }
    default: // national_costume
      add(g, cyl(0.16, 0.36, 0.5), 0xb3202f, 0, 0.75, 0);
      add(g, cyl(0.2, 0.36, 0.25), 0xf4f1ea, 0, 0.45, 0);
      add(g, cyl(0.28, 0.36, 0.2), 0x1f4e79, 0, 0.2, 0);
      add(g, box(0.36, 0.5, 0.2), 0xf4f1ea, 0, 1.2, 0);
      add(g, box(0.3, 0.42, 0.22), 0x1f4e79, 0, 1.2, 0.01); // vest
      arms(0xf4f1ea);
  }
  buildHead(g, seed, 1.62);
  return g;
}

function makeBubbleSprite() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(64, 34, 56, 28, 0, 0, Math.PI * 2);
  ctx.moveTo(40, 54); ctx.lineTo(34, 76); ctx.lineTo(62, 58);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('...', 64, 46);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(0.5, 0.31, 1);
  sprite.position.set(0.2, 2.05, 0.1);
  sprite.renderOrder = 5;
  return sprite;
}

export function createPeople(scene) {
  let current = null; // { id, group, bubble, x, z, leaving, side }
  const queue = []; // [{ group, x, z }]
  let nextOutfit = 1;
  let leaveSide = 1;

  const approach = (obj, tx, tz, dt, k = 3) => {
    const f = 1 - Math.exp(-k * dt);
    obj.x += (tx - obj.x) * f;
    obj.z += (tz - obj.z) * f;
    obj.group.position.set(obj.x, 0, obj.z);
  };

  function arrive(guest) {
    if (current && current.id === guest.id) return;
    if (current) { scene.remove(current.group); current = null; }
    const group = buildFigure(guest.outfit, guest.seed);
    const bubble = guest.type === 'yapper' ? makeBubbleSprite() : null;
    if (bubble) { bubble.visible = false; group.add(bubble); }
    scene.add(group);
    current = { id: guest.id, group, bubble, x: QUEUE_X, z: QUEUE_Z0, leaving: false, side: 1 };
    group.position.set(current.x, 0, current.z);
    group.rotation.y = 0.35;
  }

  function leave(guest) {
    if (!current || (guest && current.id !== guest.id)) return;
    if (!current.leaving) { current.leaving = true; current.side = leaveSide; leaveSide = -leaveSide; }
  }

  const slotX = (i) => QUEUE_X - (i % 2) * 0.12;
  const slotZ = (i) => QUEUE_Z0 - (i + 1) * QUEUE_SPACING;

  function setQueue(n) {
    const want = Math.max(0, Math.min(MAX_QUEUE_SHOWN, Math.floor(n) || 0));
    while (queue.length > want) scene.remove(queue.shift().group);
    while (queue.length < want) {
      const i = queue.length;
      const outfit = OUTFITS[nextOutfit++ % OUTFITS.length];
      const group = buildFigure(outfit, nextOutfit * 7919);
      group.rotation.y = 0.35;
      scene.add(group);
      queue.push({ group, x: slotX(i), z: slotZ(i) - 2 }); // walks in from further back
    }
  }

  function update(dt, state) {
    const guest = state && state.guest;
    if (guest) {
      if (!current || current.id !== guest.id) arrive(guest);
      if (state.guestPhase === 'leaving') leave(guest);
    } else if (current && !current.leaving) {
      scene.remove(current.group); current = null; // reset
    }
    if (current) {
      if (current.leaving) {
        approach(current, current.side * 3.5, GUEST_Z, dt, 2.2);
        current.group.rotation.y = current.side * 1.2;
        if (!guest && Math.abs(current.x) > 2.5) { scene.remove(current.group); current = null; }
      } else {
        approach(current, 0, GUEST_Z, dt);
        current.group.rotation.y *= Math.exp(-3 * dt);
      }
    }
    if (current && current.bubble) {
      const p = state && state.guestPhase;
      current.bubble.visible = p === 'offering' || p === 'holding';
    }
    queue.forEach((q, i) => approach(q, slotX(i), slotZ(i), dt, 2.5));
  }

  return { arrive, leave, setQueue, update };
}
