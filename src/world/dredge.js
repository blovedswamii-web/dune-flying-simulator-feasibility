/* Fulgur dredges */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, exp, hypot, lerp, max, min, rnd, sin } from '../core/util.js';
import { S, ST, WIND, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { city, fields, hAt, solids, wrap } from './terrain.js';
import { U, cam, scene } from '../core/renderer.js';
import { inst, merge, paint } from '../core/meshes.js';
import { canv, loft } from '../aircraft/parts.js';
import { CN, cP, cV } from '../effects/sand.js';
import { Q } from '../aircraft/data.js';
import { BIG, bigA, bigU } from './waves.js';
import { strip } from './runway.js';

export const dredges = [];
let drW, drB, drD, drShadow;
export function buildDredge(plain, C, { teal, dk, bone }) {
  const och = [0.44, 0.21, 0.1],
    rust = [0.27, 0.13, 0.08],
    gls = [0.12, 0.55, 0.48],
    win = [2.9, 1.95, 1.3];
  const pt = (G, g, c) => G.push(paint(g, ...c)),
    W = [],
    B = [],
    D = [];
  for (const x of [-3, 3]) {
    const t = new THREE.TorusGeometry(30, 1.7, 10, 64);
    t.rotateY(PI / 2);
    t.translate(x, 0, 0);
    pt(W, t, dk);
  }
  for (let k = 0; k < 30; k++) {
    const a = (k * PI) / 15,
      g = new THREE.BoxGeometry(9, 2.6, 1);
    g.translate(0, 31, 0);
    g.rotateX(a);
    pt(W, g, rust);
  }
  for (let k = 0; k < 12; k++)
    for (const x of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.5, 0.9, 28, 7);
      g.translate(0, 15, 0);
      g.rotateZ(-x * 0.09);
      g.rotateX((k * PI) / 6 + (x > 0 ? 0.26 : 0));
      pt(W, g, och);
    }
  {
    const h = new THREE.CylinderGeometry(4.6, 4.6, 9, 20);
    h.rotateZ(PI / 2);
    pt(W, h, teal);
  }
  const L = (S, col, n = 28) => pt(B, loft(S, n), col);
  L(
    [
      [-46, 9, 4, 40, 2.6],
      [-34, 15, 9, 41, 2.8],
      [-10, 18, 12.5, 40, 3],
      [20, 18, 12, 41, 3],
      [42, 14, 9, 42, 2.8],
      [56, 7, 5, 43, 2.4],
    ],
    och,
  );
  L(
    [
      [-40, 8, 2.5, 28.5, 2.6],
      [-20, 12, 4, 27, 2.8],
      [24, 12, 4, 27.5, 2.8],
      [46, 7, 2.5, 31, 2.4],
    ],
    dk,
  );
  L(
    [
      [-52, 5, 2.6, 48, 2.2],
      [-44, 8, 4.6, 50, 2.4],
      [-32, 8.4, 4.8, 51, 2.4],
      [-24, 5, 2.6, 50, 2.2],
    ],
    bone,
  );
  for (let k = -3; k <= 3; k++) {
    const g = new THREE.BoxGeometry(1.7, 1.8, 0.5);
    g.translate(k * 2.2, 50.4, -47.6 + abs(k) * 0.85);
    pt(B, g, win);
  }
  for (const z of [-10, 8, 26]) {
    const g = new THREE.SphereGeometry(8.4, 26, 14, 0, 2 * PI, 0, PI / 2);
    g.scale(1, 1.25, 1);
    g.translate(0, 51, z);
    pt(B, g, gls);
    const r1 = new THREE.TorusGeometry(8.6, 0.7, 8, 30);
    r1.rotateX(PI / 2);
    r1.translate(0, 51.4, z);
    pt(B, r1, teal);
    const e = new THREE.TorusGeometry(8.75, 0.22, 6, 30);
    e.rotateX(PI / 2);
    e.translate(0, 53.4, z);
    pt(B, e, [1.4, 5.5, 5]);
  }
  {
    const g = new THREE.CylinderGeometry(3, 3, 54, 14);
    g.rotateZ(PI / 2);
    g.translate(0, 32, 0);
    pt(B, g, dk);
  }
  const bar = (a, b, r0, r1, c, n = 8) => {
    const d = b.clone().sub(a),
      g = new THREE.CylinderGeometry(r1, r0, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
    g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    pt(B, g, c);
  };
  for (const q of [-1, 1]) {
    bar(V3(q * 11, 40, -38), V3(q * 21, 11, -92), 2.6, 1.8, och);
    bar(V3(q * 9, 30, -34), V3(q * 21, 11, -92), 1.5, 1.2, dk);
    bar(V3(q * 8, 52, -30), V3(q * 18, 20, -78), 0.4, 0.4, dk, 5);
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      bar(
        V3(q * lerp(11, 21, t), lerp(40, 11, t), lerp(-38, -92, t)),
        V3(q * lerp(9, 21, t), lerp(30, 11, t), lerp(-34, -92, t)),
        0.5,
        0.5,
        rust,
        5,
      );
    }
    // tail wheels
    const t = new THREE.TorusGeometry(10.5, 2.2, 10, 36);
    t.rotateY(PI / 2);
    t.translate(q * 13, 12.7, 62);
    pt(B, t, dk);
    for (let k = 0; k < 6; k++) {
      const g = new THREE.CylinderGeometry(0.5, 0.5, 20, 6);
      g.rotateX((k * PI) / 6);
      g.translate(q * 13, 12.7, 62);
      pt(B, g, och);
    }
    bar(V3(q * 10, 38, 40), V3(q * 13, 12.7, 62), 1.6, 1.6, rust);
    for (let k = 0; k < 9; k++) {
      const g = new THREE.BoxGeometry(0.5, 1.2, 1.8);
      g.translate(q * 18.1, 43 + (k % 2) * 2.6, -20 + k * 6);
      pt(B, g, win);
    }
  }
  bar(V3(0, 30, -34), V3(0, 14, -84), 4, 3, rust, 6);
  bar(V3(0, 45, 50), V3(0, 62, 96), 4.2, 3, och, 12);
  bar(V3(0, 62, 96), V3(0, 50, 104), 3.2, 3.8, dk, 12);
  bar(V3(0, 56, 20), V3(0, 96, 20), 0.8, 0.3, dk, 6);
  {
    const g = new THREE.SphereGeometry(0.9, 10, 8);
    g.translate(0, 96.5, 20);
    pt(B, g, [9, 1.4, 0.6]);
  }
  {
    const h = new THREE.CylinderGeometry(7.5, 7.5, 42, 24);
    h.rotateZ(PI / 2);
    pt(D, h, rust);
    for (let k = 0; k < 12; k++)
      for (let j = 0; j < 7; j++) {
        const g = new THREE.ConeGeometry(1.3, 4.6, 5);
        g.translate(-18 + j * 6, 9.2, 0);
        g.rotateX((k * PI) / 6 + j * 0.24);
        pt(D, g, dk);
      }
  }
  for (const f of fields) dredges.push({ f, a: rnd() * 6, x: 0, y: 0, z: 0, p: 0, s: [] });
  if (!dredges.length) return;
  const I = (n) => Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }));
  drB = inst(merge(B), plain, I(dredges.length));
  drW = inst(merge(W), plain, I(dredges.length * 2));
  drD = inst(merge(D), plain, I(dredges.length));
  for (const d of dredges)
    for (const [x, z, r, b, t] of [
      [0, -20, 20, 16, 60],
      [0, 15, 20, 16, 62],
      [0, 46, 14, 14, 58],
      [-27, 0, 18, -5, 64],
      [27, 0, 18, -5, 64],
      [0, -66, 16, 8, 42],
      [0, -90, 20, -5, 20],
      [0, 76, 7, 40, 64],
      [0, 98, 6, 42, 66],
      [0, 62, 16, -5, 26],
    ]) {
      const o = { x: 0, z: 0, r, y: 0, m: 'You hit the dredge', L: [x, z, b, t] };
      d.s.push(o);
      solids.push(o);
    }
  // spoil: heaps of pale broken glass outside the track
  const g = new THREE.ConeGeometry(1, 1, 9, 3),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) < 0.49)
      p.setXYZ(i, p.getX(i) * (1 + 0.22 * sin(i * 7.1)), p.getY(i), p.getZ(i) * (1 + 0.22 * cos(i * 5.3)));
  g.computeVertexNormals();
  g.translate(0, 0.4, 0);
  paint(g, 0.36, 0.5, 0.44);
  const H1 = [];
  for (const f of fields)
    for (let k = 0; k < 26; k++) {
      const a = k * 0.2417 + rnd() * 0.1,
        R = 395 + rnd() * 34,
        x = f.x + cos(a) * R,
        z = f.z + sin(a) * R,
        q = 9 + rnd() * 9;
      H1.push({ x, z, y: hAt(x, z) - 1, s: q * 1.5, sy: 0.6, a: rnd() * 6 });
    }
  inst(g, plain, H1);
  // soft moving shadow, draped on the sand
  drShadow = dredges.map(() => {
    const g = new THREE.PlaneGeometry(1, 1, 14, 14),
      m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          color: 0x1a0c06,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -6,
          polygonOffsetUnits: -6,
          alphaMap: canv(128, 128, (c) => {
            c.fillStyle = '#000';
            c.fillRect(0, 0, 128, 128);
            c.filter = 'blur(5px)';
            c.fillStyle = '#fff';
            c.fillRect(38, 30, 52, 60);
            c.fillRect(26, 40, 12, 34);
            c.fillRect(90, 40, 12, 34);
            c.fillRect(44, 14, 8, 30);
            c.fillRect(76, 14, 8, 30);
            c.fillRect(38, 12, 52, 8);
            c.fillRect(60, 88, 8, 26);
          }),
        }),
      );
    m.frustumCulled = false;
    m.renderOrder = 8;
    scene.add(m);
    return m;
  });
}
const dM = new THREE.Matrix4(),
  dM2 = new THREE.Matrix4(),
  dE = new THREE.Euler(0, 0, 0, 'YXZ'),
  dQ = new THREE.Quaternion();
export function dredgeTick(dt) {
  dredges.forEach((d, i) => {
    const R = 345,
      v = 3.4;
    d.a += (v / R) * dt;
    d.p += v * dt;
    const x = d.f.x + cos(d.a) * R,
      z = d.f.z + sin(d.a) * R,
      yaw = -d.a + PI,
      fx = -sin(yaw),
      fz = -cos(yaw),
      X = cos(yaw),
      Z = -sin(yaw);
    const hl = hAt(x - X * 27, z - Z * 27),
      hr = hAt(x + X * 27, z + Z * 27),
      hb = hAt(x - fx * 62, z - fz * 62),
      k = dt ? 1 - exp(-dt * 0.8) : 1,
      ty = (hl + hr) / 2 - 1,
      tp = Math.atan((ty + 1 - hb) / 62),
      tr = Math.atan((hr - hl) / 54);
    if (d.y) {
      d.y += (ty - d.y) * k;
      d.pi += (tp - d.pi) * k;
      d.ro += (tr - d.ro) * k;
    } else {
      d.y = ty;
      d.pi = tp;
      d.ro = tr;
    }
    d.x = x;
    d.z = z;
    dQ.setFromEuler(dE.set(d.pi, yaw, d.ro));
    dM.compose(V3(x, d.y, z), dQ, V3(1, 1, 1));
    drB.setMatrixAt(i, dM);
    for (const q of [0, 1]) {
      dM2
        .makeRotationX(-d.p / 31)
        .setPosition(q ? 27 : -27, 31, 0)
        .premultiply(dM);
      drW.setMatrixAt(i * 2 + q, dM2);
    }
    dM2
      .makeRotationX(-U.uTime.value * 1.1)
      .setPosition(0, 10, -92)
      .premultiply(dM);
    drD.setMatrixAt(i, dM2);
    for (const o of d.s) {
      const [lx, lz, b, t] = o.L;
      o.x = x + X * lx - fx * lz;
      o.z = z + Z * lx - fz * lz;
      o.b = d.y + b;
      o.y = d.y + t;
    }
    const cx = cam.position.x,
      cz = cam.position.z,
      wx = cx + wrap(x - cx),
      wz = cz + wrap(z - cz),
      D = hypot(wx - cx, wz - cz),
      m = drShadow[i],
      s = U.uSun.value;
    m.visible = D < 3200 && ST.near < 0.5;
    if (m.visible) {
      const o = min(110, 34 / max(s.y, 0.12)),
        h = hypot(s.x, s.z) || 1,
        A = m.geometry.attributes.position,
        sx = (-s.x / h) * o,
        sz = (-s.z / h) * o;
      for (let j = 0; j <= 14; j++)
        for (let e = 0; e <= 14; e++) {
          const a = (e / 14 - 0.5) * 150,
            b = (j / 14 - 0.5) * 250,
            px = wx + X * a - fx * b + sx,
            pz = wz + Z * a - fz * b + sz;
          A.setXYZ(j * 15 + e, px, hAt(px, pz) + 0.7, pz);
        }
      A.needsUpdate = true;
    }
    if (D < 2300 && dt) {
      d.k = (d.k || 0) + dt * 34;
      while (d.k > 1) {
        d.k--;
        const q = rnd(),
          n = state.sandNext++ % CN,
          tail = q < 0.4,
          lx = tail ? (rnd() - 0.5) * 4 : (rnd() - 0.5) * (q < 0.8 ? 44 : 60),
          lz = tail ? 104 : q < 0.8 ? -94 : rnd() * 20 - 10,
          ly = tail ? 48 : 3,
          l = tail ? 3.2 : 4 + rnd() * 3;
        cP.set([wx + X * lx - fx * lz, d.y + ly, wz + Z * lx - fz * lz], n * 3);
        cV[n] = tail
          ? [WIND.x * 4, -11, WIND.z * 4, l, l, 6]
          : [
              WIND.x * 5 + (rnd() - 0.5) * 5,
              4 + rnd() * 5,
              WIND.z * 5 + (rnd() - 0.5) * 5,
              l,
              l,
              13 + rnd() * 10,
            ];
      }
    }
    if (!d.seen && state.playing && hypot(wrap(S.p.x - x), wrap(S.p.z - z)) < 900) {
      d.seen = true;
      say('Fulgur dredge: it digs lightning glass out of the sand');
    }
  });
  if (drB) for (const m of [drB, drW, drD]) m.instanceMatrix.needsUpdate = true;
}
export function placesHud(g, w, h, pr) {
  const D0 = strip(),
    L = [];
  if (Q.ctol || state.sea) L.push({ x: D0.x, y: D0.y + 30, z: D0.z, n: D0.n, m: 900 });
  if (state.sea) {
    const u = bigU(S.p.x, S.p.z);
    if (u > 0 && u < 9000)
      L.push({
        x: S.p.x - u,
        y: bigA(S.p.z) + 40,
        z: S.p.z,
        n: 'Great wave, ' + Math.round(u / BIG.v) + ' s away',
        m: 250,
        w: 1,
      });
  } else L.push({ x: city.x, y: city.y + 345, z: city.z, n: 'Meridane', m: 900 });
  let b = null,
    bd = 1e9;
  for (const d of dredges) {
    const D = hypot(wrap(d.x - S.p.x), wrap(d.z - S.p.z));
    if (D < bd) {
      bd = D;
      b = d;
    }
  }
  if (b && !state.sea) L.push({ x: b.x, y: b.y + 110, z: b.z, n: 'Dredge', m: 500 });
  for (const p of L) {
    const x = S.p.x + wrap(p.x - S.p.x),
      z = S.p.z + wrap(p.z - S.p.z),
      D = hypot(x - S.p.x, z - S.p.z);
    if (D < p.m) continue;
    const q = pr(V3(x, p.y, z)),
      e = 46;
    let X = q.f ? q.x : w - q.x,
      off = !q.f || X < e || X > w - e;
    if (!q.f) X = X < w / 2 ? e : w - e;
    X = clamp(X, e, w - e);
    const y = clamp(q.f ? q.y : h * 0.52, 100, h - 150);
    g.fillStyle = g.strokeStyle = p.w ? '#ff9b7a' : '#ffcf8f';
    g.beginPath();
    g.rect(X - 5, y - 5, 10, 10);
    off ? g.fill() : g.stroke();
    g.textAlign = X > w - 120 ? 'right' : X < 120 ? 'left' : 'center';
    g.fillText(p.n + '  ' + (D / 1000).toFixed(1) + ' km', X, y - 18);
  }
  g.fillStyle = g.strokeStyle = '#fff6ea';
  g.textAlign = 'center';
}
