/* The Khamsin's cockpit: two seats side by side, a deep dashboard with round and square instruments, and levers that move */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../../core/util.js';
import { pilot } from '../parts.js';
import { Kit } from '../sirocco/kit.js';
import { MK, at } from './kit.js';

export const cabin = new THREE.Group();
const k = new Kit(),
  FL = -0.2; // floor
k.box(3.5, 0.08, 2.6, MK.dark, 0, FL - 0.04, -4.85);
k.box(4.2, 2.6, 0.1, MK.dark, 0, 1.0, -3.55);
k.box(1.0, 1.7, 0.06, MK.soot, 0, 0.75, -3.62);
k.box(0.14, 0.05, 0.05, MK.brz, 0.36, 0.75, -3.67);
for (const s of [-1, 1]) {
  // seats: frame, cushions, armoured wings
  const x = s * 0.72;
  k.box(0.62, 0.14, 0.62, MK.rub, x, 0.42, -4.5);
  k.box(0.6, 1.05, 0.15, MK.rub, x, 0.98, -4.13, 0.13);
  k.box(0.7, 1.2, 0.07, MK.soot, x, 0.96, -4.03, 0.13);
  k.box(0.38, 0.3, 0.13, MK.rub, x, 1.62, -4.05, 0.1);
  for (const q of [-1, 1]) {
    k.box(0.05, 0.6, 0.32, MK.soot, x + q * 0.36, 1.2, -4.18, 0.13);
    k.box(0.07, 0.05, 0.5, MK.rub, x + q * 0.37, 0.66, -4.45);
  }
  for (const z of [-4.75, -4.25]) k.box(0.5, 0.62, 0.05, MK.ti, x, 0.08, z);
  // side console with switches
  k.box(0.5, 0.72, 1.7, MK.soot, s * 1.72, 0.18, -4.75);
  k.box(0.44, 0.02, 1.5, MK.rub, s * 1.72, 0.55, -4.75);
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 4; j++)
      if ((i * 5 + j * 7) % 6) {
        const px = s * (1.56 + j * 0.1),
          pz = -5.4 + i * 0.13;
        j % 2
          ? k.box(0.045, 0.03, 0.06, MK.ti, px, 0.572, pz)
          : k.rod(V3(px, 0.56, pz), V3(px, 0.6, pz + 0.012), 0.012, MK.steel, 0.016, 8);
      }
  // canopy braces that run down to the floor
  k.bar(V3(s * 1.8, FL, -5.75), V3(s * 1.72, 1.35, -5.55), V3(0, 0, 1), 0.12, 0.14, MK.ti);
  k.bar(V3(s * 1.72, 1.35, -5.55), V3(s * 1.05, 2.02, -4.6), V3(0, -1, 0), 0.12, 0.12, MK.ti);
}
// lining: covers the joints between the armour and the window frames
for (const s of [-1, 1]) {
  const p = (z, a, o) => {
    const v = at(z, a, o);
    v.x *= s;
    return v;
  };
  for (const [z0, z1] of [
    [-5.35, -4.7],
    [-4.75, -4.1],
    [-4.15, -3.55],
  ])
    k.bar(p(z0, 39, -0.16), p(z1, 39, -0.16), V3(s, 1, 0), 0.62, 0.05, MK.soot);
}
// console between the seats
k.box(0.4, 0.5, 1.75, MK.soot, 0, 0.05, -4.95);
k.box(0.36, 0.02, 1.6, MK.rub, 0, 0.31, -4.95);
for (let i = 0; i < 9; i++)
  for (let j = 0; j < 3; j++)
    if ((i + j * 2) % 5)
      k.box(0.05, 0.035, 0.05, (i + j) % 4 ? MK.ti : MK.brz, -0.11 + j * 0.11, 0.33, -5.62 + i * 0.1);
// overhead panel
k.box(1.25, 0.1, 0.62, MK.soot, 0, 2.06, -5.15, -0.2);
for (let i = 0; i < 12; i++)
  for (let j = 0; j < 4; j++)
    if ((i * 3 + j * 5) % 7)
      k.rod(
        V3(-0.52 + i * 0.095, 2.01, -5.35 + j * 0.12),
        V3(-0.52 + i * 0.095, 1.965, -5.36 + j * 0.12),
        0.011,
        MK.steel,
        0.015,
        6,
      );
k.rod(V3(-1.3, 2.08, -4.75), V3(1.3, 2.08, -4.75), 0.03, MK.steel);
k.build(cabin);
pilot(cabin, -0.72, 0.87, -4.42, 0x4a4032, 0x2a2723);
pilot(cabin, 0.72, 0.87, -4.42, 0x4a4032, 0x6d6350);

/* Dashboard */
export const PW = 2.9,
  PH = 0.725;
export const panel = new THREE.Group();
panel.position.set(0, 0.62, -5.66);
panel.rotation.x = -0.42;
cabin.add(panel);
const c = document.createElement('canvas');
c.width = 2048;
c.height = 512;
export const pg = c.getContext('2d'),
  panelT = new THREE.CanvasTexture(c);
panelT.colorSpace = THREE.SRGBColorSpace;
panelT.anisotropy = 8;
const scr = new THREE.Mesh(
  new THREE.PlaneGeometry(PW, PH),
  new THREE.MeshBasicMaterial({ map: panelT, color: 0xe8e8e8 }),
);
scr.position.z = 0.004;
panel.add(scr);
/* Round instruments: x, y, radius in picture points. The bezels are real rings */
export const DIALS = {
  speed: [170, 170, 112],
  horizon: [430, 180, 132],
  height: [690, 170, 112],
  beat: [128, 398, 84],
  climb: [330, 412, 70],
  compass: [530, 412, 70],
  load: [732, 398, 84],
};
export const RIGHT = [
  ['speed', 1620, 170, 100],
  ['horizon', 1850, 170, 112],
  ['height', 1620, 396, 92],
  ['beat', 1850, 404, 84],
];
const pk = new Kit();
pk.box(PW + 0.2, PH + 0.14, 0.12, MK.soot, 0, 0, -0.065);
// cover over the instruments: it keeps the sun off
pk.box(PW + 0.36, 0.06, 0.5, MK.rub, 0, PH / 2 + 0.07, 0.1, 0.16);
pk.box(PW + 0.36, 0.05, 0.05, MK.ti, 0, PH / 2 + 0.035, 0.35, 0.16);
const X = (x) => (x / 2048 - 0.5) * PW,
  Y = (y) => (0.5 - y / 512) * PH;
for (const [x, y, r] of [...Object.values(DIALS), ...RIGHT.map((q) => q.slice(1))]) {
  const R = (r / 2048) * PW;
  pk.add(new THREE.TorusGeometry(R + 0.012, 0.014, 8, 36), MK.dark, X(x), Y(y), 0.012);
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    pk.add(
      new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8),
      MK.steel,
      X(x) + cos(a) * (R + 0.034),
      Y(y) + sin(a) * (R + 0.034),
      0.006,
      PI / 2,
    );
  }
}
for (const x of [860, 1440])
  pk.bar(V3(X(x), -PH / 2, 0.01), V3(X(x), PH / 2, 0.01), V3(0, 0, 1), 0.03, 0.04, MK.ti);
for (let i = 0; i < 22; i++)
  pk.rod(
    V3(-1.35 + i * 0.128, -PH / 2 - 0.03, 0),
    V3(-1.35 + i * 0.128, -PH / 2 - 0.02, 0.05),
    0.01,
    MK.steel,
    0.015,
    8,
  );
pk.build(panel);

/* Hands: a stick, a lift lever and pedals at each seat. They move together */
export const sticks = [],
  levers = [],
  pedals = [];
for (const s of [-1, 1]) {
  const x = s * 0.72,
    a = new THREE.Group(),
    b = new THREE.Group(),
    p = new Kit(),
    q = new Kit();
  a.position.set(x, FL + 0.05, -5.12);
  p.add(new THREE.CylinderGeometry(0.09, 0.13, 0.12, 16), MK.rub, 0, 0.05, 0);
  p.rod(V3(0, 0, 0), V3(0, 0.62, 0.05), 0.026, MK.steel);
  p.bar(V3(-0.13, 0.66, 0.05), V3(0.13, 0.66, 0.05), V3(0, 0, 1), 0.05, 0.05, MK.soot);
  for (const h of [-1, 1]) {
    p.rod(V3(h * 0.14, 0.64, 0.05), V3(h * 0.16, 0.82, 0.02), 0.03, MK.rub, 0.034, 12);
    p.box(0.035, 0.03, 0.035, MK.brz, h * 0.16, 0.84, 0.015);
  }
  p.build(a);
  b.position.set(x - 0.44, 0.1, -4.55);
  q.rod(V3(0, 0, 0), V3(0, 0.12, -0.55), 0.03, MK.steel);
  q.rod(V3(0, 0.11, -0.48), V3(0, 0.15, -0.72), 0.045, MK.rub, 0.045, 12);
  q.box(0.1, 0.06, 0.08, MK.brz, 0, 0.17, -0.72);
  q.build(b);
  cabin.add(a, b);
  sticks.push(a);
  levers.push(b);
  for (const h of [-1, 1]) {
    const g = new THREE.Group(),
      r = new Kit();
    g.position.set(x + h * 0.2, 0.02, -5.72);
    r.box(0.17, 0.26, 0.04, MK.steel, 0, 0, 0, -0.5);
    for (let i = 0; i < 3; i++) r.box(0.17, 0.02, 0.03, MK.rub, 0, -0.06 + i * 0.06, 0.035 + i * 0.03, -0.5);
    r.rod(V3(0, -0.2, -0.12), V3(0, 0, -0.03), 0.025, MK.ti);
    r.build(g);
    g.h = h;
    cabin.add(g);
    pedals.push(g);
  }
}
