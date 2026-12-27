/* Shape tools: many small parts become one mesh per material, so that detail costs little */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PI, V3, abs, cos, floor, max, min, sin } from '../../core/util.js';
import { canv } from '../parts.js';

let seed = 11;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Worn armour, light grey, so that each material can tint it: panels, scratches, chips, grease and dust
const wearT = canv(1024, 1024, (g) => {
  g.fillStyle = '#b4b4b2';
  g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 900; k++) {
    const r = 10 + rand() * 80,
      x = rand() * 1024,
      y = rand() * 1024,
      q = g.createRadialGradient(x, y, 0, x, y, r),
      c = ['30,29,28', '232,228,220', '150,128,102'][k % 3];
    q.addColorStop(0, `rgba(${c},${0.05 + rand() * 0.08})`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.strokeStyle = 'rgba(24,24,24,.8)';
  g.lineWidth = 2.4;
  for (const [x, y, w, h] of [
    [40, 60, 420, 300],
    [500, 30, 300, 190],
    [840, 90, 150, 420],
    [90, 430, 260, 230],
    [420, 300, 360, 330],
    [60, 730, 500, 240],
    [620, 700, 340, 270],
  ]) {
    g.beginPath();
    g.moveTo(x + 22, y);
    for (const [a, b] of [
      [w, 0],
      [w, h - 22],
      [w - 22, h],
      [0, h],
      [0, 22],
    ])
      g.lineTo(x + a, y + b);
    g.closePath();
    g.stroke();
    for (let k = 0; k < 12; k++) {
      const u = k / 12,
        px = u < 0.5 ? x + 14 + u * 2 * (w - 28) : x + 14 + (u - 0.5) * 2 * (w - 28),
        py = u < 0.5 ? y + 14 : y + h - 14;
      g.fillStyle = '#3a3a39';
      g.beginPath();
      g.arc(px, py, 4, 0, 7);
      g.fill();
      g.fillStyle = '#e6e5e0';
      g.beginPath();
      g.arc(px - 1, py - 1, 1.7, 0, 7);
      g.fill();
    }
  }
  for (let k = 0; k < 1500; k++) {
    const x = rand() * 1024,
      y = rand() * 1024,
      l = 4 + rand() ** 3 * 90,
      a = (rand() - 0.5) * 0.7;
    g.strokeStyle =
      k % 3 ? `rgba(244,240,232,${0.1 + rand() * 0.4})` : `rgba(12,12,12,${0.1 + rand() * 0.3})`;
    g.lineWidth = 0.5 + rand() * 1.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + cos(a) * l, y + sin(a) * l);
    g.stroke();
  }
  for (let k = 0; k < 50; k++) {
    const x = rand() * 1024,
      y = rand() * 900,
      l = 60 + rand() * 200,
      q = g.createLinearGradient(0, y, 0, y + l);
    q.addColorStop(0, 'rgba(18,15,12,.4)');
    q.addColorStop(1, 'rgba(18,15,12,0)');
    g.fillStyle = q;
    g.fillRect(x, y, 3 + rand() * 10, l);
  }
});
wearT.wrapS = wearT.wrapT = THREE.RepeatWrapping;
export const metal = (color, roughness, metalness, o = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    vertexColors: true,
    side: THREE.DoubleSide,
    map: wearT,
    bumpMap: wearT,
    bumpScale: 0.7,
    ...o,
  });
const M = metal;
export const MT = {
  shell: M(0x64676a, 0.5, 0.55), // charcoal armour
  black: M(0x2f3134, 0.36, 0.5), // obsidian armour
  ti: M(0x8a867c, 0.46, 0.75), // weathered titanium
  steel: M(0xb4b5b4, 0.3, 0.92, { bumpScale: 0.2 }),
  dark: M(0x26282a, 0.6, 0.6), // skeleton
  brz: M(0x8a7350, 0.36, 0.88, { bumpScale: 0.2 }),
  heat: M(0x7a6152, 0.4, 0.9, { bumpScale: 0.3 }),
  rub: M(0x101010, 0.9, 0.05, { map: null, bumpMap: null }),
};
export const DUST = [1.75, 1.32, 0.9],
  BARE = [2.6, 2.5, 2.35];

export class Kit {
  constructor() {
    this.m = new Map();
    this.t = new THREE.Matrix4();
  }
  /* c: one colour, or a function of the finished position */
  add(g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, c = null) {
    this.t.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    return this.put(g, mat, this.t, c);
  }
  put(g, mat, m4, c = null) {
    g = g.index ? g.toNonIndexed() : g;
    if (m4) g.applyMatrix4(m4);
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = new Float32Array(p.count * 2),
      had = g.attributes.color,
      col = new Float32Array(p.count * 3).fill(1);
    for (let i = 0; i < p.count; i += 3) {
      // box mapping in metres: the wear has the same size on every part
      const ax = abs(n.getX(i)),
        ay = abs(n.getY(i)),
        az = abs(n.getZ(i)),
        d = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
      for (let j = i; j < i + 3; j++) {
        const q = [p.getX(j), p.getY(j), p.getZ(j)];
        uv.set([(d == 0 ? q[2] : q[0]) * 0.31, (d == 1 ? q[2] : q[1]) * 0.31], j * 2);
        if (c) col.set(typeof c == 'function' ? c(...q) : c, j * 3);
        else if (had) col.set([had.getX(j), had.getY(j), had.getZ(j)], j * 3);
      }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(p.array.slice(0, p.count * 3), 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(n.array.slice(0, p.count * 3), 3));
    o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.m.has(mat) || this.m.set(mat, []);
    this.m.get(mat).push(o);
    return this;
  }
  box(w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, c = null) {
    return this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz, c);
  }
  /* round bar from a to b */
  rod(a, b, r, mat, r2 = r, n = 12, c = null) {
    const d = b.clone().sub(a),
      l = d.length(),
      g = new THREE.CylinderGeometry(r2, r, l, n);
    g.translate(0, l / 2, 0);
    return this.put(
      g,
      mat,
      new THREE.Matrix4()
        .makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()))
        .setPosition(a),
      c,
    );
  }
  /* flat bar from a to b; n is the outward side */
  bar(a, b, n, w, h, mat, c = null) {
    const y = b.clone().sub(a),
      l = y.length();
    y.normalize();
    const x = y.clone().cross(n).normalize(),
      z = x.clone().cross(y),
      g = new THREE.BoxGeometry(w, l + w * 0.5, h);
    return this.put(g, mat, new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().lerp(b, 0.5)), c);
  }
  build(par) {
    const out = [];
    for (const [mat, L] of this.m) {
      const o = new THREE.Mesh(mergeGeometries(L), mat);
      o.castShadow = o.receiveShadow = true;
      par.add(o);
      out.push(o);
    }
    return out;
  }
}

/* Shape tools for a body of superellipse sections [z, half width, top, bottom, centre height].
   low: roundness of the lower half. A small number makes a flat bottom. */
export function makeBody(SEC, low = 0.8) {
  const sec = (z) => {
    let i = 0;
    while (i < SEC.length - 2 && z > SEC[i + 1][0]) i++;
    const a = SEC[max(i - 1, 0)],
      b = SEC[i],
      c = SEC[i + 1],
      d = SEC[min(i + 2, SEC.length - 1)],
      t = min(1, max(0, (z - b[0]) / (c[0] - b[0])));
    return b.map((_, k) =>
      k
        ? b[k] +
          0.5 *
            t *
            (c[k] -
              a[k] +
              t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
        : z,
    );
  };
  /* Point on the body at height angle a in degrees (0 = right side, 90 = top), moved outward by o metres */
  const at = (z, a, o = 0) => {
    const [, w, t, b, y] = sec(z),
      f = (d) => {
        const c = cos((d * PI) / 180),
          s = sin((d * PI) / 180);
        const e = s > 0 ? 0.8 : low;
        return [Math.sign(c) * abs(c) ** e * w, y + Math.sign(s) * abs(s) ** e * (s > 0 ? t : b)];
      },
      p = f(a),
      u = f(a - 2),
      v = f(a + 2),
      l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
    return V3(p[0] + ((v[1] - u[1]) / l) * o, p[1] - ((v[0] - u[0]) / l) * o, z);
  };
  /* One armour shell: a curved plate that floats above the skeleton. lift raises the rear edge, so that it overlaps the next one */
  function shell(kit, z0, z1, a0, a1, mat, { off = 0.05, lift = 0.06, th = 0.09, skew = 0 } = {}) {
    const L = z1 - z0,
      na = max(3, floor(abs(a1 - a0) / 7)),
      nz = max(3, floor(L / 0.16)),
      b = 0.045,
      us = [0, b / L],
      vs = [0, 1.6 / abs(a1 - a0)];
    for (let i = 1; i < nz; i++) us.push(i / nz);
    for (let i = 1; i < na; i++) vs.push(i / na);
    us.push(1 - b / L, 1);
    vs.push(1 - vs[1], 1);
    const p = [],
      c = [],
      ix = [],
      P = (u, v, o) => at(z0 + L * u + skew * abs(v * 2 - 1), a0 + (a1 - a0) * v, off + lift * u * u - o);
    const nu = us.length,
      nv = vs.length;
    us.forEach((u, i) =>
      vs.forEach((v, j) => {
        const e = i == 0 || j == 0 || i == nu - 1 || j == nv - 1,
          r = i == 1 || j == 1 || i == nu - 2 || j == nv - 2,
          q = P(u, v, e ? 0.03 : 0),
          d = min(1, max(0, (0.1 - q.y) / 1.1)) * 0.8; // dust gathers low on the body
        p.push(q.x, q.y, q.z);
        const w = r || e ? 1.55 + rand() * 1.1 : 0.9 + rand() * 0.2;
        c.push(w * (1 + (DUST[0] - 1) * d), w * (1 + (DUST[1] - 1) * d), w * (1 + (DUST[2] - 1) * d));
      }),
    );
    const flip = a1 > a0;
    for (let i = 0; i < nu - 1; i++)
      for (let j = 0; j < nv - 1; j++) {
        const a = i * nv + j,
          d = a + nv;
        flip ? ix.push(a, d, a + 1, a + 1, d, d + 1) : ix.push(a, a + 1, d, d, a + 1, d + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    kit.put(g, mat, null);
    // the thickness of the plate
    const e = [],
      ring = [];
    vs.forEach((v) => ring.push([0, v]));
    us.slice(1).forEach((u) => ring.push([u, 1]));
    [...vs]
      .reverse()
      .slice(1)
      .forEach((v) => ring.push([1, v]));
    [...us]
      .reverse()
      .slice(1)
      .forEach((u) => ring.push([u, 0]));
    for (let i = 0; i < ring.length - 1; i++) {
      const A = P(...ring[i], 0.03),
        B = P(...ring[i + 1], 0.03),
        C = P(...ring[i + 1], 0.03 + th),
        D = P(...ring[i], 0.03 + th);
      e.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    const k = new THREE.BufferGeometry();
    k.setAttribute('position', new THREE.Float32BufferAttribute(e, 3));
    k.computeVertexNormals();
    kit.put(k, MT.ti, null, [0.42, 0.41, 0.39]);
  }
  /* The same shell on both sides */
  const pair = (kit, z0, z1, a0, a1, mat, o) => {
    shell(kit, z0, z1, a0, a1, mat, o);
    shell(kit, z0, z1, 180 - a0, 180 - a1, mat, o);
  };
  /* A row of bolts on the body */
  const bolts = (kit, L, r = 0.026) => {
    for (const [z, a, o = 0.06] of L) {
      const p = at(z, a, o),
        q = at(z, a, o + 0.03);
      kit.rod(p, q, r, MT.steel, r, 6);
    }
  };
  return { sec, at, shell, pair, bolts };
}
/* The Sirocco's body */
const SEC = [
  [-5.3, 0.5, 0.28, 0.32, -0.42],
  [-4.95, 0.88, 0.54, 0.52, -0.3],
  [-4.3, 1.16, 0.94, 0.7, -0.18],
  [-3.4, 1.32, 1.18, 0.84, -0.08],
  [-2.5, 1.26, 1.16, 0.88, -0.02],
  [-1.7, 1.72, 1.5, 1.04, 0.0],
  [-0.4, 2.08, 1.78, 1.12, 0.04],
  [0.9, 1.94, 1.66, 1.1, 0.08],
  [1.8, 1.4, 1.26, 0.92, 0.12],
  [2.7, 1.52, 1.28, 0.98, 0.1],
  [3.9, 1.24, 1.02, 0.84, 0.1],
  [5.0, 0.76, 0.62, 0.54, 0.16],
  [5.75, 0.28, 0.24, 0.22, 0.24],
];
export const { sec, at, shell, pair, bolts } = makeBody(SEC);
