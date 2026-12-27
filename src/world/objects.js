/* Arches, masts, station, towns and groves */
import * as THREE from 'three';
import { PI, V3, abs, cos, floor, hypot, lerp, rnd, sin, sqrt } from '../core/util.js';
import { CELL, P, ROCK, arches, at, groves, hAt, masts, solids, station } from './terrain.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';
import { buildCity } from './city.js';
import { buildDredge } from './dredge.js';

const lump = (x, y, z, k) =>
  sin(x * k + 1.3 * sin(y * k * 1.7)) * cos(z * k * 1.2 + y * k) +
  0.5 * sin(x * k * 2.3 + z * k * 2.9 + 1) * cos(y * k * 2.6);
export function buildObjects() {
  const rocky = objMat(1),
    plain = objMat(0);
  class Arc extends THREE.Curve {
    getPoint(t, o = V3()) {
      const a = PI * (1 - t);
      return o.set(cos(a) * 78, sin(a) * 102 - 4 + 4 * sin(t * 9), 6 * sin(t * 5));
    }
  }
  const ag = new THREE.TubeGeometry(new Arc(), 90, 1, 26),
    ap = ag.attributes.position,
    c0 = V3(),
    v = V3(),
    crv = new Arc();
  for (let i = 0; i < ap.count; i++) {
    const t = floor(i / 27) / 90;
    crv.getPointAt(t, c0);
    v.fromBufferAttribute(ap, i).sub(c0);
    const e = abs(t - 0.5) * 2,
      r = lerp(9, 21, e * e) + lump(c0.x + v.x * 14, c0.y + v.y * 14, c0.z + v.z * 14, 0.075) * 3.4;
    v.multiplyScalar(r);
    v.y *= 1.15;
    v.add(c0);
    ap.setXYZ(i, v.x, v.y, v.z);
  }
  ag.computeVertexNormals();
  paint(ag, 0.3, 0.2, 0.2);
  inst(ag, rocky, arches);
  const bg = new THREE.IcosahedronGeometry(1, 3),
    bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    v.fromBufferAttribute(bp, i);
    v.multiplyScalar(1 + 0.24 * lump(v.x, v.y, v.z, 2.1));
    v.y *= 0.72;
    bp.setXYZ(i, v.x, v.y, v.z);
  }
  bg.computeVertexNormals();
  paint(bg, 0.3, 0.2, 0.2);
  const B = [];
  for (let n = 0; n < 400000 && B.length < 4200; n++) {
    const x = rnd() * P,
      z = rnd() * P,
      r = at(ROCK, (x / CELL) | 0, (z / CELL) | 0);
    let nr = r;
    if (r < 0.02) {
      const a = rnd() * 6.3;
      nr = at(ROCK, ((x + cos(a) * 90) / CELL) | 0, ((z + sin(a) * 90) / CELL) | 0) > 0.1 ? 0.1 : 0;
    }
    if (nr < 0.03 || nr > 0.3) continue;
    // rock falls lie in groups, not in a line along the foot of the cliff
    if ((sin(floor(x / 260) * 12.9 + floor(z / 260) * 78.2) * 43758.5) % 1 < 0.45) continue;
    const h = hAt(x, z);
    if (h < 1) continue;
    const s = 1 + rnd() ** 5 * 15;
    B.push({ x, z, y: h + s * 0.1, s, a: rnd() * 6, rx: rnd() * 0.6, rz: rnd() * 0.6 });
  }
  inst(bg, rocky, B);
  const C = (r1, r2, h, x, y, z, col, n = 10) => {
      const g = new THREE.CylinderGeometry(r1, r2, h, n);
      g.translate(x, y + h / 2, z);
      return paint(g, ...col);
    },
    bone = [0.72, 0.68, 0.6],
    teal = [0.05, 0.27, 0.28],
    dk = [0.09, 0.08, 0.08];
  const M = [
    C(0.35, 1.1, 58, 0, -2, 0, bone),
    C(3.2, 4.4, 3, 0, -2, 0, dk, 8),
    C(1.6, 1.6, 0.5, 0, 40, 0, teal),
    C(1.3, 1.3, 0.5, 0, 48, 0, teal),
    C(0.7, 0.7, 1.6, 0, 56, 0, [1.5, 9, 8]),
  ];
  for (let a = 0; a < 3; a++) {
    const g = new THREE.BoxGeometry(7, 1.6, 0.12);
    g.translate(5.5, 33, 0);
    g.rotateY(a * 2.094);
    M.push(paint(g, ...teal));
    const s = new THREE.CylinderGeometry(0.06, 0.06, 46, 4);
    s.rotateZ(0.62);
    s.translate(13.2, 18, 0);
    s.rotateY(a * 2.094 + 1);
    M.push(paint(s, ...dk));
  }
  inst(merge(M), plain, masts);
  buildCity();
  buildDredge();
  let sd = 11;
  const q = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  // glass groves: fused, branching spires left by lightning
  const sp = [],
    br = (x, y, z, dx, dz, h, r0, lv) => {
      const g = new THREE.CylinderGeometry(r0 * 0.12, r0, h, 6, 7),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / h + 0.5;
        p.setXYZ(
          i,
          p.getX(i) + dx * t * t * h + sin(t * 9 + x * 3 + h) * r0 * 0.55,
          p.getY(i) + h / 2,
          p.getZ(i) + dz * t * t * h + cos(t * 8 + z * 3 + h) * r0 * 0.55,
        );
      }
      g.computeVertexNormals();
      g.translate(x, y, z);
      sp.push(paint(g, 0.045, 0.075, 0.062));
      const X = x + dx * h,
        Z = z + dz * h;
      const e = new THREE.SphereGeometry(r0 * 0.2, 5, 4);
      e.translate(X + sin(9 + x * 3 + h) * r0 * 0.55, y + h, Z + cos(8 + z * 3 + h) * r0 * 0.55);
      sp.push(paint(e, 1.5, 1.9, 1.7));
      if (lv)
        for (let k = 0; k < 3; k++) {
          const t = 0.35 + k * 0.17,
            a = q() * 6.3;
          br(
            x + dx * t * t * h,
            y + h * t,
            z + dz * t * t * h,
            cos(a) * 0.75,
            sin(a) * 0.75,
            h * (0.42 - k * 0.07),
            r0 * (1 - t) * 0.75,
            0,
          );
        }
    };
  br(0, -3, 0, 0.12, 0.06, 46, 2.4, 1);
  const spG = merge(sp),
    L = [];
  for (const g of groves) {
    const n = 7 + ((rnd() * 9) | 0);
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + rnd(),
        R = k ? 18 + sqrt(k) * 30 * (0.7 + rnd() * 0.6) : 0,
        x = g.x + cos(a) * R,
        z = g.z + sin(a) * R,
        y = hAt(x, z),
        sc = k ? 0.35 + rnd() * 0.85 : 1.7;
      L.push({ x, z, y, s: sc, a: rnd() * 6, rx: (rnd() - 0.5) * 0.25, rz: (rnd() - 0.5) * 0.25 });
      solids.push({ x, z, y: y + 44 * sc, r: 2.2 * sc + 1.5, m: 'You hit a glass spire' });
    }
    g.y = hAt(g.x, g.z);
  }
  inst(spG, plain, L);
  const S = [
    C(34, 37, 3, 0, -1.4, 0, [0.42, 0.36, 0.31], 48),
    C(27, 27, 0.12, 0, 1.6, 0, [0.16, 0.14, 0.13], 48),
  ];
  const rg = new THREE.RingGeometry(19, 20.4, 64);
  rg.rotateX(-PI / 2);
  rg.translate(0, 1.78, 0);
  S.push(paint(rg, 0.8, 0.76, 0.66));
  for (const w of [-1, 1]) {
    const g = new THREE.BoxGeometry(1.3, 0.05, 13);
    g.rotateY(w * 0.45);
    g.translate(w * 3, 1.78, 0);
    S.push(paint(g, 0.8, 0.76, 0.66));
  }
  for (let a = 0; a < 12; a++)
    S.push(
      C(0.35, 0.45, 1, cos((a * PI) / 6) * 31, 1.5, sin((a * PI) / 6) * 31, a % 3 ? dk : [8, 4, 1.6], 6),
    );
  [
    [64, 10, 15],
    [84, -16, 10],
    [70, 40, 11],
    [98, 16, 18],
    [60, -38, 8],
  ].forEach(([x, z, r]) => {
    const g = new THREE.SphereGeometry(r, 36, 14, 0, 2 * PI, 0, PI / 2);
    g.scale(1, 0.72, 1);
    g.translate(x, 1.4, z);
    S.push(
      paint(g, ...bone),
      C(r * 1.03, r * 1.08, 3.4, x, -1.4, z, teal, 36),
      C(r * 0.22, r * 0.28, r * 0.22, x, r * 0.7 + 1, z, dk, 16),
    );
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      const w = new THREE.BoxGeometry(1.4, 1, 0.4);
      w.translate(0, 3.4, r * 0.965);
      w.rotateY(a);
      w.translate(x, 0, z);
      S.push(paint(w, 3.2, 2.1, 1.4));
    }
  });
  inst(merge(S), plain, [station]);
}
