/* Meridane, capital of Tevaar: build, view, sun shadow, collisions and street life */
import * as THREE from 'three';
import { cos, floor, hypot, rnd, sin } from '../core/util.js';
import { state } from '../core/state.js';
import { city, hAt, wrap } from './terrain.js';
import { R, U, cam, scene } from '../core/renderer.js';
import { C, M, boxes, box, chunks, finish, loose, stone, town } from './city/kit.js';
import { MAP, drawMap, gy, layRoads, roads } from './city/layout.js';
import * as A from './city/parts.js';

const G = 64,
  grid = new Map();
export let homes = 0;
/* Runs while the world is built, because runways and rocks must avoid the city */
export function cityPlan() {
  layRoads();
  A.pad(0, 0, 62, city.y + 1.7);
  A.citadel();
  A.stateQuarter();
  homes = A.houses();
  A.military();
  A.water();
  A.industry();
  A.transit();
  A.defences();
  A.outskirts();
  for (const b of boxes) {
    b.c = cos(b.a);
    b.s = sin(b.a);
    const r = hypot(b.w, b.d) + 2;
    for (let i = floor((b.x - r) / G); i <= floor((b.x + r) / G); i++)
      for (let j = floor((b.z - r) / G); j <= floor((b.z + r) / G); j++) {
        const k = i * 4096 + j;
        grid.has(k) ? grid.get(k).push(b) : grid.set(k, [b]);
      }
  }
}
export function cityHit(x, y, z, m = 1.5) {
  const X = wrap(x - city.x),
    Z = wrap(z - city.z);
  if (hypot(X, Z) > 6500) return;
  for (const b of grid.get(floor(X / G) * 4096 + floor(Z / G)) || []) {
    if (y > b.y1 || y < b.y0) continue;
    const dx = X - b.x,
      dz = Z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.w + m && Math.abs(dx * b.s + dz * b.c) < b.d + m)
      return 'You hit a building in Meridane';
  }
}
/* Highest roof under a point. Lintels and bridges above the aircraft do not count */
export function roofAt(x, z, y) {
  const X = wrap(x - city.x),
    Z = wrap(z - city.z);
  let h = -1e3;
  if (hypot(X, Z) > 6500) return h;
  for (const b of grid.get(floor(X / G) * 4096 + floor(Z / G)) || []) {
    if (b.y1 < h || b.y0 > y + 4) continue;
    const dx = X - b.x,
      dz = Z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.w + 12 && Math.abs(dx * b.s + dz * b.c) < b.d + 12) h = b.y1;
  }
  return h;
}
/* ---------- drawing ---------- */
const RES = 4096,
  HALF = 2150;
const sunCam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 9000),
  depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }),
  last = new THREE.Vector3(0, -2, 0);
let csRT, movers;
export function buildCity() {
  const map = new THREE.DataTexture(drawMap(boxes), MAP, MAP, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  U.uCm.value = map;
  finish();
  const t = new THREE.DepthTexture(RES, RES, THREE.UnsignedIntType);
  csRT = new THREE.WebGLRenderTarget(RES, RES, { depthTexture: t, depthBuffer: true });
  U.uCs.value = t;
  scene.add(town);
  life();
}
const fr = new THREE.Frustum(),
  pm = new THREE.Matrix4(),
  ball = new THREE.Sphere();
/* Which parts are seen, and the sun shadow when the sun has moved */
export function cityView() {
  const x = cam.position.x + wrap(city.x - cam.position.x),
    z = cam.position.z + wrap(city.z - cam.position.z),
    D = hypot(x - cam.position.x, z - cam.position.z);
  U.uCity.value.set(x, z, city.y, !state.sea && D < 15000 ? 1 : 0);
  if (state.sea) return;
  const s = U.uSun.value;
  if (U.uCity.value.w && s.angleTo(last) > 0.003) {
    last.copy(s);
    sunCam.position.set(0, city.y + 60, 0).addScaledVector(s, 4500);
    sunCam.up.set(0, Math.abs(s.y) > 0.98 ? 0 : 1, Math.abs(s.y) > 0.98 ? 1 : 0);
    sunCam.lookAt(0, city.y + 60, 0);
    sunCam.updateMatrixWorld();
    U.uCsM.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    chunks.forEach((c) => (c.visible = true));
    movers.forEach((c) => (c.visible = false));
    town.overrideMaterial = depthMat;
    R.setRenderTarget(csRT);
    R.clear();
    R.render(town, sunCam);
    town.overrideMaterial = null;
  }
  cam.updateMatrixWorld();
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const c of chunks) {
    ball.copy(c.geometry.boundingSphere);
    ball.center.x += x;
    ball.center.z += z;
    const d = ball.center.distanceTo(cam.position) - ball.radius;
    c.visible = d < (c.det ? 2600 : 26000) && fr.intersectsSphere(ball);
  }
  movers.forEach((c) => (c.visible = D < 5000));
}
/* ---------- street life: haulers on the roads, people near the pads and gates ---------- */
const cars = [],
  o3 = new THREE.Object3D();
function life() {
  const mat = stone(1),
    car = loose(() => {
      box(0, 0.7, 0, 4.2, 1.5, 0.8, C.steel, M.metal);
      box(2.7, 1.5, 0, 1.3, 1.4, 1.5, C.ochre, M.metal, { t: 0.8 });
      box(3.85, 1.9, 0, 0.2, 1.1, 0.7, C.dark, M.dark);
      box(-1.4, 1.5, 0, 2.6, 1.5, 1.9, C.brown, M.metal);
      for (const x of [-2.8, 0, 2.8]) box(x, 0, 0, 0.75, 1.7, 1.3, C.dark, M.metal);
      box(4.25, 1, 0, 0.1, 1.1, 0.25, C.lamp, M.lamp);
    }),
    man = loose(() => {
      box(0, 0, 0, 0.2, 0.26, 1.35, [0.2, 0.15, 0.11], M.cloth, { t: 0.7 });
      box(0, 1.35, 0, 0.14, 0.14, 0.32, [0.3, 0.22, 0.16], M.cloth);
    }),
    NC = 46,
    NM = 170,
    a = new THREE.InstancedMesh(car, mat, NC),
    b = new THREE.InstancedMesh(man, mat, NM);
  for (let i = 0; i < NC; i++) {
    const r = roads[i % 3 == 0 ? 0 : floor(rnd() * roads.length)],
      L = r.p.slice(1).reduce((s, p, k) => s + hypot(p[0] - r.p[k][0], p[1] - r.p[k][1]), 0);
    cars.push({ r, L, d: rnd() * L, v: (6 + rnd() * 7) * (rnd() < 0.5 ? -1 : 1) });
  }
  for (let i = 0; i < NM; i++) {
    const r = roads[floor(rnd() * roads.length)],
      k = floor(rnd() * (r.p.length - 1)),
      t = rnd(),
      p = r.p[k],
      e = r.p[k + 1],
      l = hypot(e[0] - p[0], e[1] - p[1]),
      s = (rnd() < 0.5 ? -1 : 1) * (r.w - 1 - rnd() * 3),
      x = p[0] + (e[0] - p[0]) * t - ((e[1] - p[1]) / l) * s,
      z = p[1] + (e[1] - p[1]) * t + ((e[0] - p[0]) / l) * s;
    o3.position.set(x, gy(x, z), z);
    o3.rotation.set(0, rnd() * 6, 0);
    o3.updateMatrix();
    b.setMatrixAt(i, o3.matrix);
  }
  movers = [a, b];
  for (const m of movers) {
    m.frustumCulled = false;
    town.add(m);
  }
}
export function cityTick(dt) {
  if (!movers || U.uCity.value.w < 0.5) return;
  if (hypot(wrap(cam.position.x - city.x), wrap(cam.position.z - city.z)) > 5000) return;
  cars.forEach((c, i) => {
    c.d += c.v * dt;
    if (c.d < 0 || c.d > c.L) {
      c.v = -c.v;
      c.d = Math.max(0, Math.min(c.L, c.d));
    }
    let d = c.d,
      k = 1,
      l;
    while (
      (l = hypot(c.r.p[k][0] - c.r.p[k - 1][0], c.r.p[k][1] - c.r.p[k - 1][1])) < d &&
      k < c.r.p.length - 1
    ) {
      d -= l;
      k++;
    }
    const [p, e] = [c.r.p[k - 1], c.r.p[k]],
      q = Math.sign(c.v),
      ux = (e[0] - p[0]) / l,
      uz = (e[1] - p[1]) / l,
      x = p[0] + ux * d - uz * q * 6,
      z = p[1] + uz * d + ux * q * 6;
    o3.position.set(x, hAt(city.x + x, city.z + z), z);
    o3.rotation.set(0, Math.atan2(-uz * q, ux * q), 0);
    o3.updateMatrix();
    movers[0].setMatrixAt(i, o3.matrix);
  });
  movers[0].instanceMatrix.needsUpdate = true;
}
/* Where dust rises: chimneys, roads and the lee of the wall */
export function dustSource() {
  const t = rnd();
  if (t < 0.35 && A.stacks.length) {
    const s = A.stacks[floor(rnd() * A.stacks.length)];
    return { x: s[0], y: s[1], z: s[2], up: 3.5, k: 9 };
  }
  if (t < 0.7) {
    const r = roads[floor(rnd() * roads.length)],
      k = floor(rnd() * (r.p.length - 1)),
      e = rnd(),
      x = r.p[k][0] + (r.p[k + 1][0] - r.p[k][0]) * e,
      z = r.p[k][1] + (r.p[k + 1][1] - r.p[k][1]) * e;
    return { x, y: gy(x, z) + 1.5, z, up: 1.3, k: 11 };
  }
  const a = (rnd() - 0.5) * 3.4,
    x = cos(a) * 1740,
    z = sin(a) * 1740;
  return { x, y: gy(x, z) + 3, z, up: 1.6, k: 17 };
}
