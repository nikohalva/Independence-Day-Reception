// Player and guest hands, drawn on the handshake plane 0.6 m in front of the camera.
// Hands are children of the camera, so they use camera-space math that matches toPlane's square exactly.
// Task 9 contract per frame: game.update first, then hands.onGrip/onEscape for that frame's events, then hands.update(dt, state, input).
import * as THREE from 'three';
import { outfitColors, skinColor } from './people.js';

export const PLANE_DISTANCE = 0.6;
const GUEST_SKIN_DEFAULT = 0xe8b894; // replaced per guest in ensureGuestHand
const PLAYER_SKIN = 0xf8d2b0; // slightly lighter and warmer than guests
const TAILCOAT = 0x1c1c26;
const PLAYER_SCALE = 1.2;
const GUEST_SCALE = 1.3;

// Half-size (metres) of toPlane's square on the plane: 0.45 * min(W,H) * (2h / H), with aspect = W/H.
export function planeHalf(camera) {
  const h = PLANE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return 0.45 * Math.min(camera.aspect, 1) * 2 * h;
}

// Plane coords ({x, y} in [-1, 1], +y up) to a point in WORLD space.
export function planeToWorld(p, camera) {
  const half = planeHalf(camera);
  camera.updateWorldMatrix(true, false);
  return camera.localToWorld(new THREE.Vector3(p.x * half, p.y * half, -PLANE_DISTANCE));
}

const GOLD = 0xd9b84a;
const geoCache = new Map();
const geo = (key, make) => {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
};
const SPHERE = () => geo('s', () => new THREE.SphereGeometry(1, 20, 14));
const CAPS = (r, len) => geo(`c${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 12));
const CYL = (rt, rb) => geo(`y${rt}:${rb}`, () => new THREE.CylinderGeometry(rt, rb, 1, 20));

const material = (color, lift, onTop) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0 });
  if (lift) m.emissive = new THREE.Color(color).multiplyScalar(lift);
  // onTop: always drawn over the player hand so the target never hides behind it.
  if (onTop) { m.depthTest = false; m.depthWrite = false; }
  return m;
};

// Index, middle, ring, little finger: x offset, base height, proximal and distal lengths (plane units).
const FINGERS = [[-0.062, 0.088, 0.062, 0.05], [-0.02, 0.1, 0.07, 0.056], [0.022, 0.095, 0.064, 0.052], [0.06, 0.08, 0.05, 0.042]];

// Rounded hand modelled in plane units (1 = plane half-size), centred on the palm; scaled by planeHalf at update.
// mirror: which side the thumb is on (-1 = left). curl: +1 fingers fold toward the camera, -1 away.
function buildHand({ skin, sleeve, cuff, sleeveLength, mirror, depth, lift = 0, onTop = false, curl = 1, cufflink = false }) {
  const root = new THREE.Group(); // positioned on the plane
  const arm = new THREE.Group(); // tilts toward the arm's origin
  const body = new THREE.Group(); // squash/shake animation target
  root.add(arm);
  arm.add(body);
  body.position.z = depth;
  const mats = { skin: material(skin, lift, onTop), cuff: material(cuff, lift * 0.6, onTop) };
  let order = 10;
  const part = (geometry, mat, parent, pos, scale = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    if (onTop) m.renderOrder = order++; // convex parts drawn back to front
    parent.add(m);
    return m;
  };
  if (sleeveLength > 0) {
    const sleeveMat = material(sleeve, Math.max(lift * 0.4, 0.06), onTop);
    sleeveMat.roughness = 0.5;
    part(CYL(0.118, 0.13), sleeveMat, body, [0, -0.22 - sleeveLength / 2, 0], [1, sleeveLength, 1]);
    part(geo('rim', () => new THREE.TorusGeometry(0.112, 0.016, 8, 28)), sleeveMat, body, [0, -0.225, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  part(CYL(0.082, 0.086), mats.cuff, body, [0, -0.185, 0], [1, 0.08, 1]);
  if (cufflink) part(SPHERE(), material(GOLD, 0.25, onTop), body, [-mirror * 0.03, -0.185, 0.083], [0.016, 0.016, 0.008]);
  part(CYL(0.056, 0.062), mats.skin, body, [0, -0.12, 0], [1, 0.08, 1]);
  const palm = part(SPHERE(), mats.skin, body, [0, 0, 0], [0.093, 0.118, 0.048]);
  part(SPHERE(), mats.skin, body, [mirror * 0.045, -0.04, 0.008], [0.055, 0.065, 0.042]); // thumb pad
  const fingers = FINGERS.map(([x, y, l1, l2], i) => {
    const r = i === 3 ? 0.018 : 0.021;
    const base = new THREE.Group();
    base.position.set(x * -mirror, y, 0);
    base.rotation.z = (x * -mirror) * -0.9; // gentle fan
    body.add(base);
    part(CAPS(r, l1), mats.skin, base, [0, l1 / 2, 0]);
    const tip = new THREE.Group();
    tip.position.y = l1;
    base.add(tip);
    part(CAPS(r * 0.92, l2), mats.skin, tip, [0, l2 / 2, 0]);
    return { base, tip };
  });
  const thumb = new THREE.Group();
  thumb.position.set(mirror * 0.07, -0.035, 0.012);
  const thumbZ = -mirror * 0.75;
  thumb.rotation.z = thumbZ;
  body.add(thumb);
  part(CAPS(0.026, 0.06), mats.skin, thumb, [0, 0.03, 0]);
  const thumbTip = new THREE.Group();
  thumbTip.position.y = 0.06;
  thumb.add(thumbTip);
  part(CAPS(0.023, 0.045), mats.skin, thumbTip, [0, 0.022, 0]);
  return { root, arm, body, palm, thumb, thumbTip, thumbZ, fingers, mats, mirror, curl };
}

export function createHands(scene, camera) {
  const player = buildHand({
    skin: PLAYER_SKIN, sleeve: TAILCOAT, cuff: 0xffffff, sleeveLength: 4, mirror: -1, depth: 0.0, lift: 0.22, curl: -1, cufflink: true,
  });
  // One guest hand for the whole game: its sleeve and cuff are recoloured per guest (it has no sleeve of its
  // own; people.js draws the arm from the guest's shoulder to the cuff).
  const guestHand = buildHand({
    skin: GUEST_SKIN_DEFAULT, sleeve: 0, cuff: 0xffffff, sleeveLength: 0, mirror: 1, depth: -0.02, lift: 0.12, onTop: true, curl: 1,
  });
  guestHand.root.visible = false;
  let guestKey = null;
  camera.add(player.root);
  camera.add(guestHand.root);

  let gripQuality = null;
  let gripAge = 0;
  let locked = false;
  let wobbleOffset = { x: 0, y: 0 };
  let lastInput = { x: 0, y: 0 };
  let lastGuestPos = { x: 0, y: 0 };
  let closed = 0;
  let closeTarget = 0;
  let closeTimer = 0;

  function ensureGuestHand(guest) {
    const key = guest.id + ':' + guest.outfit;
    if (key === guestKey) return;
    const c = outfitColors(guest);
    const skin = skinColor(guest);
    guestHand.mats.skin.color.setHex(skin);
    guestHand.mats.skin.emissive.setHex(skin).multiplyScalar(0.12);
    guestHand.mats.cuff.color.setHex(c.cuff);
    guestHand.mats.cuff.emissive.setHex(c.cuff).multiplyScalar(0.07);
    guestKey = key;
  }

  function place(hand, pos, half, scale, isPlayer) {
    hand.root.position.set(pos.x * half, pos.y * half, -PLANE_DISTANCE);
    hand.root.scale.setScalar(half * scale);
    // Player's sleeve enters from the bottom-right, as a right hand's would.
    if (isPlayer) hand.arm.rotation.z = Math.atan2(0.9 - pos.x, pos.y + 2.6);
  }

  function onGrip(quality) {
    gripQuality = quality;
    gripAge = 0;
    if (quality === 'air') {
      locked = false;
      closeTarget = 1;
      closeTimer = 0.35;
    } else {
      locked = true;
      const dx = lastInput.x - lastGuestPos.x;
      const dy = lastInput.y - lastGuestPos.y;
      const len = Math.hypot(dx, dy);
      const k = len > 0.22 ? 0.22 / len : 1;
      wobbleOffset = quality === 'perfect' || quality === 'good' ? { x: 0, y: 0 } : { x: dx * k, y: dy * k };
    }
  }

  function onEscape() {
    locked = false;
    gripQuality = null;
  }

  function update(dt, state, input) {
    const half = planeHalf(camera);
    const inp = input || { x: 0, y: 0 };
    lastInput = inp;
    const guest = state && state.guest;
    const gh = guest && state.guestHand;

    const phase = state && state.guestPhase;
    if (gh && phase !== 'leaving') {
      ensureGuestHand(guest);
      lastGuestPos = gh;
      guestHand.root.visible = true;
    } else {
      guestHand.root.visible = false;
      if (!gh) locked = false;
    }
    if (locked && phase !== 'shaking' && phase !== 'holding') locked = false; // released as the guest leaves

    gripAge += dt;
    const pos = { x: inp.x, y: inp.y };
    const guestPos = gh ? { x: gh.x, y: gh.y } : null;
    let shakeY = 0;
    let wobble = 0;

    if (locked && guestPos) {
      const holding = phase === 'holding';
      const follow = holding ? 0.3 : 0; // yapper grip still shows the player's tugging
      pos.x = guestPos.x + wobbleOffset.x + (inp.x - guestPos.x) * follow;
      pos.y = guestPos.y + wobbleOffset.y + (inp.y - guestPos.y) * follow;
      const decay = Math.max(0, 1 - gripAge / 1.2);
      if (gripQuality === 'perfect' || gripQuality === 'good') {
        shakeY = Math.sin(gripAge * 24) * 0.07 * decay;
      } else {
        wobble = Math.sin(gripAge * 30) * 0.03 * decay;
      }
      closeTarget = 0.5;
    } else if (closeTimer > 0) {
      closeTimer -= dt;
      if (closeTimer <= 0) closeTarget = 0;
    } else {
      closeTarget = 0;
    }
    closed += (closeTarget - closed) * Math.min(1, dt * 18);

    const playerPos = { x: pos.x + wobble, y: pos.y + shakeY };
    place(player, playerPos, half, PLAYER_SCALE, true);
    animateClosed(player, closed);
    if (guestHand.root.visible) {
      place(guestHand, { x: guestPos.x + (locked ? wobble * 0.5 : 0), y: guestPos.y + shakeY }, half, GUEST_SCALE, false);
      animateClosed(guestHand, locked ? 0.4 : 0);
    }
  }

  // c in [0, 1]: 0 = open, 1 = fully closed. Curls the finger joints and folds the thumb in.
  function animateClosed(hand, c) {
    hand.palm.scale.set(0.093 * (1 - 0.06 * c), 0.118 * (1 - 0.12 * c), 0.048 * (1 + 0.25 * c));
    const k = hand.curl;
    for (const f of hand.fingers) {
      f.base.rotation.x = k * (0.12 + 1.25 * c);
      f.tip.rotation.x = k * (0.15 + 1.35 * c);
    }
    hand.thumb.rotation.z = hand.thumbZ + hand.mirror * 0.55 * c;
    hand.thumb.rotation.x = k * 0.5 * c;
    hand.thumbTip.rotation.z = hand.mirror * 0.5 * c;
  }

  return { update, onGrip, onEscape };
}
