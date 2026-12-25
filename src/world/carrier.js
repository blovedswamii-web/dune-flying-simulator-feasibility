/* Vael: a stone ring that floats over Orrin, with a landing blade through its centre */
import * as THREE from 'three';
import { PI, abs, cos, hypot, max, min, sin, sqrt } from '../core/util.js';
import { U, scene } from '../core/renderer.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';
import { STRIP } from './runway.js';
import { wrap } from './terrain.js';

/* Local axes: a along the blade, c across it, y up from the deck. */
export const RING = { R: 440, y: 70, w: 92, d: 120, gap: 0.42 };
const E = STRIP.sea,
  stone = [0.115, 0.108, 0.104],
  pale = [0.2, 0.182, 0.165],
  glow = [2.6, 0.85, 0.16];
/* the hull under the blade: half width at a point along it and a depth below the deck */
const depthAt = (a) => {
  const t = min(1, abs(a) / (E.L / 2 + 60));
  return 26 + 300 * max(0, 1 - t * 1.25) ** 1.7;
};
const halfAt = (a, d) => {
  const t = min(1, abs(a) / (E.L / 2 + 60)),
    k = d / depthAt(a);
  return k >= 1
    ? 0
    : (E.W / 2 + 70 * (1 - t * t) * sin(min(1, k * 2.2 + 0.12) * PI * 0.62)) * sqrt(1 - k * k * 0.97);
};
const N = 18,
  stones = [...Array(N)].map((_, i) => ({
    a: ((i * 37) % 11) * 16 - 80,
    r: 610 + ((i * 53) % 17) * 13,
    p: (i / N) * 2 * PI,
    s: 9 + ((i * 29) % 13) * 2.4,
    c: 0,
    y: 0,
  }));
/* What the point touches, if anything */
export function hitCarrier(x, y, z) {
  const a = wrap(x - E.x),
    c = wrap(z - E.z),
    h = y - E.y;
  if (hypot(a, c) > 1100 || abs(h) > 950) return null;
  if (h < -1 && halfAt(a, -h) > abs(c) - 2 && abs(a) < E.L / 2 + 60 && -h < depthAt(a))
    return 'You hit the hull of Vael';
  const e = hypot(c, h - RING.y),
    th = Math.atan2(c, h - RING.y);
  if (abs(a) < RING.d / 2 + 4 && abs(e - RING.R) < RING.w / 2 + 6 && abs(th) > RING.gap - 0.02)
    return 'You hit the ring of Vael';
  if (hypot(a, c, h - RING.y - RING.R) < 74) return 'You hit the dark sphere';
  for (const s of stones)
    if (hypot(a - s.a, c - s.c, h - RING.y - s.y) < s.s * 1.15) return 'You hit a floating stone';
  return null;
}
let rocks;
const o3 = new THREE.Object3D();
export function carrierTick() {
  if (!rocks) return;
  const T = U.uTime.value;
  stones.forEach((s, i) => {
    const p = s.p + T * 0.012 * (i % 2 ? 1 : 0.7);
    s.c = sin(p) * s.r;
    s.y = cos(p) * s.r;
    o3.position.set(E.x + s.a, E.y + RING.y + s.y, E.z + s.c);
    o3.rotation.set(T * 0.03 + i, i * 2.1, T * 0.02);
    o3.scale.set(s.s * 0.8, s.s * 1.5, s.s * 0.9);
    o3.updateMatrix();
    rocks.setMatrixAt(i, o3.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;
}
const tri = (p) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
};
export function buildCarrier() {
  const L = [],
    h = E.L / 2,
    w = E.W / 2,
    quad = (p, a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d),
    slab = (x, y, z, l, t, b, c, ry = 0) => {
      const g = new THREE.BoxGeometry(l, t, b);
      g.rotateY(ry);
      g.translate(x, y, z);
      L.push(paint(g, ...c));
    };
  // hull: stepped terraces that narrow downward into a keel
  {
    const p = [],
      st = 26,
      n = 96;
    for (let i = 0; i < n; i++) {
      const a0 = -h - 58 + ((2 * h + 116) * i) / n,
        a1 = -h - 58 + ((2 * h + 116) * (i + 1)) / n;
      for (let k = 0; k < st; k++) {
        const f = k / st,
          g = (k + 1) / st;
        for (const q of [-1, 1]) {
          // each terrace: an upright face, then a ledge
          const m0 = max(halfAt(a0, f * depthAt(a0)), 0.5),
            m1 = max(halfAt(a1, f * depthAt(a1)), 0.5),
            n0 = max(halfAt(a0, g * depthAt(a0)), 0.5),
            n1 = max(halfAt(a1, g * depthAt(a1)), 0.5),
            y0 = -0.6 - f * depthAt(a0),
            y1 = -0.6 - f * depthAt(a1),
            z0 = -0.6 - g * depthAt(a0),
            z1 = -0.6 - g * depthAt(a1);
          quad(p, [a0, y0, q * m0], [a1, y1, q * m1], [a1, z1, q * m1], [a0, z0, q * m0]);
          quad(p, [a0, z0, q * m0], [a1, z1, q * m1], [a1, z1, q * n1], [a0, z0, q * n0]);
        }
      }
    }
    L.push(paint(tri(p), ...stone));
  }
  // deck: dark blade with lit grooves instead of painted lines, and pointed ends
  {
    const p = [];
    quad(p, [-h, 0, -w], [-h, 0, w], [h, 0, w], [h, 0, -w]);
    for (const q of [-1, 1]) p.push(q * h, 0, -w, q * h, 0, w, q * (h + 58), -0.5, 0);
    L.push(paint(tri(p), 0.075, 0.07, 0.068));
  }
  for (const q of [-1, 1]) {
    slab(0, 0.03, q * (w - 6), 2 * h - 8, 0.08, 0.7, glow);
    slab(0, 0.6, q * (w - 1.2), 2 * h, 1.2, 2.4, pale);
    // leaning fins along the edges, outside the landing area
    for (let k = -5; k <= 5; k++) {
      if (!k) continue;
      const a = k * 98,
        H = 90 + 70 * cos(k * 0.55),
        z = q * (w + 9),
        p = [],
        b = 34,
        t = 6,
        T = [a + k * 4, H, q * (w + 62)];
      const c = [
        [a - b, -14, z - t],
        [a + b, -14, z - t],
        [a + b, -14, z + t],
        [a - b, -14, z + t],
      ];
      c.forEach((v, i) => p.push(...v, ...c[(i + 1) % 4], ...T));
      L.push(paint(tri(p), ...(k % 2 ? stone : pale)));
    }
  }
  // circles of light mark where to touch down and where to hover, like ripples in the stone
  for (const [a, rs] of [
    [-h + 190, [10, 20, 30, 40]],
    [h - 190, [10, 20, 30, 40]],
    [0, [8, 16, 24, 32, 40]],
  ])
    rs.forEach((R, i) => {
      const g = new THREE.RingGeometry(R - 0.45, R + 0.45, 72, 1, i * 0.9, 5.2);
      g.rotateX(-PI / 2);
      g.translate(a, 0.06, 0);
      L.push(paint(g, ...glow));
    });
  // the ring: broken at the top, cut into blocks with deep joints, lit on the inside
  {
    const n = 72,
      { R, y, w: W, d: D, gap } = RING;
    for (let i = 0; i < n; i++) {
      const s = gap + ((2 * PI - 2 * gap) * i) / n,
        e = gap + ((2 * PI - 2 * gap) * (i + 0.975)) / n,
        big = i % 6 == 0,
        taper = min(1, 0.35 + min(i, n - 1 - i) * 0.09),
        ro = R + (W / 2) * taper + (big ? 7 : ((i * 7) % 5) * 0.8),
        ri = R - (W / 2) * taper,
        d = (D / 2) * taper + (big ? 5 : ((i * 11) % 4) * 0.8),
        P = (r, t, a) => [a, y + r * cos(t), r * sin(t)],
        p = [];
      const A = [P(ri, s, -d), P(ro, s, -d * 0.72), P(ro, s, d * 0.72), P(ri, s, d)],
        B = [P(ri, e, -d), P(ro, e, -d * 0.72), P(ro, e, d * 0.72), P(ri, e, d)];
      for (let k = 0; k < 4; k++) quad(p, A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]);
      quad(p, ...A);
      quad(p, ...B);
      L.push(paint(tri(p), ...(big ? pale : stone)));
      const g = [];
      quad(g, P(ri - 0.4, s, -1.1), P(ri - 0.4, e, -1.1), P(ri - 0.4, e, 1.1), P(ri - 0.4, s, 1.1));
      if (i % 3) L.push(paint(tri(g), ...glow));
    }
  }
  // needles that hang from the keel
  for (let k = -4; k <= 4; k++) {
    const g = new THREE.ConeGeometry(7 - abs(k) * 0.8, 150 - abs(k) * 20, 5);
    g.rotateX(PI);
    g.translate(k * 58, -depthAt(k * 58) - 28, (k % 2) * 16);
    L.push(paint(g, ...stone));
  }
  const m = objMat(0, 0, 1),
    body = inst(merge(L), m, [{ x: E.x, y: E.y, z: E.z, s: 1, a: 0 }]);
  const s = new THREE.SphereGeometry(70, 72, 48);
  const ball = inst(paint(s, 0.012, 0.012, 0.014), objMat(0), [
    { x: E.x, y: E.y + RING.y + RING.R, z: E.z, s: 1, a: 0 },
  ]);
  const r = new THREE.IcosahedronGeometry(1, 1),
    v = r.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const f = 0.82 + 0.3 * abs(sin(v.getX(i) * 5.1 + v.getY(i) * 3.7 + v.getZ(i) * 7.3));
    v.setXYZ(i, v.getX(i) * f, v.getY(i) * f, v.getZ(i) * f);
  }
  r.computeVertexNormals();
  rocks = inst(
    paint(r, ...stone),
    m,
    stones.map(() => ({ x: 0, y: 0, z: 0 })),
  );
  return [body, ball, rocks];
}
