// Guests: rounded stylized figures (merged into one vertex-coloured mesh each), a receding queue,
// slide-on/off, the live offering arm and the yapper speech bubble.
import * as THREE from 'three';
import { planeToWorld } from './hands.js';
import { PartBuilder, canvasTexture, seeded, cached, BOX, CYL, TORUS, SPHERE_PART } from './geom.js';
import { OUTFIT_WEIGHTS } from '../content.js';
import { pickWeighted } from '../logic/guests.js';

export const OUTFITS = ['tailcoat', 'dark_suit', 'uniform', 'gown', 'national_costume'];
const MAX_QUEUE_SHOWN = 8;
const GUEST_Z = -1.8;
const QUEUE_X = -0.5;
const QUEUE_Z0 = -1.85; // first queued guest stands ~1 m behind the current one
const QUEUE_SPACING = 0.95;
export const SKINS = [0xf2c7a5, 0xe0a982, 0xc68863, 0x8d5a3b, 0xf6d5b8];
// Deep green, midnight blue, burgundy, gold, silver, lingonberry red.
const GOWNS = [0x1f5a3d, 0x1b2a5c, 0x6e1a2e, 0xc9a24a, 0xb9bec8, 0xa3182b];
const SUITS = [0x2a2e37, 0x1d2944, 0x34373e];
const TIES = [0x7a1f2b, 0x2f4f8a, 0x9a9aa2, 0x2e6b4f];
const UNIFORM = 0x1b2742;
const BRASS = 0xd9b84a;
const WHITE = 0xf7f5f0;
const BLACK = 0x16161b;
const SHOE = 0x111114;
// Hair colours weighted toward Finnish blond / light brown.
const HAIR = [[0xd8b56c, 3], [0xb48a52, 3], [0x7a5533, 2], [0x3a2a1e, 1.5], [0x9d9d9a, 1], [0x8e3f22, 1]];
const STRIPES = [
  ['#a3182b', '#1b2a5c', '#e2b23a', '#a3182b', '#2e6b4f', '#f2ede2'],
  ['#1f5a3d', '#a3182b', '#f2c443', '#1f5a3d', '#121a2c', '#a3182b'],
  ['#1b2a5c', '#c9343d', '#f2ede2', '#1b2a5c', '#e2b23a', '#c9343d'],
];

const bodyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
const matCache = new Map();
const mat = (color) => {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
  return matCache.get(color);
};

// Skin tone of a guest's face, hands and (for gowns) cuffs.
export const skinColor = (guest) => SKINS[(guest.seed >>> 0) % SKINS.length];

// Sleeve and cuff colours per outfit; the guest hand in hands.js reads these.
export function outfitColors(guest) {
  const s = guest.seed >>> 0;
  switch (guest.outfit) {
    case 'tailcoat': return { sleeve: BLACK, cuff: WHITE };
    case 'dark_suit': return { sleeve: SUITS[(s >>> 2) % SUITS.length], cuff: 0xf2f2f2 };
    case 'uniform': return { sleeve: UNIFORM, cuff: BRASS };
    case 'gown': return { sleeve: GOWNS[s % GOWNS.length], cuff: BRASS }; // gold bracelet cuff
    default: return { sleeve: WHITE, cuff: 0xa3182b }; // national_costume: white blouse, embroidered cuff
  }
}

// Gender for figures that do not carry one (older saves, queue figures without a guest).
function genderFor(outfit, seed) {
  if (outfit === 'gown' || outfit === 'national_costume') return 'female';
  if (outfit === 'tailcoat' || outfit === 'dark_suit') return 'male';
  return (seed >>> 0) % 2 ? 'female' : 'male';
}

// A queued (anonymous) figure: gender + matching outfit from the same weights as real guests.
export function figureSpec(seed) {
  const rng = seeded(seed);
  const gender = rng() < 0.5 ? 'female' : 'male';
  return { gender, outfit: pickWeighted(rng, OUTFIT_WEIGHTS[gender]), seed };
}

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// Linear interpolation over a lathe profile [[r, y], ...] sorted by y.
function radiusAt(profile, y) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (y <= y1) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0 || 1));
  }
  return profile[profile.length - 1][0];
}

function lathe(profile, seg = 24, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);
}

// ---------- head ----------

function buildHead(P, { y, r, skin, hair, style, gender, beard, rng }) {
  const sy = r * 1.08;
  P.sphere(skin, [0, y, 0], [r, sy, r * 0.98]);
  P.sphere(skin, [0, y - r * 0.42, r * 0.03], [r * 0.8, r * 0.62, r * 0.82]); // jaw/cheeks
  for (const s of [-1, 1]) P.sphere(skin, [s * r * 0.97, y - r * 0.05, -r * 0.05], [r * 0.2, r * 0.3, r * 0.13]);
  const surf = (x, dy) => r * 0.98 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2 - (dy / sy) ** 2));
  const eyeY = y + r * 0.05;
  for (const s of [-1, 1]) {
    const ex = s * r * 0.36;
    const ez = surf(ex, eyeY - y);
    P.sphere(0x1c1612, [ex, eyeY, ez - 0.004], [r * 0.12, r * 0.15, r * 0.07]);
    P.sphere(0xffffff, [ex + r * 0.04, eyeY + r * 0.05, ez + 0.002], r * 0.035, [0, 0, 0], true);
    const browY = eyeY + r * 0.32;
    P.add(cached('brow', () => new THREE.CapsuleGeometry(1, 3, 2, 6)), mix(hair, 0x1a120c, 0.4),
      [ex, browY, surf(ex, browY - y) + 0.001], [0, 0, Math.PI / 2 - s * 0.12], [r * 0.045, r * 0.06, r * 0.04]);
    P.sphere(mix(skin, 0xe0605a, 0.3), [s * r * 0.55, y - r * 0.25, surf(s * r * 0.55, -r * 0.25) - 0.006],
      [r * 0.17, r * 0.12, r * 0.06], [0, 0, 0], true); // cheeks
  }
  P.sphere(mix(skin, 0x8a4a30, 0.12), [0, y - r * 0.12, surf(0, -r * 0.12) + r * 0.04], [r * 0.13, r * 0.2, r * 0.16]); // nose
  const arc = Math.PI * 0.7;
  const mouthY = y - r * 0.42;
  P.add(TORUS(0.16, arc, 5, 12), gender === 'female' ? 0xa83a46 : 0x7d3a34,
    [0, mouthY + r * 0.16, surf(0, mouthY - y) + r * 0.02], [0, 0, Math.PI * 1.5 - arc / 2], [r * 0.25, r * 0.22, r * 0.3]);

  // Hair: a cap tilted back so the forehead shows, plus a style-specific shape.
  const cap = (theta, tilt, scale = 1.07, yOff = 0) =>
    P.add(SPHERE_PART(0, Math.PI * 2, 0, theta), hair, [0, y + yOff, -r * 0.02], [tilt, 0, 0], [r * scale, sy * scale, r * scale]);
  const frontOpen = (open, thetaStart, thetaLen, scale, yOff = 0) =>
    P.add(SPHERE_PART(Math.PI / 2 + open / 2, Math.PI * 2 - open, thetaStart, thetaLen), hair,
      [0, y + yOff, -r * 0.03], [0, 0, 0], [r * scale, sy * scale, r * scale]);
  switch (style) {
    case 'crop': cap(1.5, -0.42); break;
    case 'side':
      cap(1.52, -0.42);
      P.sphere(hair, [-r * 0.3, y + sy * 0.8, r * 0.28], [r * 0.62, r * 0.3, r * 0.55], [0.3, 0, 0.25]);
      break;
    case 'receding': cap(1.4, -0.78, 1.05); frontOpen(2.6, Math.PI * 0.32, Math.PI * 0.2, 1.06); break;
    case 'bob':
      cap(1.56, -0.5, 1.09);
      frontOpen(2.0, Math.PI * 0.3, Math.PI * 0.42, 1.16, -0.005);
      P.sphere(hair, [r * 0.25, y + sy * 0.72, r * 0.42], [r * 0.6, r * 0.28, r * 0.45], [0.5, 0, -0.35]); // fringe sweep
      break;
    case 'highbun':
      cap(1.55, -0.5, 1.08);
      P.sphere(hair, [0, y + sy * 1.05, -r * 0.35], r * 0.46);
      P.add(TORUS(0.25), mix(hair, 0x000000, 0.3), [0, y + sy * 0.82, -r * 0.28], [Math.PI / 2 - 0.5, 0, 0], r * 0.36);
      break;
    case 'lowbun':
      cap(1.6, -0.5, 1.08);
      P.sphere(hair, [0, y - r * 0.3, -r * 1.02], [r * 0.48, r * 0.42, r * 0.4]);
      break;
    case 'long':
      cap(1.58, -0.5, 1.09);
      frontOpen(2.1, Math.PI * 0.3, Math.PI * 0.55, 1.16);
      P.sphere(hair, [0, y - r * 1.3, -r * 0.62], [r * 1.05, r * 1.5, r * 0.45]);
      break;
    default: { // braid crown
      cap(1.55, -0.5, 1.08);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = r * 0.92;
        P.sphere(i % 2 ? hair : mix(hair, 0xffffff, 0.12),
          [Math.cos(a) * rr, y + sy * 0.6 + Math.sin(a) * r * 0.12 * 0, Math.sin(a) * rr * 0.95 - r * 0.08],
          [r * 0.2, r * 0.17, r * 0.2], [0, -a, 0.4], true);
      }
    }
  }
  if (beard) {
    P.add(SPHERE_PART(Math.PI / 2 - 1.35, 2.7, Math.PI * 0.62, Math.PI * 0.32), hair,
      [0, y - r * 0.02, r * 0.06], [0, 0, 0], [r * 1.02, sy * 1.02, r * 1.0]);
    P.capsule(hair, r * 0.06, [-r * 0.22, mouthY + r * 0.22, surf(0, mouthY - y) + r * 0.04],
      [r * 0.22, mouthY + r * 0.22, surf(0, mouthY - y) + r * 0.04]);
  }
  if (gender === 'female' && rng() < 0.6) {
    for (const s of [-1, 1]) P.sphere(BRASS, [s * r * 0.98, y - r * 0.32, 0], r * 0.06, [0, 0, 0], true); // earrings
  }
}

// ---------- bodies ----------

function addArm(P, side, { shoulder, hand, r, sleeve, cuff, skin, puff = false }, capBuilder = P) {
  // side: +1 = guest's left (viewer's right). Shoulder cap (on capBuilder: stays on the body), sleeve, cuff, hand.
  const [sx, sy] = shoulder;
  const end = [side * hand[0], hand[1], hand[2]];
  capBuilder.sphere(sleeve, [side * sx, sy, 0], puff ? [r * 1.55, r * 1.45, r * 1.45] : [r * 1.12, r * 1.08, r * 1.15]);
  P.capsule(sleeve, r, [side * sx, sy, 0], [end[0], end[1] + 0.06, end[2]]);
  P.tube(cuff, r * 1.05, [end[0], end[1] + 0.02, end[2]], [end[0], end[1] + 0.065, end[2]]);
  P.sphere(skin, [end[0], end[1] - 0.035, end[2] + 0.005], [r * 0.85, r * 1.15, r * 0.6]);
}

function addMedal(P, x, y, z, ribbon) {
  P.add(BOX(), ribbon, [x, y + 0.03, z], [0, 0, 0], [0.03, 0.03, 0.006]);
  P.add(CYL(1, 12), BRASS, [x, y, z + 0.004], [Math.PI / 2, 0, 0], [0.016, 0.006, 0.016]);
}

function addSash(P, y, rx, rz, color, side = 1) {
  P.add(TORUS(0.11, Math.PI * 2, 6, 32), color, [0, y, 0], [Math.PI / 2, side * 0.62, 0], [rx, rz, rx * 0.9]);
}

function legs(P, color, hip, foot, shoe = SHOE, r = 0.066) {
  for (const s of [-1, 1]) {
    P.capsule(color, r, [s * 0.095, hip, 0], [s * 0.088, 0.13, 0.005]);
    P.sphere(shoe, [s * 0.09, 0.045, 0.04], [0.058, 0.045, 0.115]);
  }
  P.sphere(color, [0, hip + 0.02, 0], [0.165, 0.11, 0.11]);
}

function buildMale(P, arm, outfit, s, rng, skin) {
  const DZ = 0.62;
  const shoulderY = 1.44;
  const jacketTop = [[0.168, 0.86], [0.17, 0.95], [0.158, 1.05], [0.176, 1.2], [0.196, 1.33], [0.2, 1.41], [0.17, 1.47], [0.1, 1.51], [0.045, 1.53]];
  const zf = (y) => radiusAt(jacketTop, y) * DZ;
  let jacket, trousers, cuff;
  if (outfit === 'tailcoat') { jacket = BLACK; trousers = BLACK; cuff = WHITE; }
  else if (outfit === 'dark_suit') { jacket = SUITS[(s >>> 2) % SUITS.length]; trousers = jacket; cuff = 0xf2f2f2; }
  else { jacket = UNIFORM; trousers = UNIFORM; cuff = BRASS; }

  legs(P, trousers, 0.92);
  if (outfit === 'uniform') for (const sd of [-1, 1]) P.capsule(0xa3182b, 0.012, [sd * 0.158, 0.9, 0], [sd * 0.15, 0.15, 0]);
  const profile = outfit === 'tailcoat' ? jacketTop.slice(2) : jacketTop;
  P.add(lathe(profile, 28), jacket, [0, 0, 0], [0, 0, 0], [1, 1, DZ]);
  P.tube(skin, 0.046, [0, 1.48, 0], [0, 1.6, 0]);
  P.tube(WHITE, 0.052, [0, 1.49, 0], [0, 1.545, 0], 0.95);

  if (outfit === 'tailcoat') {
    // White waistcoat point and shirt front, black lapels, WHITE bow tie, two tails behind.
    P.sphere(WHITE, [0, 1.06, zf(1.06) - 0.025], [0.075, 0.05, 0.03], [0, 0, Math.PI / 4]);
    P.sphere(WHITE, [0, 1.3, zf(1.3) - 0.03], [0.085, 0.2, 0.05]);
    for (const sd of [-1, 1]) {
      P.add(BOX(), BLACK, [sd * 0.075, 1.27, zf(1.27) + 0.004], [0.12, 0, -sd * 0.3], [0.05, 0.36, 0.02]);
      P.sphere(0xe9e6e0, [sd * 0.022, 1.505, zf(1.5) + 0.03], [0.026, 0.017, 0.012], [0, 0, sd * 0.2]);
      P.sphere(BLACK, [sd * 0.08, 0.72, -0.07], [0.075, 0.26, 0.03], [0.12, 0, sd * 0.05]);
    }
    P.sphere(WHITE, [0, 1.505, zf(1.5) + 0.032], 0.011);
    for (const y of [1.22, 1.15]) P.sphere(0xdedbd4, [0, y, zf(y) + 0.008], 0.008, [0, 0, 0], true);
  } else if (outfit === 'dark_suit') {
    P.sphere(WHITE, [0, 1.37, zf(1.37) - 0.03], [0.07, 0.13, 0.05]);
    const tie = TIES[(s >>> 4) % TIES.length];
    P.sphere(tie, [0, 1.47, zf(1.47) + 0.02], [0.02, 0.018, 0.014]);
    P.capsule(tie, 0.018, [0, 1.45, zf(1.45) + 0.02], [0, 1.2, zf(1.2) + 0.01], [1.2, 0.4]);
    for (const sd of [-1, 1]) P.add(BOX(), mix(jacket, 0x000000, 0.25), [sd * 0.06, 1.33, zf(1.33) + 0.003], [0.15, 0, -sd * 0.4], [0.035, 0.28, 0.02]);
    for (const y of [1.12, 1.02]) P.sphere(0x111111, [0, y, zf(y) + 0.004], 0.009, [0, 0, 0], true);
    P.add(BOX(), WHITE, [0.11, 1.33, zf(1.33) + 0.004], [0, 0, 0.1], [0.05, 0.02, 0.01]); // pocket square
  } else {
    for (let i = 0; i < 5; i++) { const y = 0.98 + i * 0.1; P.sphere(BRASS, [0, y, zf(y) + 0.004], 0.011, [0, 0, 0], true); }
    P.tube(BRASS, 0.055, [0, 1.5, 0], [0, 1.53, 0]);
    P.tube(BRASS, 0.172, [0, 0.98, 0], [0, 1.01, 0]);
    for (const sd of [-1, 1]) P.sphere(BRASS, [sd * 0.17, shoulderY + 0.035, 0], [0.065, 0.018, 0.06]);
    if (s % 3 === 0) addSash(P, 1.24, 0.2, 0.2 * DZ * 1.05, 0x6fa3d9);
  }
  if (outfit !== 'uniform' && s % 4 === 1) addMedal(P, 0.1, 1.3, zf(1.3) + 0.004, 0x3f6fb0);
  if (outfit === 'uniform') addMedal(P, -0.1, 1.32, zf(1.32) + 0.004, 0xd8202a);

  const armSpec = { shoulder: [0.2, 1.4], hand: [0.26, 0.84, 0.03], r: 0.052, sleeve: jacket, cuff, skin };
  addArm(P, 1, armSpec);
  addArm(arm, -1, armSpec, P);
  return { headY: 1.69, headR: 0.112 };
}

function buildFemale(P, arm, outfit, s, rng, skin, extras) {
  const DZ = 0.64;
  const bodice = [[0.128, 0.97], [0.12, 1.05], [0.142, 1.18], [0.152, 1.26], [0.158, 1.32], [0.13, 1.38], [0.07, 1.41], [0.04, 1.42]];
  const zf = (y) => radiusAt(bodice, y) * DZ;
  let top, sleeve, cuff, puff = false;
  if (outfit === 'gown') {
    const gown = GOWNS[s % GOWNS.length];
    top = gown; sleeve = gown; cuff = BRASS;
    P.add(lathe([[0.42, 0.0], [0.41, 0.04], [0.37, 0.22], [0.29, 0.5], [0.2, 0.78], [0.14, 0.96], [0.128, 1.0]], 32),
      gown, [0, 0, 0], [0, 0, 0], [1, 1, 0.82]);
    P.add(lathe(bodice, 28), gown, [0, 0, 0], [0, 0, 0], [1, 1, DZ]);
    P.sphere(skin, [0, 1.385, zf(1.385) - 0.01], [0.1, 0.035, 0.02]); // neckline
    P.add(TORUS(0.06, Math.PI * 2, 6, 28), BRASS, [0, 0.99, 0], [Math.PI / 2, 0, 0], [0.132, 0.132 * 0.8, 0.132]); // belt
    if (s % 3 === 0) P.add(TORUS(0.08, Math.PI, 5, 16), mix(BRASS, WHITE, 0.4), [0, 1.42, 0.02], [Math.PI / 2 + 0.4, 0, Math.PI], [0.07, 0.07, 0.07]); // necklace
  } else if (outfit === 'national_costume') {
    top = WHITE; sleeve = WHITE; cuff = 0xa3182b; puff = true;
    const skirtProfile = [[0.31, 0.06], [0.3, 0.1], [0.27, 0.35], [0.2, 0.68], [0.14, 0.94], [0.128, 0.99]];
    extras.skirt = { profile: skirtProfile, palette: s % STRIPES.length, scaleZ: 0.85 };
    P.add(lathe(skirtProfile.map(([r, y]) => [r + 0.008, y]).filter(([, y]) => y > 0.2 && y < 0.96), 16, -0.55, 1.1),
      0xf3efe4, [0, 0, 0], [0, 0, 0], [1, 1, 0.85]); // apron
    P.add(BOX(), 0xa3182b, [0, 0.35, 0.25 * 0.85 + 0.01], [0, 0, 0], [0.22, 0.02, 0.01]); // apron border
    P.add(lathe(bodice, 28), WHITE, [0, 0, 0], [0, 0, 0], [1, 1, DZ]);
    const vest = (s >>> 3) % 2 ? 0x1b2a5c : 0x22201f;
    P.add(lathe(bodice.slice(0, 6).map(([r, y]) => [r + 0.007, y]), 28, 0.3, Math.PI * 2 - 0.6), vest, [0, 0, 0], [0, 0, 0], [1, 1, DZ]);
    P.sphere(BRASS, [0, 1.36, zf(1.36) + 0.006], [0.025, 0.025, 0.008]); // brooch
    for (const y of [1.08, 1.16, 1.24]) for (const sd of [-1, 1]) P.sphere(BRASS, [sd * 0.035, y, zf(y) + 0.003], 0.007, [0, 0, 0], true);
    for (const sd of [-1, 1]) P.sphere(SHOE, [sd * 0.08, 0.04, 0.05], [0.05, 0.04, 0.1]);
  } else { // uniform: jacket + skirt
    top = UNIFORM; sleeve = UNIFORM; cuff = BRASS;
    const tights = mix(skin, 0x3a2a22, 0.25);
    for (const sd of [-1, 1]) {
      P.capsule(tights, 0.05, [sd * 0.075, 0.55, 0], [sd * 0.07, 0.12, 0.005]);
      P.sphere(SHOE, [sd * 0.072, 0.045, 0.04], [0.048, 0.045, 0.1]);
    }
    P.add(lathe([[0.15, 0.48], [0.165, 0.6], [0.165, 0.85], [0.13, 0.98]], 24), UNIFORM, [0, 0, 0], [0, 0, 0], [1, 1, 0.75]);
    const jacketP = [[0.15, 0.9], ...bodice.slice(1)];
    P.add(lathe(jacketP, 28), UNIFORM, [0, 0, 0], [0, 0, 0], [1, 1, DZ]);
    P.sphere(WHITE, [0, 1.36, zf(1.36) - 0.02], [0.05, 0.06, 0.03]);
    for (let i = 0; i < 4; i++) { const y = 1.0 + i * 0.09; P.sphere(BRASS, [0, y, zf(y) + 0.004], 0.01, [0, 0, 0], true); }
    for (const sd of [-1, 1]) P.sphere(BRASS, [sd * 0.14, 1.38, 0], [0.055, 0.016, 0.05]);
    addMedal(P, -0.08, 1.27, zf(1.27) + 0.004, 0xd8202a);
  }
  if (outfit !== 'uniform' && s % 5 === 2) addSash(P, 1.2, 0.17, 0.17 * DZ * 1.05, 0x6fa3d9, -1);
  P.tube(skin, 0.04, [0, 1.38, 0], [0, 1.5, 0]);
  const armSpec = { shoulder: [0.16, 1.34], hand: [0.22, 0.8, 0.03], r: 0.043, sleeve, cuff, skin, puff };
  addArm(P, 1, armSpec);
  addArm(arm, -1, armSpec, P);
  return { headY: 1.565, headR: 0.106, top };
}

const stripeMaterials = new Map();
function stripeMaterial(palette) {
  if (!stripeMaterials.has(palette)) {
    const colors = STRIPES[palette];
    const tex = canvasTexture(256, 8, (ctx, w, h) => {
      const widths = [10, 4, 3, 10, 6, 3];
      const total = widths.reduce((a, b) => a + b, 0);
      let x = 0;
      for (let rep = 0; rep < 4; rep++) {
        widths.forEach((wd, i) => {
          ctx.fillStyle = colors[i];
          const px = (wd / total) * (w / 4);
          ctx.fillRect(x, 0, px + 0.5, h);
          x += px;
        });
      }
    }, { repeat: true });
    tex.repeat.set(4, 1);
    stripeMaterials.set(palette, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  }
  return stripeMaterials.get(palette);
}

// Builds a full figure. Accepts a guest-like spec ({ outfit, seed, gender }) or (outfit, seed[, gender]).
export function buildFigure(outfit, seed = 0, gender) {
  if (typeof outfit === 'object') ({ outfit, seed, gender } = outfit);
  const s = seed >>> 0;
  gender = gender || genderFor(outfit, s);
  const rng = seeded(s ^ 0x5bd1e995);
  const skin = SKINS[s % SKINS.length];
  const P = new PartBuilder();
  const A = new PartBuilder();
  const extras = {};
  const dims = gender === 'female'
    ? buildFemale(P, A, outfit, s, rng, skin, extras)
    : buildMale(P, A, outfit, s, rng, skin);

  let hair = pickWeighted(rng, HAIR);
  let style;
  let beard = false;
  if (gender === 'female') {
    style = ['bob', 'highbun', 'lowbun', 'long', 'braid'][Math.floor(rng() * 5)];
  } else {
    style = pickWeighted(rng, [['crop', 3], ['side', 3], ['receding', 1.5]]);
    if (style === 'receding' && rng() < 0.6) hair = 0x9d9d9a;
    beard = rng() < 0.22;
  }
  buildHead(P, { y: dims.headY, r: dims.headR, skin, hair, style, gender, beard, rng });

  const g = new THREE.Group();
  const body = new THREE.Mesh(P.build(), bodyMaterial);
  body.userData.own = true;
  g.add(body);
  const armMesh = new THREE.Mesh(A.build(), bodyMaterial);
  armMesh.userData.own = true;
  g.add(armMesh);
  if (extras.skirt) {
    const { profile, palette, scaleZ } = extras.skirt;
    const skirt = new THREE.Mesh(lathe(profile, 32), stripeMaterial(palette));
    skirt.scale.set(1, 1, scaleZ);
    skirt.userData.own = true;
    g.add(skirt);
  }
  // arms[0] is the guest's right arm (viewer's left); it is hidden while the live offering arm is drawn.
  g.userData.arms = [armMesh];
  g.userData.shoulder = gender === 'female' ? [-0.16, 1.34, 0] : [-0.2, 1.4, 0];
  g.userData.bubbleY = dims.headY + 0.42;
  return g;
}

// Only the current guest and the nearest queue slots cast shadows (cheap shadow pass).
const SHADOW_QUEUE_SLOTS = 3;
function setShadow(group, on) {
  if (group.userData.shadow === on) return;
  group.userData.shadow = on;
  group.traverse((o) => { if (o.isMesh && o.userData.own) o.castShadow = on; });
}

function disposeFigure(group) {
  group.traverse((o) => { if (o.isMesh && o.userData.own) o.geometry.dispose(); });
}

// ---------- speech bubble ----------

// Rounded-rectangle path without ctx.roundRect (missing on iOS < 16 / Chrome < 99).
function roundedRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

let bubbleFrames = null; // three shared textures ("." "..", "...") cycled on one shared material
let bubbleMaterial = null;
function makeBubbleSprite() {
  if (!bubbleMaterial) {
    bubbleFrames = [1, 2, 3].map((dots) => canvasTexture(160, 112, (ctx) => {
      ctx.shadowColor = 'rgba(60,40,20,0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      roundedRect(ctx, 12, 10, 136, 66, 30);
      ctx.moveTo(48, 70); ctx.quadraticCurveTo(40, 92, 26, 102); ctx.quadraticCurveTo(58, 96, 72, 72);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#d8bd7c';
      ctx.lineWidth = 3;
      ctx.beginPath(); roundedRect(ctx, 12, 10, 136, 66, 30); ctx.stroke();
      ctx.fillStyle = '#3a3028';
      for (let i = 0; i < dots; i++) { ctx.beginPath(); ctx.arc(52 + i * 28, 44, 8, 0, Math.PI * 2); ctx.fill(); }
    }));
    bubbleMaterial = new THREE.SpriteMaterial({ map: bubbleFrames[2], depthTest: false, transparent: true });
  }
  const sprite = new THREE.Sprite(bubbleMaterial);
  sprite.scale.set(0.44, 0.31, 1);
  sprite.renderOrder = 5;
  return sprite;
}

// camera is optional: with it, the current guest gets a visible arm from shoulder to the floating hand.
export function createPeople(scene, camera) {
  let current = null; // { id, group, bubble, x, z, leaving, side }
  const queue = []; // [{ group, x, z }]
  let nextFigure = 1;
  let leaveSide = 1;
  let armMesh = null;
  let time = 0;
  const armGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
  const armUnit = new THREE.Vector3(0, 1, 0);
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  const removeFigure = (group) => { scene.remove(group); disposeFigure(group); };

  function updateArm(state) {
    const show = camera && current && !current.leaving && state && state.guestHand && state.guestPhase !== 'leaving';
    if (!show) {
      if (armMesh) armMesh.visible = false;
      if (current && current.group.userData.arms) current.group.userData.arms[0].visible = true;
      return;
    }
    if (!armMesh) {
      armMesh = new THREE.Mesh(armGeo, mat(0xffffff));
      scene.add(armMesh);
    }
    if (armMesh.userData.id !== current.id) {
      armMesh.material = mat(outfitColors(state.guest).sleeve);
      armMesh.userData.id = current.id;
      armMesh.userData.r = state.guest.gender === 'female' || current.group.userData.shoulder[0] > -0.18 ? 0.044 : 0.053;
    }
    const arms = current.group.userData.arms;
    if (arms) arms[0].visible = false;
    current.group.updateMatrixWorld(true);
    const [sx, sy, sz] = current.group.userData.shoulder;
    const from = current.group.localToWorld(tmpA.set(sx, sy, sz + 0.02));
    const h = state.guestHand;
    const to = planeToWorld({ x: h.x, y: h.y - 0.25 }, camera); // just below the palm, at the cuff
    tmpB.subVectors(to, from);
    const len = tmpB.length();
    const r = armMesh.userData.r;
    armMesh.visible = true;
    armMesh.position.copy(from).addScaledVector(tmpB, 0.5);
    armMesh.scale.set(r, len, r);
    armMesh.quaternion.setFromUnitVectors(armUnit, tmpB.normalize());
  }

  const approach = (obj, tx, tz, dt, k = 3) => {
    const f = 1 - Math.exp(-k * dt);
    obj.x += (tx - obj.x) * f;
    obj.z += (tz - obj.z) * f;
    obj.group.position.set(obj.x, 0, obj.z);
  };

  function arrive(guest) {
    if (current && current.id === guest.id) return;
    if (current) { removeFigure(current.group); current = null; }
    const group = buildFigure(guest);
    setShadow(group, true);
    const bubble = guest.type === 'yapper' ? makeBubbleSprite() : null;
    if (bubble) { bubble.visible = false; bubble.position.set(0.24, group.userData.bubbleY, 0.1); group.add(bubble); }
    scene.add(group);
    current = { id: guest.id, group, bubble, x: QUEUE_X, z: QUEUE_Z0 - QUEUE_SPACING, leaving: false, side: 1 };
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
    while (queue.length > want) removeFigure(queue.shift().group);
    while (queue.length < want) {
      const i = queue.length;
      const group = buildFigure(figureSpec((nextFigure++ * 7919) >>> 0));
      group.rotation.y = 0.35;
      scene.add(group);
      queue.push({ group, x: slotX(i), z: slotZ(i) - 2 }); // walks in from further back
    }
  }

  function update(dt, state) {
    time += dt;
    const guest = state && state.guest;
    if (guest) {
      if (!current || current.id !== guest.id) arrive(guest);
      if (state.guestPhase === 'leaving') leave(guest);
    } else if (current && !current.leaving) {
      removeFigure(current.group); current = null; // reset
    }
    if (current) {
      if (current.leaving) {
        approach(current, current.side * 3.5, GUEST_Z, dt, 2.2);
        current.group.rotation.y = current.side * 1.2;
        if (!guest && Math.abs(current.x) > 2.5) { removeFigure(current.group); current = null; }
      } else {
        approach(current, 0, GUEST_Z, dt);
        current.group.rotation.y *= Math.exp(-3 * dt);
      }
    }
    updateArm(state);
    if (current && current.bubble) {
      const p = state && state.guestPhase;
      const b = current.bubble;
      b.visible = p === 'offering' || p === 'holding';
      if (b.visible) {
        bubbleMaterial.map = bubbleFrames[Math.floor(time * 3) % 3];
        const wig = Math.sin(time * 9) * 0.015;
        b.scale.set(0.44 + wig, 0.31 - wig * 0.6, 1);
        b.position.y = current.group.userData.bubbleY + Math.abs(Math.sin(time * 4.5)) * 0.025;
        bubbleMaterial.rotation = Math.sin(time * 6) * 0.04;
      }
    }
    // Idle sway: queue figures shift weight gently.
    queue.forEach((q, i) => {
      setShadow(q.group, i < SHADOW_QUEUE_SLOTS);
      approach(q, slotX(i), slotZ(i), dt, 2.5);
      q.group.rotation.z = Math.sin(time * 1.3 + i * 1.7) * 0.012;
    });
  }

  return { arrive, leave, setQueue, update };
}
