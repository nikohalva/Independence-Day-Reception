// The palace hall: parquet, carpet runner, panelled walls with pilasters, arched night windows, coffered
// ceiling, crystal chandeliers, Finnish-nature decor (birches, spruces, lingonberries), TV cameras,
// lighting, camera and renderer. Static decor is merged into a handful of vertex-coloured meshes.
import * as THREE from 'three';
import { PartBuilder, canvasTexture, seeded, BOX, CYL, CONE, TORUS, SPHERE_LO } from './geom.js';

const HALL_HALF_WIDTH = 4;
const HALL_HEIGHT = 4.6;
const HALL_NEAR = 3;
const HALL_FAR = -30;
const BAY = 3; // pilaster spacing along the walls
const EYE_HEIGHT = 1.7;
const CAMERA_PITCH = -0.2; // slight downward look so the guest's upper body sits mid-screen
const CHANDELIER_Z = [-3.2, -11, -19];
const WINDOW_Z = [-3, -9, -15, -21];

const WALL = 0xf4efe4;
const GOLD = 0xd8bd7c;
const PALE_GOLD = 0xe8d6a6;

// ---------- procedural textures ----------

// Herringbone parquet: axis-aligned staircase lattice (period 2L), rotated 45 degrees via UVs.
function parquetTexture() {
  const P = 512;
  const L = P / 2;
  const W = L / 4;
  const rng = seeded(42);
  const tones = ['#b47c46', '#a9713c', '#bf8650', '#9e6636', '#c48e59', '#ad763f'];
  return canvasTexture(P, P, (ctx) => {
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(0, 0, P, P);
    const plank = (x, y, w, h, horizontal) => {
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.strokeStyle = 'rgba(70,40,15,0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const t = 4 + rng() * ((horizontal ? h : w) - 8);
        ctx.beginPath();
        if (horizontal) { ctx.moveTo(x + 2, y + t); ctx.bezierCurveTo(x + w * 0.3, y + t + 2, x + w * 0.7, y + t - 2, x + w - 2, y + t); }
        else { ctx.moveTo(x + t, y + 2); ctx.bezierCurveTo(x + t + 2, y + h * 0.3, x + t - 2, y + h * 0.7, x + t, y + h - 2); }
        ctx.stroke();
      }
      const g = horizontal ? ctx.createLinearGradient(x, y, x, y + h) : ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, 'rgba(255,240,210,0.10)');
      g.addColorStop(1, 'rgba(60,30,10,0.10)');
      ctx.fillStyle = g;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    };
    for (let m = -3; m <= 3; m++) {
      for (let n = -12; n <= 16; n++) {
        const ox = n * W + m * L;
        const oy = n * W - m * L;
        plank(ox, oy, L, W, true);
        plank(ox, oy + W, W, L, false);
      }
    }
  }, { repeat: true });
}

function carpetTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8e1622';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6d0f18';
    ctx.fillRect(0, 0, 14, h); ctx.fillRect(w - 14, 0, 14, h);
    ctx.fillStyle = '#d8b765';
    ctx.fillRect(18, 0, 6, h); ctx.fillRect(w - 24, 0, 6, h);
    ctx.fillRect(30, 0, 2, h); ctx.fillRect(w - 32, 0, 2, h);
    // subtle woven diamonds
    ctx.strokeStyle = 'rgba(255,190,150,0.10)';
    ctx.lineWidth = 2;
    for (let y = -64; y < h + 64; y += 64) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y); ctx.lineTo(w / 2 + 40, y + 32); ctx.lineTo(w / 2, y + 64); ctx.lineTo(w / 2 - 40, y + 32);
      ctx.closePath(); ctx.stroke();
    }
    const img = ctx.getImageData(0, 0, w, h);
    const rng = seeded(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rng() - 0.5) * 14;
      img.data[i] += n; img.data[i + 1] += n * 0.5; img.data[i + 2] += n * 0.5;
    }
    ctx.putImageData(img, 0, 0);
  }, { repeat: true });
}

// One bay of wall (3 m wide x full height): dado panel below, tall moulded panel above.
function wallTexture() {
  return canvasTexture(256, 400, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f7f2e8');
    g.addColorStop(1, '#efe8da');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const panel = (x, y, pw, ph) => {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(150,120,70,0.35)';
      ctx.strokeRect(x + 1.5, y + 1.5, pw, ph);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeRect(x - 1.5, y - 1.5, pw, ph);
      ctx.strokeStyle = 'rgba(205,175,110,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, pw, ph);
    };
    panel(40, 40, w - 80, h * 0.62);
    panel(40, h * 0.8, w - 80, h * 0.15);
  });
}

function ceilingTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(0, 0, w, h);
    const inset = 28;
    const g = ctx.createLinearGradient(inset, inset, w - inset, h - inset);
    g.addColorStop(0, '#e2d6bb');
    g.addColorStop(1, '#f8f2e4');
    ctx.fillStyle = g;
    ctx.fillRect(inset, inset, w - inset * 2, h - inset * 2);
    ctx.strokeStyle = '#d2b36c';
    ctx.lineWidth = 4;
    ctx.strokeRect(inset + 10, inset + 10, w - inset * 2 - 20, h - inset * 2 - 20);
    ctx.fillStyle = '#d2b36c';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2); ctx.fill();
  }, { repeat: true });
}

function barkTexture() {
  const rng = seeded(99);
  return canvasTexture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(160,150,135,${0.05 + rng() * 0.08})`;
      ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 30, 1 + rng() * 3);
    }
    for (let i = 0; i < 70; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 6 + rng() * 34;
      ctx.fillStyle = rng() < 0.7 ? '#1e1b18' : '#4a423a';
      ctx.beginPath();
      ctx.ellipse(x, y, len / 2, 1 + rng() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      if (x + len / 2 > w) { ctx.beginPath(); ctx.ellipse(x - w, y, len / 2, 2, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }, { repeat: true });
}

// Night sky through an arched window: deep winter blue, a few stars, snowy spruce silhouettes, mullions.
function windowTexture() {
  const rng = seeded(1206);
  return canvasTexture(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1530');
    g.addColorStop(0.6, '#1a3466');
    g.addColorStop(1, '#3d5f93');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.4 + rng() * 0.6})`;
      ctx.fillRect(rng() * w, rng() * h * 0.6, 2, 2);
    }
    ctx.fillStyle = '#0d1c33';
    for (let i = 0; i < 7; i++) {
      const x = (i / 6) * w + (rng() - 0.5) * 30;
      const th = 90 + rng() * 80;
      ctx.beginPath(); ctx.moveTo(x - 24, h); ctx.lineTo(x, h - th); ctx.lineTo(x + 24, h); ctx.fill();
    }
    ctx.fillStyle = '#c9d6ea';
    ctx.fillRect(0, h - 22, w, 22);
    // mullions and glazing bars
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(w / 2 - 5, 0, 10, h);
    for (let y = h * 0.22; y < h; y += h * 0.19) ctx.fillRect(0, y, w, 6);
    ctx.fillRect(w * 0.25 - 3, h * 0.22, 6, h); ctx.fillRect(w * 0.75 - 3, h * 0.22, 6, h);
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#f2ead8';
    ctx.strokeRect(0, 0, w, h);
  });
}

function glowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,236,190,0.9)');
    g.addColorStop(0.25, 'rgba(255,220,160,0.35)');
    g.addColorStop(1, 'rgba(255,210,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// ---------- helpers ----------

const std = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...opts });

// Plane with UVs in world metres divided by `unit`, so textures tile isotropically.
function worldPlane(width, height, unit) {
  const g = new THREE.PlaneGeometry(width, height);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / unit, pos.getY(i) / unit);
  return g;
}

// ---------- hall ----------

function buildShell(root, renderer, matte, satin) {
  const length = HALL_NEAR - HALL_FAR;
  const midZ = (HALL_NEAR + HALL_FAR) / 2;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const parquet = parquetTexture();
  parquet.anisotropy = aniso;
  parquet.center.set(0, 0);
  parquet.rotation = Math.PI / 4;
  const floor = new THREE.Mesh(worldPlane(HALL_HALF_WIDTH * 2, length, 0.8), std({ map: parquet, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, midZ);
  floor.receiveShadow = true;
  root.add(floor);

  const carpetTex = carpetTexture();
  carpetTex.anisotropy = aniso;
  const carpetW = 1.9;
  carpetTex.repeat.set(1, length / carpetW);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(carpetW, length), std({ map: carpetTex, roughness: 0.95 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.006, midZ);
  carpet.receiveShadow = true;
  root.add(carpet);

  const wallTex = wallTexture();
  wallTex.wrapS = THREE.RepeatWrapping;
  wallTex.repeat.set(length / BAY, 1);
  wallTex.offset.set(((HALL_NEAR - 1.5) / BAY) % 1, 0);
  wallTex.anisotropy = aniso;
  const wallMat = std({ map: wallTex, roughness: 0.9 });
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(length, HALL_HEIGHT), wallMat);
    wall.position.set(side * HALL_HALF_WIDTH, HALL_HEIGHT / 2, midZ);
    wall.rotation.y = -side * Math.PI / 2;
    root.add(wall);
  }
  const far = new THREE.Mesh(new THREE.PlaneGeometry(HALL_HALF_WIDTH * 2, HALL_HEIGHT), std({ color: WALL, roughness: 0.9 }));
  far.position.set(0, HALL_HEIGHT / 2, HALL_FAR);
  root.add(far);

  const ceilTex = ceilingTexture();
  ceilTex.anisotropy = aniso;
  const ceiling = new THREE.Mesh(worldPlane(HALL_HALF_WIDTH * 2, length, 2), std({ map: ceilTex, roughness: 0.95 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL_HEIGHT, midZ);
  root.add(ceiling);

  // Mouldings: skirting, dado rail, cornice along both walls; pilasters every bay.
  for (const side of [-1, 1]) {
    const x = side * HALL_HALF_WIDTH;
    matte.add(BOX(), 0xe9e1d0, [x - side * 0.03, 0.09, midZ], [0, 0, 0], [0.06, 0.18, length]);
    satin.add(BOX(), PALE_GOLD, [x - side * 0.02, 0.98, midZ], [0, 0, 0], [0.04, 0.05, length]);
    matte.add(BOX(), 0xf2ecdf, [x - side * 0.08, HALL_HEIGHT - 0.12, midZ], [0, 0, 0], [0.16, 0.24, length]);
    satin.add(BOX(), GOLD, [x - side * 0.17, HALL_HEIGHT - 0.25, midZ], [0, 0, 0], [0.04, 0.05, length]);
    for (let z = HALL_NEAR - 1.5; z > HALL_FAR; z -= BAY) {
      satin.add(BOX(), PALE_GOLD, [x - side * 0.04, HALL_HEIGHT / 2, z], [0, 0, 0], [0.08, HALL_HEIGHT, 0.3]);
      satin.add(BOX(), GOLD, [x - side * 0.07, 0.15, z], [0, 0, 0], [0.12, 0.3, 0.38]);
      satin.add(BOX(), GOLD, [x - side * 0.07, HALL_HEIGHT - 0.45, z], [0, 0, 0], [0.12, 0.18, 0.38]);
      for (const dz of [-0.08, 0, 0.08]) {
        matte.add(BOX(), 0xf6f0e2, [x - side * 0.085, HALL_HEIGHT / 2, z + dz], [0, 0, 0], [0.02, HALL_HEIGHT - 1, 0.035]);
      }
    }
  }
  // Far wall: tall double doors with gold frame.
  matte.add(BOX(), 0xf7f2e7, [0, 1.5, HALL_FAR + 0.05], [0, 0, 0], [1.8, 3, 0.08]);
  satin.add(BOX(), GOLD, [0, 3.06, HALL_FAR + 0.07], [0, 0, 0], [2.0, 0.14, 0.1]);
  for (const s of [-1, 1]) {
    satin.add(BOX(), GOLD, [s * 0.96, 1.5, HALL_FAR + 0.07], [0, 0, 0], [0.1, 3, 0.1]);
    satin.add(BOX(), GOLD, [s * 0.45, 1.5, HALL_FAR + 0.1], [0, 0, 0], [0.6, 2.4, 0.02]);
    matte.add(BOX(), 0xfbf8f0, [s * 0.45, 1.5, HALL_FAR + 0.11], [0, 0, 0], [0.5, 2.3, 0.02]);
  }
}

function buildWindows(root) {
  const w = 1.5;
  const h = 2.5; // straight part; arch adds w/2
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.absarc(0, h, w / 2, 0, Math.PI, false);
  shape.lineTo(-w / 2, 0);
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / (h + w / 2));
  const material = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: windowTexture(), emissiveIntensity: 1.1, roughness: 0.3,
  });
  const mesh = new THREE.InstancedMesh(geo, material, WINDOW_Z.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
  WINDOW_Z.forEach((z, i) => {
    m.compose(new THREE.Vector3(HALL_HALF_WIDTH - 0.015, 1.05, z), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  });
  root.add(mesh);
}

function addWindowFrames(matte, satin) {
  for (const z of WINDOW_Z) {
    const x = HALL_HALF_WIDTH - 0.04;
    satin.add(BOX(), GOLD, [x, 1.05 + 1.25, z - 0.8], [0, 0, 0], [0.06, 2.5, 0.08]);
    satin.add(BOX(), GOLD, [x, 1.05 + 1.25, z + 0.8], [0, 0, 0], [0.06, 2.5, 0.08]);
    satin.add(TORUS(0.07, Math.PI, 6, 20), GOLD, [x, 3.55, z], [0, Math.PI / 2, 0], [0.8, 0.8, 0.8]);
    matte.add(BOX(), 0xf2ecdf, [x - 0.08, 1.0, z], [0, 0, 0], [0.22, 0.08, 1.8]);
    // Heavy drapes either side: lingonberry red with gold tie-backs.
    for (const s of [-1, 1]) {
      const dz = z + s * 1.05;
      for (let k = 0; k < 3; k++) {
        matte.add(CYL(0.85, 14), 0x8c1b26, [x - 0.12, 2.1, dz + s * (k - 1) * 0.09], [0, 0, 0], [0.07, 4.0, 0.07]);
      }
      satin.add(TORUS(0.25, Math.PI * 2, 6, 16), GOLD, [x - 0.12, 1.35, dz], [Math.PI / 2, 0, 0], [0.16, 0.16, 0.16]);
    }
  }
}

function buildChandeliers(root, satin, matte, lightCount = CHANDELIER_Z.length) {
  const crystals = new PartBuilder();
  const flames = new PartBuilder();
  const halo = new THREE.SpriteMaterial({
    map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
  });
  const drop = new THREE.OctahedronGeometry(1, 0);
  const y0 = 3.55;
  for (const cz of CHANDELIER_Z) {
    const m = new THREE.Matrix4().makeTranslation(0, y0, cz);
    satin.at(m, () => {
      satin.tube(GOLD, 0.018, [0, 0, 0], [0, HALL_HEIGHT - y0, 0]);
      satin.add(SPHERE_LO(), GOLD, [0, 0, 0], [0, 0, 0], [0.1, 0.16, 0.1]);
      satin.add(TORUS(0.04, Math.PI * 2, 6, 32), GOLD, [0, -0.05, 0], [Math.PI / 2, 0, 0], 0.55);
      satin.add(TORUS(0.05, Math.PI * 2, 6, 24), GOLD, [0, 0.3, 0], [Math.PI / 2, 0, 0], 0.32);
      satin.add(CONE(12), GOLD, [0, -0.25, 0], [Math.PI, 0, 0], [0.08, 0.2, 0.08]);
    });
    const arms = 10;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2;
      const cx = Math.cos(a) * 0.55;
      const sz = Math.sin(a) * 0.55;
      satin.add(CYL(1.4, 10), GOLD, [cx, y0 - 0.02, cz + sz], [0, 0, 0], [0.04, 0.05, 0.04]);
      matte.add(CYL(1, 8), 0xfbf6ea, [cx, y0 + 0.07, cz + sz], [0, 0, 0], [0.018, 0.14, 0.018]);
      flames.add(SPHERE_LO(), 0xfff1c8, [cx, y0 + 0.17, cz + sz], [0, 0, 0], [0.025, 0.045, 0.025]);
      for (let k = 0; k < 3; k++) {
        const r = 0.55 - 0.02 * k;
        const ang = a + Math.PI / arms;
        crystals.add(drop, 0xffffff, [Math.cos(ang) * r, y0 - 0.12 - k * 0.09, cz + Math.sin(ang) * r],
          [0, ang, 0], [0.025, 0.045, 0.025]);
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      for (let k = 0; k < 4; k++) {
        const r = 0.32 - k * 0.05;
        crystals.add(drop, 0xffffff, [Math.cos(a) * r, y0 + 0.2 - k * 0.12, cz + Math.sin(a) * r],
          [0, a, 0], [0.022, 0.04, 0.022]);
      }
    }
    crystals.add(drop, 0xffffff, [0, y0 - 0.45, cz], [0, 0, 0], [0.05, 0.1, 0.05]);
    // CHANDELIER_Z is ordered nearest first, so low-end devices keep the light that matters most.
    if (CHANDELIER_Z.indexOf(cz) < lightCount) {
      const light = new THREE.PointLight(0xffd9a0, 7, 14, 2);
      light.position.set(0, y0 - 0.2, cz);
      root.add(light);
    }
    const sprite = new THREE.Sprite(halo);
    sprite.position.set(0, y0 + 0.05, cz);
    sprite.scale.set(2.6, 2.6, 1);
    root.add(sprite);
  }
  root.add(new THREE.Mesh(crystals.build(), std({
    vertexColors: true, roughness: 0.15, emissive: 0xfff0d2, emissiveIntensity: 0.55, flatShading: true,
  })));
  root.add(new THREE.Mesh(flames.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
}

// ---------- decor ----------

function birch(bark, matte, x, z, rng) {
  const h = 3.0 + rng() * 0.9;
  const r = 0.09 + rng() * 0.03;
  const lean = (rng() - 0.5) * 0.08;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, 0.32, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, rng() * 6, -lean)),
    new THREE.Vector3(r, h, r),
  );
  bark.addMatrix(CYL(0.75, 14), 0xffffff, m.multiply(new THREE.Matrix4().makeTranslation(0, 0.5, 0)));
  // planter and a lingonberry-red ribbon
  matte.add(CYL(1.15, 20), 0xf4efe6, [x, 0.17, z], [0, 0, 0], [0.24, 0.34, 0.24]);
  matte.add(TORUS(0.1, Math.PI * 2, 6, 24), GOLD, [x, 0.34, z], [Math.PI / 2, 0, 0], 0.27);
  matte.add(SPHERE_LO(), 0x3f6b35, [x, 0.33, z], [0, 0, 0], [0.24, 0.05, 0.24]);
  matte.add(TORUS(0.18, Math.PI * 2, 6, 20), 0xa3182b, [x, 1.4, z], [Math.PI / 2 + lean, 0, -lean], r * 1.05);
}

function spruce(matte, x, z, rng, scale = 1) {
  const greens = [0x1c4a2c, 0x21553a, 0x173f27, 0x245c3a];
  matte.add(CYL(1.15, 20), 0xf4efe6, [x, 0.2, z], [0, 0, 0], [0.3, 0.4, 0.3]);
  matte.add(TORUS(0.1, Math.PI * 2, 6, 24), GOLD, [x, 0.4, z], [Math.PI / 2, 0, 0], 0.34);
  matte.add(CYL(1, 8), 0x4d3322, [x, 0.6, z], [0, 0, 0], [0.06, 0.5, 0.06]);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const rad = (0.62 - t * 0.42) * scale;
    const ht = (0.85 - t * 0.25) * scale;
    const y = 0.6 + (0.35 + i * 0.42) * scale;
    const tilt = [(rng() - 0.5) * 0.12, rng() * 6, (rng() - 0.5) * 0.12];
    matte.add(CONE(20), greens[Math.floor(rng() * greens.length)], [x, y, z], tilt, [rad, ht, rad]);
  }
  // a few lingonberry baubles
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    const y = 1.1 + rng() * 1.2 * scale;
    const rr = (0.62 - ((y - 0.95) / (2.1 * scale)) * 0.45) * scale * 0.75;
    matte.add(SPHERE_LO(), 0xb01e2e, [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr], [0, 0, 0], 0.035);
  }
}

function sideTable(matte, satin, x, z, rng) {
  matte.add(CYL(1, 24), 0xfaf7f0, [x, 0.4, z], [0, 0, 0], [0.42, 0.8, 0.42]);
  matte.add(CYL(1, 24), 0xffffff, [x, 0.81, z], [0, 0, 0], [0.45, 0.03, 0.45]);
  matte.add(BOX(), 0x4f7a3c, [x, 0.83, z], [0, Math.PI / 2, 0], [0.92, 0.012, 0.22]); // moss runner
  satin.add(CYL(0.6, 20), GOLD, [x, 0.89, z], [0, 0, 0], [0.18, 0.1, 0.18]);
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const rr = Math.sqrt(rng()) * 0.13;
    matte.add(SPHERE_LO(), rng() < 0.85 ? 0xb3172b : 0x7d0f1d, [x + Math.cos(a) * rr, 0.95 + rng() * 0.03, z + Math.sin(a) * rr], [0, 0, 0], 0.024);
  }
  for (let i = 0; i < 4; i++) {
    const a = rng() * Math.PI * 2;
    matte.add(SPHERE_LO(), 0x2f5e2e, [x + Math.cos(a) * 0.1, 0.97, z + Math.sin(a) * 0.1], [0, a, 0], [0.04, 0.008, 0.02]);
  }
}

function tvCamera(matte, x, z, lookX, lookZ) {
  const yaw = Math.atan2(lookX - x, lookZ - z);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1));
  const dark = 0x2a2d33;
  matte.at(m, () => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      matte.tube(dark, 0.016, [Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38], [0, 1.2, 0]);
    }
    matte.tube(0x1b1d21, 0.03, [0, 1.0, 0], [0, 1.32, 0]);
    matte.add(BOX(), 0x3a3e46, [0, 1.42, 0], [0, 0, 0], [0.24, 0.22, 0.46]);
    matte.add(BOX(), 0x2b2e35, [0, 1.56, -0.05], [0, 0, 0], [0.12, 0.06, 0.3]);
    matte.add(CYL(1.25, 20), 0x15161a, [0, 1.42, 0.31], [Math.PI / 2, 0, 0], [0.07, 0.18, 0.07]);
    matte.add(CYL(1, 20), 0x5a7aa8, [0, 1.42, 0.401], [Math.PI / 2, 0, 0], [0.072, 0.004, 0.072]);
    matte.add(BOX(), 0x1b1d21, [0.18, 1.45, -0.12], [0, 0, 0], [0.1, 0.08, 0.12]); // viewfinder
    matte.tube(0x1b1d21, 0.012, [-0.05, 1.38, -0.2], [-0.25, 1.25, -0.55]); // pan handle
    matte.add(SPHERE_LO(), 0xd8202a, [0, 1.55, 0.12], [0, 0, 0], 0.018); // tally light
  });
}

function buildDecor(root, matte, satin) {
  const rng = seeded(2026);
  const bark = new PartBuilder();
  const inset = HALL_HALF_WIDTH - 0.55;
  // Left wall bays (no windows): alternate birch groves and spruces.
  for (let i = 0; i < 9; i++) {
    const z = -0.2 - i * BAY;
    if (i % 2 === 0) { birch(bark, matte, -inset, z - 0.35, rng); birch(bark, matte, -inset + 0.25, z + 0.4, rng); }
    else spruce(matte, -inset, z, rng, 1.1);
  }
  // Right wall: spruces between the windows, birches flanking.
  for (let i = 0; i < 9; i++) {
    const z = -0.2 - i * BAY;
    if (WINDOW_Z.some((wz) => Math.abs(wz - z) < 1)) continue;
    if (i % 2 === 0) spruce(matte, inset, z, rng, 1.05);
    else birch(bark, matte, inset, z, rng);
  }
  sideTable(matte, satin, -inset + 0.25, -4.6, rng);
  sideTable(matte, satin, inset - 0.1, -6.1, rng);
  sideTable(matte, satin, -inset + 0.25, -16.6, rng);
  tvCamera(matte, -2.5, -0.4, 0, -2.2);
  tvCamera(matte, 2.7, -4.3, 0, -1.6);
  const barkTex = barkTexture();
  barkTex.repeat.set(1, 2);
  root.add(new THREE.Mesh(bark.build({ uv: true }), std({ map: barkTex, roughness: 0.85 })));
}

// ---------- scene ----------

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const haze = 0xcdb592;
  scene.background = new THREE.Color(haze);
  scene.fog = new THREE.Fog(haze, 9, 36);

  let coarse = false;
  try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch { /* fine pointer */ }

  // Touch devices: a single chandelier light; a slightly warmer, brighter fill keeps the look.
  scene.add(new THREE.HemisphereLight(coarse ? 0xffe8c8 : 0xfff0d8, 0x6e4a2c, coarse ? 1.45 : 1.25));
  const key = new THREE.DirectionalLight(0xffe0b0, 2.3);
  key.position.set(2.6, 6, 2.2);
  key.target.position.set(0, 0, -3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 4.5, bottom: -4.5, near: 1, far: 16 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);

  const matte = new PartBuilder();
  const satin = new PartBuilder();
  buildShell(scene, renderer, matte, satin);
  buildWindows(scene);
  addWindowFrames(matte, satin);
  buildChandeliers(scene, satin, matte, coarse ? 1 : CHANDELIER_Z.length);
  buildDecor(scene, matte, satin);
  scene.add(new THREE.Mesh(matte.build(), std({ vertexColors: true, roughness: 0.8 })));
  scene.add(new THREE.Mesh(satin.build(), std({ vertexColors: true, roughness: 0.4, metalness: 0.25 })));

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60);
  camera.position.set(0, EYE_HEIGHT, 0);
  camera.rotation.x = CAMERA_PITCH;
  scene.add(camera); // in the scene so camera-parented hands render

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Portrait screens get a taller view so the guest reads as a whole person, not a wall of skirt.
    // (Hands are unaffected: planeHalf scales with the fov, so they keep their on-screen size.)
    camera.fov = camera.aspect >= 1 ? 60 : Math.min(76, 60 + (1 - camera.aspect) * 28);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();

  return { scene, camera, renderer, resize, render: () => renderer.render(scene, camera) };
}
