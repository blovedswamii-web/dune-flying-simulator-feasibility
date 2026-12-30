/* Building parts for the rig */
import * as THREE from 'three';
import { paint } from '../../core/meshes.js';

const up = new THREE.Vector3(0, 1, 0),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  q = new THREE.Quaternion();
export const box = (L, l, h, w, x, y, z, c, a = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(l, h, w);
  if (rz) g.rotateZ(rz);
  if (a) g.rotateY(a);
  g.translate(x, y, z);
  L.push(paint(g, ...c));
};
/* a pipe or beam between two points */
export const bar = (L, a, b, r, c, n = 6, r2 = r) => {
  A.set(...a);
  B.set(...b);
  const l = A.distanceTo(B),
    g = new THREE.CylinderGeometry(r2, r, l, n, 1, n < 7 && r < 1);
  g.applyQuaternion(q.setFromUnitVectors(up, B.clone().sub(A).normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  L.push(paint(g, ...c));
};
export const can = (L, r1, r2, h, x, y, z, c, n = 20) => {
  const g = new THREE.CylinderGeometry(r2, r1, h, n);
  g.translate(x, y + h / 2, z);
  L.push(paint(g, ...c));
};
export const ball = (L, r, x, y, z, c, sy = 1) => {
  const g = new THREE.SphereGeometry(r, 18, 12);
  g.scale(1, sy, 1);
  g.translate(x, y, z);
  L.push(paint(g, ...c));
};
/* a lying tank with round ends, along x (a = 0) or z */
export const tank = (L, r, l, x, y, z, c, a = 0) => {
  const g = new THREE.CapsuleGeometry(r, l, 6, 18);
  g.rotateZ(Math.PI / 2);
  if (a) g.rotateY(a);
  g.translate(x, y, z);
  L.push(paint(g, ...c));
};
/* handrail, 1.1 m high, with posts every 2.5 m */
export const rail = (L, x0, z0, x1, z1, y, c, step = 2.5) => {
  const l = Math.hypot(x1 - x0, z1 - z0),
    a = -Math.atan2(z1 - z0, x1 - x0),
    n = Math.max(1, Math.round(l / step));
  for (const h of [0.12, 0.6, 1.1])
    box(L, l, h < 0.2 ? 0.2 : 0.06, 0.06, (x0 + x1) / 2, y + h, (z0 + z1) / 2, c, a);
  for (let i = 0; i <= n; i++)
    box(L, 0.07, 1.1, 0.07, x0 + ((x1 - x0) * i) / n, y + 0.55, z0 + ((z1 - z0) * i) / n, c);
};
/* stairs in flights that turn, from y0 to y1, in a frame l long and w wide */
export const stairs = (L, x, z, y0, y1, l, w, c, a = 0, rise = 4) => {
  const n = Math.round((y1 - y0) / rise),
    h = (y1 - y0) / n,
    s = Math.sin(a),
    k = Math.cos(a),
    at = (u, v) => [x + u * k + v * s, z - u * s + v * k];
  for (let i = 0; i < n; i++) {
    const d = i % 2 ? -1 : 1,
      e = (d * w) / 4,
      y = y0 + i * h;
    for (let j = 0; j < 10; j++) {
      const [X, Z] = at(d * (-l / 2 + 1.5 + ((j + 0.5) * (l - 3)) / 10), e);
      box(L, (l - 3) / 10, 0.08, w / 2 - 0.2, X, y + ((j + 1) * h) / 10, Z, c, a);
    }
    for (const t of [-1, 1]) {
      const v = e + t * (w / 4 - 0.1),
        p = at(d * (-l / 2 + 1.5), v),
        r = at(d * (l / 2 - 1.5), v);
      bar(L, [p[0], y + 1.1, p[1]], [r[0], y + h + 1.1, r[1]], 0.05, c, 4);
      bar(L, [p[0], y, p[1]], [r[0], y + h, r[1]], 0.14, c, 4);
    }
    const [X, Z] = at((d * (l - 1.5)) / 2, 0);
    box(L, 1.5, 0.12, w, X, y + h, Z, c, a);
  }
  for (const u of [-l / 2, l / 2])
    for (const v of [-w / 2, w / 2]) {
      const [X, Z] = at(u, v);
      box(L, 0.22, y1 - y0 + 1.1, 0.22, X, (y0 + y1 + 1.1) / 2, Z, c, a);
    }
};
/* square lattice mast between two heights */
export const lattice = (L, x, z, y0, y1, w0, w1, n, r, c, legs = r * 1.8) => {
  const w = (t) => w0 + (w1 - w0) * t,
    P = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    p = (i, t) => [x + P[i % 4][0] * w(t), y0 + (y1 - y0) * t, z + P[i % 4][1] * w(t)];
  for (let i = 0; i < 4; i++) {
    bar(L, p(i, 0), p(i, 1), legs, c, 8);
    for (let k = 0; k < n; k++) {
      const a = k / n,
        b = (k + 1) / n;
      bar(L, p(i, a), p(i + 1, b), r, c, 5);
      bar(L, p(i + 1, a), p(i, b), r, c, 5);
      bar(L, p(i, b), p(i + 1, b), r * 1.1, c, 5);
    }
  }
};
/* lattice boom between two points */
export const boom = (L, a, b, w, n, r, c) => {
  const O = new THREE.Vector3(...a),
    d = new THREE.Vector3(...b).sub(O),
    s = new THREE.Vector3(d.z, 0, -d.x).normalize(),
    t = d.clone().cross(s).normalize(),
    at = (i, u) => {
      const k = w * (1 - 0.55 * u) * (u < 0.06 ? 0.4 + u * 10 : 1),
        e = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ][i % 4];
      return O.clone()
        .addScaledVector(d, u)
        .addScaledVector(s, e[0] * k)
        .addScaledVector(t, e[1] * k)
        .toArray();
    };
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < n; k++) {
      bar(L, at(i, k / n), at(i, (k + 1) / n), r * 1.7, c, 6);
      bar(L, at(i + (k % 2), k / n), at(i + 1 - (k % 2), (k + 1) / n), r, c, 4);
      bar(L, at(i, (k + 1) / n), at(i + 1, (k + 1) / n), r, c, 4);
    }
};
const FONT = {
  M: '1000111011101011000110001',
  O: '0111010001100011000101110',
  R: '1111010001111101001010001',
  W: '1000110001101011101110001',
  7: '1111100001000100010000100',
};
/* block letters. dir: 1 reads from the +z side, -1 from the -z side */
export const letters = (L, t, h, x, y, z, dir, c) => {
  const e = h / 5;
  [...t].forEach((ch, n) =>
    [...FONT[ch]].forEach((v, i) => {
      if (v == '1')
        box(
          L,
          e,
          e,
          0.5,
          x + dir * (n * 6 + (i % 5) - t.length * 3 + 1) * e,
          y - Math.floor(i / 5) * e,
          z,
          c,
        );
    }),
  );
};
