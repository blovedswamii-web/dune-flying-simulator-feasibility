/* Arches, masts, station, towns and groves */
import * as THREE from 'three';
import { PI, V3, abs, cos, floor, hypot, lerp, rnd, sin, sqrt } from '../core/util.js';
import { CELL, P, ROCK, arches, at, groves, hAt, masts, solids, station, towns } from './terrain.js';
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
  for (let n = 0; n < 200000 && B.length < 2600; n++) {
    const x = rnd() * P,
      z = rnd() * P,
      r = at(ROCK, (x / CELL) | 0, (z / CELL) | 0);
    let nr = r;
    if (r < 0.02) {
      const a = rnd() * 6.3;
      nr = at(ROCK, ((x + cos(a) * 90) / CELL) | 0, ((z + sin(a) * 90) / CELL) | 0) > 0.1 ? 0.1 : 0;
    }
    if (nr < 0.03 || nr > 0.3) continue;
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
  buildCity(plain, C, { teal, dk, bone });
  buildDredge(plain, C, { teal, dk, bone });
  // town: tall slotted wind towers around half-buried cistern domes, joined by curved walls
  const och = [0.56, 0.4, 0.27],
    pale = [0.7, 0.6, 0.47],
    T = [],
    tw0 = [];
  let sd = 11;
  const q = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const box = (w, h, d, x, y, z, a, col) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(a);
    g.translate(x, y + h / 2, z);
    T.push(paint(g, ...col));
  };
  for (let k = 0; k < 34; k++) {
    const a = k * 2.4 + q(),
      R = 14 + sqrt(k / 34) * 125,
      x = cos(a) * R,
      z = sin(a) * R,
      h = (16 + q() * 30) * (1.25 - R / 190) + (k < 3 ? 26 : 0),
      w = 4.5 + q() * 4,
      rot = q() * PI;
    if (tw0.some((t) => hypot(t.x - x, t.z - z) < t.w + w + 3)) continue;
    tw0.push({ x, z, w, h: h + 6 });
    const g = new THREE.CylinderGeometry(w * 0.62, w, h, 6);
    g.translate(x, h / 2 - 2, z);
    T.push(paint(g, ...(q() < 0.5 ? och : pale)));
    for (let j = 0; j < 4; j++) {
      const b = rot + (j * PI) / 2;
      box(w * 0.16, h * 0.34, w * 0.55, x + cos(b) * w * 0.62, h * 0.6, z - sin(b) * w * 0.62, b, dk);
    }
    const cap = new THREE.CylinderGeometry(w * 0.86, w * 0.66, 1.6, 6);
    cap.translate(x, h - 1.4, z);
    T.push(paint(cap, ...teal));
    if (k % 2) {
      const f = new THREE.CylinderGeometry(w * 1.0, w * 0.1, 4.2, 3, 1, true);
      f.rotateY(rot);
      f.translate(x, h + 1.6, z);
      T.push(paint(f, ...pale));
    }
    for (let j = 0; j < 5; j++) {
      const b = q() * 6.3,
        y = 2 + q() * h * 0.5,
        rr = lerp(w, w * 0.62, y / h) * 0.93;
      box(0.35, 1.1, 0.8, x + cos(b) * rr, y, z - sin(b) * rr, b, q() < 0.7 ? [2.9, 1.95, 1.3] : dk);
    }
    T.push(C(0.12, 0.12, 7 + q() * 6, x, h, z, dk, 4));
  }
  for (let k = 0; k < 11; k++) {
    const a = k * 0.571 + 0.3,
      R = 62 + (k % 3) * 30,
      rr = 9 + q() * 9,
      x = cos(a) * R,
      z = sin(a) * R;
    if (tw0.some((t) => hypot(t.x - x, t.z - z) < t.w + rr)) continue;
    const g = new THREE.SphereGeometry(rr, 28, 10, 0, 2 * PI, 0, PI / 2);
    g.scale(1, 0.55, 1);
    g.translate(x, -0.5, z);
    T.push(paint(g, ...pale), C(rr * 1.02, rr * 1.06, 2.2, x, -0.6, z, teal, 28));
  }
  for (const R of [52, 98, 146])
    for (let k = 0; k < 40; k++) {
      if ((k * 7 + R) % 11 < 3) continue;
      const a = (k * PI) / 20;
      box(R * 0.16, R > 120 ? 7 : 3.5, 1.6, cos(a) * R, -1, sin(a) * R, PI / 2 - a, och);
    }
  inst(merge(T), plain, towns);
  for (const t of towns)
    for (const b of tw0) {
      const c = cos(t.a),
        s = sin(t.a);
      solids.push({
        x: t.x + b.x * c + b.z * s,
        z: t.z - b.x * s + b.z * c,
        y: t.y + b.h,
        r: b.w + 1.5,
        m: 'You hit a wind tower',
      });
    }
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
