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

const lambert = (color, emissive = 0x000000) => new THREE.MeshLambertMaterial({ color, emissive, flatShading: true });

// Hand modelled in plane units (1 = plane half-size), centred on the palm; scaled by planeHalf at update.
function buildHand({ skin, sleeve, cuff, sleeveLength, mirror, depth, lift = 0, onTop = false }) {
  const root = new THREE.Group(); // positioned on the plane
  const arm = new THREE.Group(); // tilts toward the arm's origin
  const body = new THREE.Group(); // squash/shake animation target
  root.add(arm);
  const mats = {};
  const part = (w, h, d, color, x, y, z, parent = body, key = null) => {
    const material = lambert(color, lift ? new THREE.Color(color).multiplyScalar(lift) : 0x000000);
    if (key) mats[key] = material;
    // onTop: always drawn over the player hand so the target never hides behind it.
    if (onTop) material.depthTest = false;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    if (onTop) m.renderOrder = 10;
    m.position.set(x, y, z + depth);
    parent.add(m);
    return m;
  };
  const palm = part(0.17, 0.24, 0.07, skin, 0, 0, 0, body, 'palm');
  const thumb = part(0.07, 0.15, 0.06, skin, mirror * 0.115, -0.03, 0.01, body, 'thumb');
  thumb.rotation.z = -mirror * 0.45;
  part(0.1, 0.05, 0.065, skin, 0, -0.14, 0, body, 'wrist');
  part(0.22, 0.06, 0.09, cuff, 0, -0.19, 0, body, 'cuff');
  if (sleeveLength > 0) part(0.25, sleeveLength, 0.1, sleeve, 0, -0.22 - sleeveLength / 2, 0, body, 'sleeve');
  arm.add(body);
  return { root, arm, body, palm, thumb, mats };
}

export function createHands(scene, camera) {
  const player = buildHand({ skin: PLAYER_SKIN, sleeve: TAILCOAT, cuff: 0xffffff, sleeveLength: 4, mirror: -1, depth: 0.0, lift: 0.35 });
  // One guest hand for the whole game: its sleeve and cuff are recoloured per guest (it has no sleeve of its
  // own; people.js draws the arm from the guest's shoulder to the cuff).
  const guestHand = buildHand({ skin: GUEST_SKIN_DEFAULT, sleeve: 0, cuff: 0xffffff, sleeveLength: 0, mirror: 1, depth: -0.02, onTop: true });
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
    for (const k of ['palm', 'thumb', 'wrist']) guestHand.mats[k].color.setHex(skin);
    guestHand.mats.cuff.color.setHex(c.cuff);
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

  function animateClosed(hand, c) {
    hand.palm.scale.set(1 - 0.12 * c, 1 - 0.3 * c, 1 + 0.4 * c);
    hand.thumb.scale.set(1, 1 - 0.4 * c, 1);
  }

  return { update, onGrip, onEscape };
}
