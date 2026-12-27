/* The visor: three dark panes under an armoured brow, and a long window that narrows toward the rear on each side.
   One outline makes the glass, its frame and the armour that joins it to the body */
import * as THREE from 'three';
import { V3, abs, lerp } from '../../core/util.js';
import { Kit } from '../sirocco/kit.js';
import { MK, at } from './kit.js';

export const glazing = new THREE.Group(); // frames and brow
const k = new Kit();
/* Front view, right half: x, y of the corners. The middle pane is 1.7 m wide, each side pane 0.7 m */
const tilt = Math.tan((30 * Math.PI) / 180),
  Zg = (x, y) =>
    -6.82 + (y - 0.62) * tilt + 0.13 * Math.min(abs(x) / 0.85, 1) ** 2 + Math.max(0, abs(x) - 0.89) * 1.2,
  pt = (x, y) => V3(x, y, Zg(x, y));
export const VISOR = { w: 3.3, h: 1.35, lean: 30 };
const MID = [
    [0, 0.62],
    [0.45, 0.635],
    [0.85, 0.66],
    [0.85, 1.92],
    [0.45, 1.955],
    [0, 1.97],
  ],
  SIDE = [
    [0.94, 0.67],
    [1.3, 0.76],
    [1.65, 1.36],
    [1.26, 1.84],
    [0.94, 1.905],
  ];
export const frontOpen = (z, a) => {
  const d = a > 90 ? 180 - a : a;
  return z > -6.95 && z < -4.55 && d > (z < -6.2 ? 40 : z < -5.4 ? 32 : 38);
};
/* Side window in body coordinates: z, lower angle, upper angle */
const WIN = [
  [-5.16, 7, 33],
  [-4.55, 8, 32],
  [-3.95, 13, 28],
];
export const sideOpen = (z, a) => {
  const d = a > 90 ? 180 - a : a;
  if (z < WIN[0][0] || z > WIN[2][0]) return false;
  const i = z > WIN[1][0] ? 1 : 0,
    t = (z - WIN[i][0]) / (WIN[i + 1][0] - WIN[i][0]);
  return d > lerp(WIN[i][1], WIN[i + 1][1], t) && d < lerp(WIN[i][2], WIN[i + 1][2], t);
};
const glass = [],
  bend = [],
  dust = [],
  dustA = [];
const tri = (L, a, b, c) => L.push(...a, ...b, ...c);
const mir = (v) => V3(-v.x, v.y, v.z);
/* A pane from a loop of points: the glass, a dusty edge and a frame */
function pane(L, w) {
  const c = L.reduce((s, p) => s.add(p), V3()).divideScalar(L.length),
    n = L[1].clone().sub(L[0]).cross(L[2].clone().sub(L[0])).normalize();
  if (n.dot(V3(c.x, 0.2, -1)) < 0) n.negate();
  L.forEach((p, i) => {
    const q = L[(i + 1) % L.length];
    if (p.distanceTo(q) < 0.01) return;
    const L3 = p.clone().sub(c).cross(q.clone().sub(c)).dot(n) > 0 ? [c, p, q] : [c, q, p];
    tri(glass, ...L3);
    for (const v of L3) bend.push(...n.clone().addScaledVector(v.clone().sub(c), 0.14).normalize());
    // dust lies near the frame, most of it at the lower edge
    const o = n.clone().multiplyScalar(0.012),
      a = p.clone().add(o),
      b = q.clone().add(o),
      f = (v, m) =>
        v
          .clone()
          .lerp(c, 0.2 * m)
          .add(o),
      d = 0.22 + 0.5 * Math.max(0, (c.y - (p.y + q.y) / 2) * 1.4);
    tri(dust, a, b, f(q, 1));
    tri(dust, a, f(q, 1), f(p, 1));
    dustA.push(d, d, 0, d, 0, 0);
    if (w) k.bar(p, q, n, w, 0.15, MK.soot);
  });
}
const mid = [
  ...MID.map(([x, y]) => pt(x, y)),
  ...MID.slice(1, 5)
    .reverse()
    .map(([x, y]) => pt(-x, y)),
];
pane(mid, 0);
const SR = SIDE.map(([x, y]) => pt(x, y)),
  SL = SR.map(mir);
pane(SR, 0);
pane(SL, 0);
/* Frame: thick pillars, a lower sill and an upper beam */
const N = V3(0, 0.5, -0.86);
for (const s of [-1, 1]) {
  const f = (x, y, o = 0.02) => pt(s * x, y).add(V3(0, 0, -o));
  k.bar(f(0.895, 0.6), f(0.895, 1.98), V3(s * 0.3, 0.5, -0.8), 0.12, 0.2, MK.soot);
  k.bar(f(0.895, 0.66, 0.1), f(0.895, 1.9, 0.1), V3(s * 0.3, 0.5, -0.8), 0.05, 0.08, MK.ti);
  for (const [a, b] of [
    [MID[0], MID[1]],
    [MID[1], MID[2]],
    [MID[2], SIDE[0]],
    [SIDE[0], SIDE[1]],
    [SIDE[1], SIDE[2]],
    [SIDE[2], SIDE[3]],
    [SIDE[3], SIDE[4]],
    [SIDE[4], MID[3]],
    [MID[3], MID[4]],
    [MID[4], MID[5]],
  ])
    k.bar(f(...a), f(...b), N, 0.13, 0.18, MK.soot);
  for (const q of [MID[1], MID[2], ...SIDE.slice(1, 4), MID[3]]) {
    const p = f(...q, 0.1);
    k.rod(p, p.clone().add(V3(0, 0.02, -0.05)), 0.03, MK.steel, 0.03, 6);
  }
}
/* Armour between the visor and the body: a recessed lip below, a brow that stands forward above */
const quad = (g, a, b, c, d, s) =>
  s > 0 ? g.push(...a, ...b, ...c, ...a, ...c, ...d) : g.push(...a, ...c, ...b, ...a, ...d, ...c);
for (const s of [-1, 1]) {
  const lip = [],
    brow = [],
    m = (v) => (s > 0 ? v : mir(v)),
    G = [MID[0], MID[1], MID[2], SIDE[0], SIDE[1], SIDE[2]].map(([x, y]) => pt(x, y)),
    O = [
      at(-6.98, 90, 0.1),
      at(-6.98, 76, 0.1),
      at(-6.96, 60, 0.1),
      at(-6.92, 54, 0.1),
      at(-6.62, 33, 0.12),
      at(-5.32, 32, 0.12),
    ];
  for (let i = 0; i < 5; i++) quad(lip, m(O[i]), m(O[i + 1]), m(G[i + 1]), m(G[i]), s);
  // brow: from the glass forward to the edge, over the crest, back to the roof
  const U = [SIDE[2], SIDE[3], SIDE[4], MID[3], MID[4], MID[5]].map(([x, y]) => pt(x, y)),
    A = [34, 44, 54, 60, 75, 90],
    rows = U.map((p, i) => {
      const f = i / 5,
        out = i == 0 ? 0.1 : 0;
      return [
        p,
        p.clone().add(V3(0.05 * (1 - f) + out, 0.03, -0.2 - 0.1 * f)),
        p.clone().add(V3(0.08 * (1 - f) + out, 0.17, -0.26 - 0.1 * f)),
        p.clone().add(V3(0.08 * (1 - f) + out, 0.27, 0.12)),
        at(-5.2, A[i], 0.16).lerp(p.clone().add(V3(0.1 * (1 - f), 0.36, 0.9)), 0.55 * f),
        at(-4.42, A[i], 0.18),
      ];
    });
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      quad(brow, m(rows[i][j]), m(rows[i + 1][j]), m(rows[i + 1][j + 1]), m(rows[i][j + 1]), -s);
  for (const [L, mat] of [
    [lip, MK.umber],
    [brow, MK.umber],
  ]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    g.computeVertexNormals();
    k.put(g, mat, null);
  }
  for (let i = 0; i < 5; i++) k.bar(m(rows[i][2]), m(rows[i + 1][2]), V3(0, 0.5, -1), 0.12, 0.08, MK.bone);
  for (let i = 0; i < 5; i++) k.bar(m(O[i]), m(O[i + 1]), V3(0, 0.8, -0.5), 0.1, 0.06, MK.ti);
  // cheek: closes the corner between the visor, the brow and the side window
  const ck = [],
    e0 = O[5],
    e1 = at(-4.3, 33, 0.1),
    r0 = rows[0];
  for (let j = 0; j < 4; j++) tri(ck, m(e0), m(r0[j]), m(r0[j + 1]));
  tri(ck, m(e0), m(r0[4]), m(r0[5]));
  tri(ck, m(e0), m(r0[5]), m(e1));
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [...ck, ...ck.map((_, i) => ck[i - (i % 9) + [3, 4, 5, 0, 1, 2, 6, 7, 8][i % 9]])],
        3,
      ),
    );
    g.computeVertexNormals();
    k.put(g, MK.soot, null);
  }
  k.bar(m(at(-5.4, 34, 0.04)), m(at(-4.3, 32, 0.04)), V3(s, 1, 0), 0.24, 0.16, MK.soot);
  // side window: two panes in a frame that narrows
  const q = (i, j) => m(at(WIN[i][0], WIN[i][1 + j], 0.05));
  for (const i of [0, 1]) {
    pane([q(i, 0), q(i + 1, 0), q(i + 1, 1), q(i, 1)], 0.12);
  }
}
k.build(glazing);
const geo = (L, N) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
  N ? g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)) : g.computeVertexNormals();
  return g;
};
/* Dark smoke with a trace of bronze from outside. Inside, only a faint tint and the dust are left */
export const glassK = new THREE.Mesh(
  geo(glass, bend),
  new THREE.MeshPhysicalMaterial({
    color: 0x14100b,
    roughness: 0.1,
    metalness: 0.35,
    envMapIntensity: 0.4,
    specularIntensity: 0.6,
    transparent: true,
    opacity: 0.9,
    clearcoat: 0.45,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
glassK.renderOrder = 11;
export const tint = new THREE.Mesh(
  glassK.geometry,
  new THREE.MeshBasicMaterial({
    color: 0x3a2c1c,
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
tint.renderOrder = 11;
const dg = geo(dust),
  dc = new Float32Array(dustA.length * 4);
dustA.forEach((a, i) => dc.set([0.62, 0.5, 0.36, a], i * 4));
dg.setAttribute('color', new THREE.BufferAttribute(dc, 4));
export const dustK = new THREE.Mesh(
  dg,
  new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
dustK.renderOrder = 12;
