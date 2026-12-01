// The palace hall: floor, walls, chandelier, Finnish-nature decor, camera and renderer.
import * as THREE from 'three';

const HALL_HALF_WIDTH = 4;
const HALL_NEAR = 3;
const HALL_FAR = -30;
const EYE_HEIGHT = 1.7;
const CAMERA_PITCH = -0.2; // slight downward look so the guest's upper body sits mid-screen

const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

function buildFloorAndWalls(root) {
  const length = HALL_NEAR - HALL_FAR;
  const midZ = (HALL_NEAR + HALL_FAR) / 2;
  root.add(mesh(new THREE.PlaneGeometry(HALL_HALF_WIDTH * 2, length), mat(0xb98a55), 0, 0, midZ)
    .rotateX(-Math.PI / 2));
  const wallMat = mat(0xf6f1e6);
  const trimMat = mat(0xd9bf7a);
  for (const side of [-1, 1]) {
    const x = side * HALL_HALF_WIDTH;
    root.add(mesh(new THREE.BoxGeometry(0.1, 4, length), wallMat, x, 2, midZ));
    root.add(mesh(new THREE.BoxGeometry(0.16, 0.12, length), trimMat, x - side * 0.04, 0.9, midZ));
    root.add(mesh(new THREE.BoxGeometry(0.16, 0.18, length), trimMat, x - side * 0.04, 3.9, midZ));
  }
  root.add(mesh(new THREE.BoxGeometry(HALL_HALF_WIDTH * 2, 4, 0.1), wallMat, 0, 2, HALL_FAR));
  root.add(mesh(new THREE.BoxGeometry(HALL_HALF_WIDTH * 2, 0.1, length), mat(0xfaf6ec), 0, 4, midZ));
}

function buildChandelier(root) {
  const g = new THREE.Group();
  const bulb = new THREE.MeshBasicMaterial({ color: 0xfff2c4 });
  const geo = new THREE.SphereGeometry(0.07, 6, 4);
  const ring = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ring.push([Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45]);
  }
  ring.push([0, 0.12, 0], [0, -0.12, 0], [0.22, 0.06, 0.1], [-0.22, 0.06, -0.1]);
  for (const [x, y, z] of ring) g.add(mesh(geo, bulb, x, y, z));
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), mat(0xd9bf7a), 0, 0.3, 0));
  const light = new THREE.PointLight(0xffe2a8, 28, 18, 1.6);
  light.position.set(0, -0.1, 0);
  g.add(light);
  g.position.set(0, 3.5, -2.5);
  root.add(g);
  const far = g.clone();
  far.position.set(0, 3.5, -12);
  root.add(far);
}

function birch(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 7), mat(0xf4f1ea), 0, 1.7, 0));
  const dark = mat(0x2a2623);
  for (const y of [0.6, 1.4, 2.2]) g.add(mesh(new THREE.CylinderGeometry(0.103, 0.103, 0.06, 7), dark, 0, y, 0));
  g.position.set(x, 0, z);
  return g;
}

function spruce(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 6), mat(0x5a3e28), 0, 0.2, 0));
  const green = mat(0x2f6b3f);
  [[0.55, 1.2, 0.5], [0.4, 1.0, 1.2], [0.28, 0.8, 1.8]].forEach(([r, h, y]) => {
    g.add(mesh(new THREE.ConeGeometry(r + 0.25, h, 7), green, 0, y + 0.4, 0));
  });
  g.position.set(x, 0, z);
  return g;
}

function berryBowl(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.18, 8), mat(0xf6f1e6), 0, 0.82, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), mat(0xf6f1e6), 0, 0.4, 0));
  const red = mat(0xb3202f);
  const geo = new THREE.SphereGeometry(0.08, 6, 4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(mesh(geo, red, Math.cos(a) * 0.15, 0.95, Math.sin(a) * 0.15));
  }
  g.position.set(x, 0, z);
  return g;
}

function tvCamera(x, z, faceX) {
  const g = new THREE.Group();
  const dark = mat(0x26282d);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 4), dark, Math.cos(a) * 0.15, 0.6, Math.sin(a) * 0.15);
    leg.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
    g.add(leg);
  }
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.26, 0.5), dark, 0, 1.4, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 8), mat(0x111214), 0, 1.4, 0.35).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.03, 5, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0.1, 1.56, -0.1));
  g.position.set(x, 0, z);
  g.rotation.y = faceX > 0 ? Math.PI / 2 : -Math.PI / 2;
  return g;
}

function buildDecor(root) {
  const inset = HALL_HALF_WIDTH - 0.5;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -1 - i * 5.5;
      root.add(birch(side * inset, z));
      root.add(spruce(side * inset, z - 2.7));
    }
    root.add(berryBowl(side * (inset - 0.2), -4));
    root.add(berryBowl(side * (inset - 0.2), -15));
    root.add(tvCamera(side * (inset - 0.9), -2.5 - (side > 0 ? 3 : 0), -side));
  }
}

export function createScene(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1e6cf);
  scene.fog = new THREE.Fog(0xf1e6cf, 14, 34);

  scene.add(new THREE.HemisphereLight(0xfff0d6, 0xb98a55, 1.3));
  const sun = new THREE.DirectionalLight(0xffe7bd, 0.8);
  sun.position.set(2, 5, 3);
  scene.add(sun);

  buildFloorAndWalls(scene);
  buildChandelier(scene);
  buildDecor(scene);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60);
  camera.position.set(0, EYE_HEIGHT, 0);
  camera.rotation.x = CAMERA_PITCH;
  scene.add(camera); // in the scene so camera-parented hands render

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();

  return { scene, camera, renderer, resize, render: () => renderer.render(scene, camera) };
}
