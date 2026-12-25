/* Runways: a strip on the flattest ground in the desert, and a sea deck on Orrin */
import * as THREE from 'three';
import { PI, abs, cos, floor, hypot, max, min, sin } from '../core/util.js';
import { S, state } from '../core/state.js';
import { CELL, ROCK, arches, at, city, hAt, masts, solids, station, towns, groves, wrap } from './terrain.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';

/* dx, dz: direction of the centre line; L, W: length and width in metres */
export const STRIP = {
  desert: { x: 0, z: 0, y: 0, dx: 1, dz: 0, L: 1250, W: 54, n: 'Runway' },
  sea: { x: 0, z: 0, y: 64, dx: 1, dz: 0, L: 1250, W: 78, n: 'Halden Deck' },
};
export const strip = () => (state.sea ? STRIP.sea : STRIP.desert);
export const onStrip = (x, z, m = 0) => {
  const s = strip(),
    X = wrap(x - s.x),
    Z = wrap(z - s.z);
  return abs(X * s.dx + Z * s.dz) < s.L / 2 + m && abs(X * s.dz - Z * s.dx) < s.W / 2 + m;
};
export function findRunway(avoid) {
  const s = STRIP.desert,
    keep = [...solids, ...arches, ...masts, ...towns, ...groves];
  let best = 1e9;
  for (let i = 0; i < 4096; i++) {
    const x = (i % 64) * 256,
      z = floor(i / 64) * 256,
      far = hypot(wrap(x - station.x), wrap(z - station.z));
    if (far < 800 || far > 10500 || hypot(wrap(x - city.x), wrap(z - city.z)) < 2200) continue;
    if (avoid.some((d) => hypot(wrap(x - d.x), wrap(z - d.z)) < 1100)) continue;
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 8,
        c = cos(a),
        d = -sin(a);
      let lo = 1e9,
        hi = -1e9,
        bad = 0;
      for (let t = -13; t <= 13 && hi - lo < best; t++)
        for (const w of [-40, 0, 40]) {
          const X = x + c * t * 50 - d * w,
            Z = z + d * t * 50 + c * w,
            h = max(hAt(X, Z), 0);
          lo = min(lo, h);
          hi = max(hi, h);
          if (at(ROCK, floor(X / CELL), floor(Z / CELL)) > 0.05) bad = 1;
        }
      if (bad) continue;
      let cost = hi - lo + far * 0.0004;
      for (const e of [-1, 1])
        for (let t = 800; t < 3400; t += 100)
          cost += max(0, hAt(x + c * e * t, z + d * e * t) - hi - (t - 525) * 0.035) * 0.12;
      if (cost >= best) continue;
      if (
        keep.some((o) => {
          const X = wrap(o.x - x),
            Z = wrap(o.z - z);
          return abs(X * d - Z * c) < 130 && abs(X * c + Z * d) < 1900;
        })
      )
        continue;
      best = cost;
      Object.assign(s, { x, z, dx: c, dz: d, a, y: hi + 0.7, drop: hi - lo + 4 });
    }
  }
}
const box = (L, w, h, l, x, y, z, c) => {
  const g = new THREE.BoxGeometry(l, h, w);
  g.translate(x, y, z);
  L.push(paint(g, ...c));
};
function deckParts(s, depth) {
  const L = [],
    h = s.L / 2,
    w = s.W,
    white = [0.82, 0.82, 0.78];
  box(L, w, depth, s.L, 0, -depth / 2, 0, [0.15, 0.15, 0.155]);
  for (let x = -h + 130; x < h - 130; x += 46) box(L, 0.9, 0.05, 28, x, 0.02, 0, white);
  for (const q of [-1, 1]) {
    box(L, 0.9, 0.05, s.L - 20, 0, 0.02, q * (w / 2 - 5), white);
    for (let k = 0; k < 8; k++) box(L, 1.7, 0.05, 32, q * (h - 26), 0.02, (k - 3.5) * 4.6, white);
    for (const e of [-1, 1]) box(L, 7, 0.05, 46, q * (h - 290), 0.02, e * 9, white);
    for (let x = -h + 5; x <= h - 5; x += 45) box(L, 0.5, 0.35, 0.5, x, 0.2, q * (w / 2 - 2), [5, 4.2, 2.8]);
    for (let z = -w / 2 + 3; z < w / 2; z += 5) box(L, 0.6, 0.35, 0.6, q * (h - 1.5), 0.2, z, [1.2, 6, 2.4]);
  }
  return L;
}
export function buildRunways() {
  const plain = objMat(0),
    d = STRIP.desert,
    e = STRIP.sea;
  const g = merge(deckParts(d, d.drop || 6));
  g.rotateY(d.a || 0);
  const a = inst(g, plain, [{ x: d.x, y: d.y, z: d.z, s: 1, a: 0 }]);
  Object.assign(e, { x: station.x, z: station.z });
  const L = deckParts(e, 5),
    steel = [0.2, 0.22, 0.24],
    rust = [0.3, 0.17, 0.1];
  for (let x = -550; x <= 550; x += 100)
    for (const q of [-1, 1]) {
      const c = new THREE.CylinderGeometry(3.4, 4.6, 120, 14);
      c.translate(x, -64, q * 27);
      L.push(paint(c, ...(x % 200 ? steel : rust)));
      const b = new THREE.CylinderGeometry(1, 1, 76, 8);
      b.rotateX(0.8 * q);
      b.translate(x, -32, 0);
      L.push(paint(b, ...steel));
    }
  // control tower and shelters, outside the landing area
  box(L, 46, 5, 190, 60, -2.5, -60, [0.2, 0.2, 0.21]);
  for (const x of [-10, 45, 100]) {
    const c = new THREE.CylinderGeometry(15, 15, 40, 24, 1, false, 0, PI);
    c.rotateZ(PI / 2);
    c.rotateX(PI);
    c.translate(x, 0, -62);
    c.rotateX(0);
    L.push(paint(c, 0.42, 0.45, 0.46));
  }
  const t = new THREE.CylinderGeometry(4, 6, 42, 8);
  t.translate(140, 21, -62);
  L.push(paint(t, 0.4, 0.42, 0.43));
  const v = new THREE.CylinderGeometry(9.5, 6.5, 6, 8);
  v.translate(140, 45, -62);
  L.push(paint(v, 0.05, 0.08, 0.09));
  const r = new THREE.CylinderGeometry(7, 10, 2, 8);
  r.translate(140, 49, -62);
  L.push(paint(r, 0.7, 0.32, 0.12));
  box(L, 0.5, 18, 0.5, 140, 58, -62, [3, 0.5, 0.3]);
  const b = inst(merge(L), plain, [{ x: e.x, y: e.y, z: e.z, s: 1, a: 0 }]);
  return [a, b];
}
