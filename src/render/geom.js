// Geometry helpers: shared unit primitives and a builder that merges many coloured parts into one
// vertex-coloured BufferGeometry, so a whole figure or a whole set of decor is a single draw call.
import * as THREE from 'three';

const cache = new Map();
export function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

const r3 = (v) => Math.round(v * 1000) / 1000;

export const SPHERE = () => cached('sphere', () => new THREE.SphereGeometry(1, 18, 12));
export const SPHERE_LO = () => cached('sphereLo', () => new THREE.SphereGeometry(1, 10, 7));
export const BOX = () => cached('box', () => new THREE.BoxGeometry(1, 1, 1));
// Cylinder of height 1 and bottom radius 1; topRatio = top radius / bottom radius.
export const CYL = (topRatio = 1, seg = 16, open = false) =>
  cached(`cyl${r3(topRatio)}:${seg}:${open}`, () => new THREE.CylinderGeometry(topRatio, 1, 1, seg, 1, open));
export const CONE = (seg = 18) => cached('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1));
export const CAPSULE = (r, len) =>
  cached(`cap${r3(r)}:${r3(len)}`, () => new THREE.CapsuleGeometry(r, Math.max(0.0001, len), 4, 12));
export const TORUS = (tubeRatio, arc = Math.PI * 2, radial = 8, tubular = 24) =>
  cached(`tor${r3(tubeRatio)}:${r3(arc)}:${radial}:${tubular}`,
    () => new THREE.TorusGeometry(1, tubeRatio, radial, tubular, arc));
// Partial sphere (hair caps, shells, beards).
export const SPHERE_PART = (phiStart, phiLength, thetaStart, thetaLength, w = 20, h = 12) =>
  cached(`sp${r3(phiStart)}:${r3(phiLength)}:${r3(thetaStart)}:${r3(thetaLength)}:${w}:${h}`,
    () => new THREE.SphereGeometry(1, w, h, phiStart, phiLength, thetaStart, thetaLength));

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpV = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class PartBuilder {
  constructor() {
    this.parts = [];
    this.base = new THREE.Matrix4();
  }

  // Run fn with every part added inside it transformed by matrix (nested groups).
  at(matrix, fn) {
    const saved = this.base.clone();
    this.base.multiply(matrix);
    fn();
    this.base.copy(saved);
  }

  addMatrix(geometry, color, matrix) {
    this.parts.push({ geometry, color: new THREE.Color(color), matrix: this.base.clone().multiply(matrix) });
  }

  // Position, Euler rotation (x, y, z) and scale (number or [x, y, z]).
  add(geometry, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    tmpQ.setFromEuler(tmpE.set(rot[0], rot[1], rot[2]));
    tmpM.compose(tmpV.set(pos[0], pos[1], pos[2]), tmpQ, tmpS.set(s[0], s[1], s[2]));
    this.addMatrix(geometry, color, tmpM);
  }

  sphere(color, pos, scale, rot = [0, 0, 0], lo = false) {
    this.add(lo ? SPHERE_LO() : SPHERE(), color, pos, rot, scale);
  }

  // Capsule of radius r whose cap centres sit at a and b; optional extra scale across its axis.
  capsule(color, r, a, b, squash = [1, 1]) {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const len = dir.length();
    tmpQ.setFromUnitVectors(UP, dir.clone().normalize());
    tmpM.compose(from.addScaledVector(dir, 0.5), tmpQ, tmpS.set(squash[0], 1, squash[1]));
    this.addMatrix(CAPSULE(r, len), color, tmpM);
  }

  // Cylinder between points a and b with bottom radius r and top radius r * topRatio.
  tube(color, r, a, b, topRatio = 1, seg = 16) {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const len = dir.length();
    tmpQ.setFromUnitVectors(UP, dir.clone().normalize());
    tmpM.compose(from.addScaledVector(dir, 0.5), tmpQ, tmpS.set(r, len, r));
    this.addMatrix(CYL(topRatio, seg), color, tmpM);
  }

  get empty() { return this.parts.length === 0; }

  // Merge every part into one geometry with position, normal, color (and uv when every part has one).
  build({ uv = false } = {}) {
    let vCount = 0;
    let iCount = 0;
    for (const p of this.parts) {
      const pos = p.geometry.attributes.position;
      vCount += pos.count;
      iCount += p.geometry.index ? p.geometry.index.count : pos.count;
    }
    const positions = new Float32Array(vCount * 3);
    const normals = new Float32Array(vCount * 3);
    const colors = new Float32Array(vCount * 3);
    const uvs = uv ? new Float32Array(vCount * 2) : null;
    const indices = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
    const nm = new THREE.Matrix3();
    const v = new THREE.Vector3();
    let vo = 0;
    let io = 0;
    for (const p of this.parts) {
      const g = p.geometry;
      const pos = g.attributes.position;
      const nor = g.attributes.normal;
      const tuv = g.attributes.uv;
      nm.getNormalMatrix(p.matrix);
      const flip = p.matrix.determinant() < 0;
      for (let i = 0; i < pos.count; i++) {
        const k = (vo + i) * 3;
        v.fromBufferAttribute(pos, i).applyMatrix4(p.matrix);
        positions[k] = v.x; positions[k + 1] = v.y; positions[k + 2] = v.z;
        v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        normals[k] = v.x; normals[k + 1] = v.y; normals[k + 2] = v.z;
        colors[k] = p.color.r; colors[k + 1] = p.color.g; colors[k + 2] = p.color.b;
        if (uvs && tuv) { uvs[(vo + i) * 2] = tuv.getX(i); uvs[(vo + i) * 2 + 1] = tuv.getY(i); }
      }
      const count = g.index ? g.index.count : pos.count;
      for (let i = 0; i < count; i += 3) {
        const a = g.index ? g.index.getX(i) : i;
        const b = g.index ? g.index.getX(i + 1) : i + 1;
        const c = g.index ? g.index.getX(i + 2) : i + 2;
        indices[io++] = vo + a;
        indices[io++] = vo + (flip ? c : b);
        indices[io++] = vo + (flip ? b : c);
      }
      vo += pos.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (uvs) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    out.setIndex(new THREE.BufferAttribute(indices, 1));
    out.computeBoundingSphere();
    return out;
  }
}

export function canvasTexture(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Small deterministic RNG for decor/figure variation (independent of game logic).
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
