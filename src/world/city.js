/* Geometry of Meridane */
import * as THREE from 'three';
import { PI, V3, abs, cos, hypot, lerp, max, min, sin } from '../core/util.js';
import { WIND } from '../core/state.js';
import { city, plan } from './terrain.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';

export function buildCity(plain, C, { dk }) {
  const G = [],
    umb = [0.34, 0.215, 0.14],
    och = [0.45, 0.3, 0.19],
    lime = [0.66, 0.54, 0.41],
    drk = [0.045, 0.032, 0.026],
    win = [2.5, 1.75, 1.25],
    cloth = [
      [0.34, 0.07, 0.04],
      [0.06, 0.09, 0.17],
      [0.5, 0.27, 0.08],
    ];
  let sd = 5;
  const q = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const put = (g, col) => {
      G.push(paint(g, ...col));
      return g;
    },
    cyl = (a, b, h, x, y, z, col, n = 14) => G.push(C(a, b, h, x, y, z, col, n)),
    flat = (g) => {
      g = g.toNonIndexed();
      g.computeVertexNormals();
      return g;
    };
  // battered block: half sizes at the base and the top; sl tilts the roof
  const tb = (x0, z0, x1, z1, h, x = 0, y = 0, z = 0, sl = 0) => {
    const g = new THREE.BoxGeometry(2, h, 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) > 0,
        X = p.getX(i),
        Z = p.getZ(i);
      p.setXYZ(i, x + X * (t ? x1 : x0), y + (t ? h + sl * X : 0), z + Z * (t ? z1 : z0));
    }
    return flat(g);
  };
  for (const b of plan) {
    const { x, z, w, h } = b;
    if (b.ty == 9) continue;
    const col = umb.map((v, i) => lerp(v, och[i], b.c)),
      sk = b.ty == 3 ? (-w * 0.2) / h : 0,
      P = (g, c) => {
        if (sk) {
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + sk * max(p.getY(i), 0));
          g.computeVertexNormals();
        }
        g.rotateY(b.a);
        g.translate(x, 0, z);
        put(g, c);
      };
    if (b.ty < 4) {
      const L = hypot(WIND.x, WIND.z),
        g = new THREE.SphereGeometry(1, 14, 6, 0, 2 * PI, 0, PI / 2),
        k = w * (b.ty == 1 ? 0.5 : 0.62);
      g.scale(w * (0.5 + b.c * 0.35), w * (0.16 + b.c * 0.16), w * 0.78);
      g.rotateY(Math.atan2(WIND.z, -WIND.x));
      g.translate(x - (WIND.x / L) * k, -0.4, z - (WIND.z / L) * k);
      put(g, [0.56, 0.36, 0.23]);
    } // sand drift on the windward side
    if (b.ty == 5) {
      // walled garden: trees and a shade frame hidden behind thick walls
      const e = w * 0.7;
      for (const u of [-1, 1]) {
        P(tb(1.7, e, 1.1, e, h + 2, u * e, -2), col);
        P(tb(e, 1.7, e, 1.1, h + 2, 0, -2, u * e), col);
        P(tb(1.4, e + 1, 1.4, e + 1, 0.7, u * e, h), lime);
        P(tb(e + 1, 1.4, e + 1, 1.4, 0.7, 0, h, u * e), lime);
      }
      P(tb(e, e, e, e, 0.3, 0, 0), [0.16, 0.12, 0.07]);
      for (let k = 0; k < 13; k++) {
        const u = (q() - 0.5) * 1.6 * e,
          v = (q() - 0.5) * 1.6 * e,
          H = 5 + q() * 6.5,
          R = 2.3 + q() * 2.2;
        P(tb(0.3, 0.3, 0.16, 0.16, H, u, 0, v), [0.16, 0.1, 0.06]);
        for (let j = 0; j < 6; j++) {
          const g = new THREE.IcosahedronGeometry(R * (0.42 + q() * 0.26), 1),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const m = 1 + 0.24 * sin(p.getX(i) * 5.1 + j) * cos(p.getZ(i) * 4.3 + p.getY(i) * 3.7);
            p.setXYZ(i, p.getX(i) * m, p.getY(i) * m * 0.82, p.getZ(i) * m);
          }
          g.computeVertexNormals();
          const t = j * 1.05 + q();
          g.translate(
            u + (j ? cos(t) * R * 0.55 : 0),
            H + (j ? q() * 0.35 : 0.5) * R,
            v + (j ? sin(t) * R * 0.55 : 0),
          );
          P(g, [0.075 + q() * 0.03, 0.12 + q() * 0.045, 0.045]);
        }
      }
      for (let k = -3; k <= 3; k++) P(tb(0.28, e, 0.28, e, 0.5, k * e * 0.12 - e * 0.5, h + 0.8), umb);
      P(tb(e * 0.16, e * 0.16, e * 0.1, e * 0.1, h * 2.1, e * 0.62, -1, e * 0.62), lime);
      continue;
    }
    if (b.ty == 0) {
      // wind-catcher tower: battered shaft, slotted head
      const s = w * 0.68,
        t = s * 0.74,
        H = h * 0.8;
      P(tb(s, s, t, t, H + 3, 0, -3), col);
      for (const v of [0, 1])
        for (const o of [-0.42, 0, 0.42]) {
          const A = [
              s + (o ? 0.9 : 0.12),
              s * (o ? 0.07 : 0.13),
              t + (o ? 0.9 : 0.12),
              t * (o ? 0.07 : 0.13),
            ],
            y0 = h * 0.1,
            L = H - y0;
          P(
            v
              ? tb(A[0], A[1], A[2], A[3], L, 0, y0, o * s * 0.8)
              : tb(A[1], A[0], A[3], A[2], L, o * s * 0.8, y0, 0),
            o ? col : drk,
          );
        }
      P(tb(t * 1.12, t * 1.12, t * 1.12, t * 1.12, 2, 0, H), lime);
      P(tb(t * 0.72, t * 0.72, t * 0.72, t * 0.72, h * 0.17, 0, H + 2), drk);
      for (let k = -2; k <= 2; k++) {
        P(tb(t * 0.07, t * 1.02, t * 0.07, t * 1.02, h * 0.17, k * t * 0.46, H + 2), col);
        P(tb(t * 1.02, t * 0.07, t * 1.02, t * 0.07, h * 0.17, 0, H + 2, k * t * 0.46), col);
      }
      P(tb(t * 1.12, t * 1.12, t * 1.04, t * 1.04, 3, 0, H + 2 + h * 0.17), lime);
      if (q() < 0.12) P(tb(s + 0.2, 0.5, s * 0.97 + 0.2, 0.5, 2.4, 0, h * 0.07), win);
    } else if (b.ty == 1) {
      // tower houses that share walls, lime on the upper floors
      const n = 2 + ((b.c * 2.9) | 0);
      for (let k = 0; k < n; k++) {
        const hx = w * (0.62 - 0.07 * k),
          hz = ((w * 0.62) / n) * 1.12,
          oz = ((k - (n - 1) / 2) * w * 1.24) / n,
          H = h * (k == ((b.c * 7) | 0) % n ? 1 : 0.55 + q() * 0.35),
          kv = 0.84 + q() * 0.3,
          c2 = col.map((v) => v * kv),
          e = 0.86;
        P(tb(hx, hz, hx * e, hz * e, H + 3, 0, -3, oz), c2);
        P(
          tb(
            hx * (e + 0.02) + 0.15,
            hz * (e + 0.02) + 0.15,
            hx * e + 0.15,
            hz * e + 0.15,
            H * 0.13,
            0,
            H * 0.875,
            oz,
          ),
          lime,
        );
        const F = min(8, (H / 6.5) | 0);
        for (let f = 1; f < F; f++) {
          const y = (f * H) / F,
            m = lerp(1, e, y / H);
          for (const o of [-0.55, 0, 0.55]) {
            if (q() < 0.2) continue;
            const lit = q() < 0.07;
            P(tb(0.55, hz * m + 0.2, 0.55, hz * m + 0.2, 2.1, o * hx, y, oz), lit ? win : drk);
          }
          P(tb(hx * m + 0.2, 0.5, hx * m + 0.2, 0.5, 2.1, 0, y, oz), drk);
        }
      }
    } else if (b.ty == 2) {
      // terraces around a dark court, with a deep shaded front
      P(tb(w * 0.7, w * 0.7, w * 0.66, w * 0.66, h * 0.42 + 3, 0, -3), col);
      P(tb(w * 0.52, w * 0.6, w * 0.49, w * 0.57, h * 0.34, -w * 0.12, h * 0.42), col);
      P(tb(w * 0.3, w * 0.42, w * 0.28, w * 0.4, h * 0.24, -w * 0.26, h * 0.76), lime);
      P(tb(w * 0.12, w * 0.3, w * 0.12, w * 0.3, 0.3, w * 0.53, h * 0.42), drk);
      P(tb(0.4, w * 0.52, 0.4, w * 0.52, h * 0.26, w * 0.69, h * 0.06), drk);
      for (let k = -3; k <= 3; k++) P(tb(1.3, 0.7, 0.9, 0.6, h * 0.34, w * 0.7, 0, k * w * 0.16), lime);
      if (b.c < 0.4) {
        const g = new THREE.SphereGeometry(w * 0.24, 20, 8, 0, 2 * PI, 0, PI / 2);
        g.scale(1, 0.7, 1);
        g.translate(w * 0.14, h * 0.76, 0);
        P(g, lime);
      }
    } else if (b.ty == 3) {
      // monument: slanted slab with deep bays, one light slit and a lower shoulder
      const X = w * 0.62,
        Z = w * 0.74,
        x1 = X * 0.6,
        z1 = Z * 0.8,
        sl = h * 0.09;
      P(tb(X, Z, x1, z1, h + 4, 0, -4, 0, sl), col);
      P(tb(X * 1.12, Z * 0.42, X * 0.86, Z * 0.36, h * 0.62, 0, -2, 0), umb);
      for (let k = -3; k <= 3; k++) {
        if (!k) continue;
        const o = k * Z * 0.27;
        P(tb(X + 2.4, 1.5, x1 + 2.2, 1.1, h * 0.93, 0, -2, o), col);
        P(tb(X + 0.25, 2.2, x1 + 0.25, 1.8, h * 0.72, 0, h * 0.1, o + Math.sign(k) * Z * -0.13), drk);
      }
      for (const k of [-0.55, 0, 0.55]) P(tb(1.6, Z + 0.3, 1.2, z1 + 0.3, h * 0.7, k * X, h * 0.12, 0), drk);
      P(tb(X * 1.12 + 0.3, 0.9, X * 0.86 + 0.3, 0.7, h * 0.5, 0, h * 0.06), win);
      P(tb(X * 0.95, Z * 1.02, X * 0.9, Z * 0.98, h * 0.1, 0, 0), umb);
      P(tb(X * 1.3, Z * 0.95, X * 1.24, Z * 0.9, h * 0.16 + 2, 0, -2), och);
      P(tb(x1 + 1, z1 + 1, x1 + 1, z1 + 1, 3, 0, h - 1, 0, sl), lime);
    } else {
      // low houses, some with cloth shades
      const e = w * 0.68,
        f = w * (0.5 + b.c * 0.2);
      P(tb(e, f, e * 0.95, f * 0.95, h + 2, 0, -2), col);
      P(
        tb(e * 0.95 + 0.25, f * 0.95 + 0.25, e * 0.95 + 0.25, f * 0.95 + 0.25, 0.8, 0, h - 0.3),
        b.c < 0.3 ? lime : och,
      );
      P(tb(e * 0.8, f * 0.8, e * 0.8, f * 0.8, 0.12, 0, h + 0.45), umb);
      P(tb(0.6, f + 0.12, 0.6, f + 0.12, 2.3, (b.c - 0.5) * e, 1), q() < 0.12 ? win : drk);
      if (b.c > 0.55) P(tb(e * 0.42, f * 0.5, e * 0.4, f * 0.47, 3, -e * 0.35, h), col);
      if (q() < 0.36) {
        const g = tb(e * 0.8, 0.06, e * 0.8, 0.06, 3.6, 0, 0);
        g.rotateX(1.25);
        g.translate(0, h * 0.75, f + 1);
        P(g, cloth[(q() * 3) | 0]);
      }
    }
  }
  // battered curtain wall with buttresses and arrow-thin shafts
  for (let k = 0; k < 96; k++) {
    const a = ((k + 0.5) * PI) / 48,
      x = cos(a) * 600,
      z = sin(a) * 600;
    if (min(abs(x), abs(z)) < 78) continue;
    const W = (g, c) => {
      g.translate(600, 0, 0);
      g.rotateY(-a);
      put(g, c);
    };
    W(tb(13, 20.4, 7, 20, 54, 0, -4), umb);
    W(tb(8, 20.3, 8, 20.2, 3, 0, 49), och);
    W(tb(15, 3.2, 8, 2.4, 58, 0, -4, -10), och);
    W(tb(15, 3.2, 8, 2.4, 58, 0, -4, 10), och);
    W(tb(13.3, 0.8, 8.3, 0.8, 34, 0, 8), drk);
    if (k % 4 == 0) W(tb(16, 9, 10, 7, 72, 0, -4), umb);
  }
  for (let g = 0; g < 4; g++) {
    const rot = (-g * PI) / 2,
      T = (m, col) => {
        m.rotateY(rot);
        put(m, col);
      };
    // gate: two split pylons and a deep lintel
    for (const u of [-1, 1]) {
      T(tb(25, 19, 15, 13, 154, 602, -4, u * 78), umb);
      for (const o of [-0.55, 0.55]) T(tb(27, 3, 17, 2.2, 150, 602, -4, u * (78 + o * 19)), och);
      T(tb(25.3, 1.6, 15.6, 1.1, 112, 602, 16, u * 78), drk);
      T(tb(17, 15, 17, 15, 4, 602, 149, u * 78), lime);
    }
    T(tb(13, 68, 15, 68, 22, 602, 117), och);
    T(tb(15.6, 66, 15.8, 66, 1, 602, 125), win);
    for (let k = -6; k <= 6; k++) T(tb(15, 1.2, 17, 1.2, 19, 602, 118, k * 9.5), umb);
    for (const R of [262, 430]) {
      T(tb(6, 52, 7, 52, 12, R, 78), och);
      T(tb(6.5, 50, 6.5, 50, 0.6, R, 83), win);
      for (const u of [-1, 1]) {
        T(tb(9, 6.5, 5, 4.5, 98, R, -3, u * 51), umb);
        T(tb(9.2, 0.7, 5.2, 0.7, 70, R, 8, u * 51), drk);
      }
    }
    T(tb(256, 30, 256, 30, 0.5, 330, 0), [0.33, 0.215, 0.14]);
    for (let k = 0; k < 14; k++)
      for (const u of [-1, 1]) {
        T(tb(0.9, 0.9, 0.45, 0.45, 7, 90 + k * 36, 0, u * 32), dk);
        T(tb(0.5, 0.5, 0.5, 0.5, 0.9, 90 + k * 36, 7, u * 32), win);
      }
    // plaza: four blade ribs rise to a high ring
    class Leg extends THREE.Curve {
      getPoint(t, o = V3()) {
        const R = lerp(124, 30, t ** 0.7),
          e = PI / 4;
        return o.set(cos(e) * R, t * 262 - 4, sin(e) * R);
      }
    }
    T(flat(new THREE.TubeGeometry(new Leg(), 30, 6, 4)), och);
    const li = new THREE.TubeGeometry(new Leg(), 30, 0.6, 5);
    li.scale(0.945, 1, 0.945);
    T(li, win);
  }
  const rg = new THREE.TorusGeometry(30, 6, 4, 40);
  rg.rotateX(PI / 2);
  rg.translate(0, 260, 0);
  put(flat(rg), lime);
  const r2 = new THREE.TorusGeometry(24.2, 0.6, 6, 48);
  r2.rotateX(PI / 2);
  r2.translate(0, 257, 0);
  put(r2, win);
  for (let k = 0; k < 3; k++) {
    const g = new THREE.CylinderGeometry(0.5, 0.5, 30, 6);
    g.rotateZ(PI / 2);
    g.translate(15, 262, 0);
    g.rotateY(k * 2.094);
    put(g, dk);
  }
  cyl(0.6, 3.4, 72, 0, 262, 0, och, 6);
  cyl(64, 68, 3, 0, -1.4, 0, [0.4, 0.29, 0.21], 64);
  cyl(55, 55, 0.12, 0, 1.6, 0, [0.17, 0.13, 0.1], 64);
  {
    const g = new THREE.RingGeometry(40, 41.6, 72);
    g.rotateX(-PI / 2);
    g.translate(0, 1.8, 0);
    put(g, [0.8, 0.72, 0.6]);
    const p = new THREE.RingGeometry(13, 14.4, 56);
    p.rotateX(-PI / 2);
    p.translate(0, 1.8, 0);
    put(p, [0.8, 0.72, 0.6]);
  }
  for (const v of [-1, 1]) {
    const g = new THREE.BoxGeometry(1.6, 0.05, 15);
    g.rotateY(v * 0.45);
    g.translate(v * 3.2, 1.79, 0);
    put(g, [0.8, 0.72, 0.6]);
  }
  for (let k = 0; k < 24; k++)
    cyl(0.4, 0.5, 0.9, cos((k * PI) / 12) * 60, 1.6, sin((k * PI) / 12) * 60, [6, 3.2, 1.4], 6);
  inst(merge(G), objMat(0, 1), [city]);
}
