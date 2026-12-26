/* Vael: a natural stone that floats over Orrin, with a runway built in the valley across its top */
import * as THREE from 'three';
import { PI, abs, hypot, max, min, sin } from '../core/util.js';
import { U } from '../core/renderer.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';
import { STRIP, deckParts } from './runway.js';
import { makeStone, n3, stoneGeo, stoneMat } from './stone.js';
import { wrap } from './terrain.js';

/* Local axes: a along the runway, c across it, y up from the deck. The centre of the stone is below the deck. */
const E = STRIP.sea,
  CY = -170,
  AX = [1120, 420, 560, 640],
  dir = (x, y, z, h, k) => {
    const l = hypot(x, y, z);
    return [x / l, y / l, z / l, h, k];
  };
const big = makeStone(3, AX, 46, [
  dir(-0.5, 0.6, 0.72, 150, 26), // peaks beside the runway
  dir(0.55, 0.62, -0.66, 190, 30),
  dir(0.1, 0.5, 0.95, 60, 40),
  dir(-0.18, -1, 0.12, 330, 16), // roots that hang below
  dir(0.55, -1, -0.2, 210, 26),
  dir(-0.8, -0.8, -0.1, 170, 34),
]);
/* the valley: height of its floor and sides above the deck */
const side = (t, a, c) => {
  if (t <= 0) return 0;
  // broken ledges, steeper with height
  const h =
      t * 0.42 +
      (t * t) / 210 +
      min(t, 60) * 0.5 * n3(a / 75, 2, c / 75) +
      min(t, 40) * 0.3 * n3(a / 24, 6, c / 24),
    s = 24 + 9 * n3(a / 130, 9, c / 130),
    k = Math.floor(h / s),
    f = h / s - k;
  return max(0, s * (k + (f < 0.45 ? f * 0.4 : 0.18 + ((f - 0.45) / 0.55) * 0.82)));
};
const valley = (a, c) => {
  const yard = c > 0 ? 62 * Math.exp(-(((a - 20) / 210) ** 4)) : 0, // flat ground for the buildings
    w = 104 + 46 * n3(a / 210, c > 0 ? 3 : 8, 1) + 18 * n3(a / 60, c > 0 ? 5 : 2, 4) + yard;
  return (
    -1.3 +
    side(abs(c) - w, a, c) +
    (abs(c) > 54 ? 2.4 * n3(a / 26, 1, c / 26) - 1.6 : 0) * (yard > 40 && abs(c) < w ? 0.2 : 1) -
    max(0, abs(a) - 690) * 0.16
  );
};
export const inStone = (a, y, c) => {
  const h = y - CY,
    r = hypot(a, h, c) || 1;
  return r < 1500 && y < valley(a, c) && r < big(a / r, h / r, c / r);
};
/* small stones near the large one: a, y, c, size, height factor, shape */
const stones = [
  [-430, -150, 800, 118, 1.25, 0],
  [300, 40, 900, 74, 0.9, 1],
  [700, -260, 720, 92, 1.4, 2],
  [-840, 60, -720, 84, 1.1, 1],
  [150, -300, -840, 128, 1.2, 2],
  [600, 70, -830, 52, 1, 0],
  [-120, 150, 760, 34, 1.2, 2],
  [-1010, -330, 330, 58, 1.3, 1],
].map(([a, y, c, s, sy, k], i) => ({ a, y0: y, y, c, s, sy, k, i }));
/* buildings: a, c, half length, half width, height */
const TOWER = [20, 122, 6, 6, 38],
  HUTS = [-120, -72, 92, 140].map((a) => [a, 122, 17, 22, 17]);
/* What the point touches, if anything */
export function hitCarrier(x, y, z) {
  const a = wrap(x - E.x),
    c = wrap(z - E.z),
    h = y - E.y;
  if (hypot(a, c) > 1500 || abs(h) > 1100) return null;
  if (h < 45)
    for (const [ba, bc, l, w, t] of [TOWER, ...HUTS])
      if (h > -3 && h < t + 1 && abs(a - ba) < l + 3 && abs(c - bc) < w + 3)
        return 'You hit a building on Vael';
  if (inStone(a, h - 0.5, c)) return 'You hit the stone of Vael';
  for (const s of stones)
    if (hypot(a - s.a, (h - s.y) / s.sy, c - s.c) < s.s * 0.95) return 'You hit a floating stone';
  return null;
}
let rocks = [];
const o3 = new THREE.Object3D();
export function carrierTick() {
  const T = U.uTime.value;
  for (const s of stones) {
    if (!rocks[s.k]) return;
    s.y = s.y0 + 5 * sin(T * 0.09 + s.i * 2);
    o3.position.set(E.x + s.a, E.y + s.y, E.z + s.c);
    o3.rotation.set(0.05 * sin(T * 0.05 + s.i), s.i * 2.1 + T * 0.004, 0.05 * sin(T * 0.04 + s.i * 3));
    o3.scale.set(s.s, s.s * s.sy, s.s);
    o3.updateMatrix();
    rocks[s.k].setMatrixAt(s.n, o3.matrix);
  }
  for (const r of rocks) r.instanceMatrix.needsUpdate = true;
}
export function buildCarrier() {
  const rock = stoneMat(),
    g = stoneGeo(big, AX, 150, (a, c) => valley(a, c) - CY),
    body = inst(g, rock, [{ x: E.x, y: E.y + CY, z: E.z, s: 1 }]);
  rocks = [0, 1, 2].map((k) => {
    const L = stones.filter((s) => s.k == k),
      ax = [1.3, 0.95, 1.3, 1.05];
    L.forEach((s, n) => (s.n = n));
    return inst(
      stoneGeo(makeStone(k * 5 + 11, ax, 0.13, [], 17, 0.42), ax, 48),
      rock,
      L.map(() => ({ x: 0, y: 0, z: 0 })),
    );
  });
  // the runway: concrete on the bare stone
  const L = deckParts(E, 9),
    h = E.L / 2,
    white = [0.82, 0.82, 0.78],
    conc = [0.3, 0.295, 0.28],
    dark = [0.05, 0.055, 0.06],
    amber = [4.4, 2.2, 0.6],
    box = (l, t, w, x, y, z, c) => {
      const b = new THREE.BoxGeometry(l, t, w);
      b.translate(x, y, z);
      L.push(paint(b, ...c));
    };
  for (const a of [-h + 190, 0, h - 190]) {
    const r = new THREE.RingGeometry(19, 20.2, 64);
    r.rotateX(-PI / 2);
    r.translate(a, 0.04, 0);
    L.push(paint(r, ...white));
  }
  // yard, taxiway, shelters, tower and fuel tanks
  box(330, 6, 62, 15, -3.1, 109, [0.19, 0.19, 0.185]);
  for (const a of [-60, 90]) box(26, 6, 34, a, -3.05, 63, [0.17, 0.17, 0.17]);
  for (const [a, c, l, w, t] of HUTS) {
    const s = new THREE.CylinderGeometry(l, l, w * 2, 28, 1, false, -PI / 2, PI);
    s.rotateX(-PI / 2);
    s.scale(1, t / l, 1);
    s.translate(a, 0, c);
    L.push(paint(s, ...conc));
    box(l * 1.45, t * 0.68, 0.6, a, t * 0.34, c - w - 0.1, dark);
    box(l * 1.45, 0.5, 0.8, a, t * 0.7, c - w - 0.3, amber);
  }
  {
    const [a, c, l, , t] = TOWER;
    box(l * 1.5, t - 8, l * 1.5, a, (t - 8) / 2, c, conc);
    const q = new THREE.CylinderGeometry(8, 5.6, 5.5, 8);
    q.translate(a, t - 5.4, c);
    L.push(paint(q, ...dark));
    const k = new THREE.CylinderGeometry(8.6, 8.6, 1, 8);
    k.translate(a, t - 2.2, c);
    L.push(paint(k, ...conc));
    box(0.35, 11, 0.35, a, t + 3, c, conc);
    box(0.9, 0.9, 0.9, a, t + 8.6, c, [6, 0.5, 0.3]);
  }
  for (let i = 0; i < 9; i++) box(1, 0.6, 1, -145 + i * 40, 0.3, 80, amber);
  const deck = inst(merge(L), objMat(0), [{ x: E.x, y: E.y, z: E.z, s: 1, a: 0 }]);
  // draw these first: the water behind them is then skipped
  for (const m of [body, deck, ...rocks]) m.renderOrder = -5;
  return [body, deck, ...rocks];
}
