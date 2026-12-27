/* The Khamsin's body: a dark skeleton with overlapping armour, a banded rear body, a chin gun and two recessed boosters */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../../core/util.js';
import { add, foil, lamp, noMask } from '../parts.js';
import { plume } from '../../effects/plume.js';
import { Kit } from '../sirocco/kit.js';
import { MK, at, bolts, pair, shell } from './kit.js';
import { WING } from './config.js';
import { beds } from './wings.js';
import { frontOpen, sideOpen } from './glazing.js';

export const hull = new THREE.Group(); // everything that an escort shows too
export const live = new THREE.Group(); // lamps and flames of the pilot's aircraft
const k = new Kit(),
  mirror = (f) => [-1, 1].forEach(f),
  P = (s, z, a, o) => {
    const p = at(z, a, o);
    p.x *= s;
    return p;
  };

/* Skeleton, open at the cockpit windows and deeper at the wing roots */
{
  const p = [],
    A = 90,
    zs = [];
  for (let z = -7.98; z < 7.95; z += 0.2) zs.push(z);
  zs.push(7.96);
  const q = (z, a) => {
    const d = a > 90 ? 180 - a : a,
      bay = z > -3.75 && z < 2.2 && d > 22 && d < 62 ? 0.42 : 0;
    return at(z, a, -0.12 - bay);
  };
  for (let i = 0; i < zs.length - 1; i++)
    for (let j = 0; j < A; j++) {
      const a = -90 + (j * 360) / A,
        b = a + 360 / A,
        zc = (zs[i] + zs[i + 1]) / 2;
      if (frontOpen(zc, a + 2) || sideOpen(zc, a + 2)) continue;
      const [e, f, g, h] = [q(zs[i], a), q(zs[i + 1], a), q(zs[i + 1], b), q(zs[i], b)];
      p.push(...e, ...f, ...g, ...e, ...g, ...h);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  k.put(g, MK.dark, null);
}
const cap = (z, o, mat) => {
  // a flat plate that closes the end of the body
  const p = [],
    c = at(z, 90, 0)
      .add(at(z, -90, 0))
      .multiplyScalar(0.5);
  for (let a = 0; a < 360; a += 10)
    p.push(...c, ...(z < 0 ? [...at(z, a + 10, o), ...at(z, a, o)] : [...at(z, a, o), ...at(z, a + 10, o)]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  k.put(g, mat, null);
};

/* Nose: blunt, with a heavy jaw */
cap(-7.99, 0.06, MK.umber);
shell(k, -8.0, -7.42, -176, -4, MK.soot, { off: 0.05, lift: 0.05 });
shell(k, -8.0, -7.42, 0, 180, MK.umber, { off: 0.05, lift: 0.04 });
shell(k, -7.48, -6.98, 4, 176, MK.umber, { off: 0.06, lift: 0.03 });
shell(k, -7.5, -6.2, -134, -46, MK.soot, { off: 0.08, lift: 0.08 });
pair(k, -7.48, -6.2, -44, 6, MK.umber, { off: 0.07, lift: 0.03, th: 0.13 });
shell(k, -6.3, -4.5, -134, -46, MK.soot, { off: 0.09, lift: 0.08 });
pair(k, -6.3, -4.72, -44, 5, MK.umber, { off: 0.09, lift: 0.03, th: 0.13 });
pair(k, -7.02, -6.25, 7, 26, MK.umber, { off: 0.06, lift: 0.03 });
pair(k, -6.3, -5.32, 7, 36, MK.umber, { off: 0.08, lift: 0.03 });
bolts(
  k,
  [-30, -8, 188, 210].flatMap((a) => [-7.3, -6.95, -6.6, -6.05, -5.5, -5.0].map((z) => [z, a, 0.13])),
  0.034,
);
/* Chin gun in a ball mount */
k.add(new THREE.SphereGeometry(0.42, 22, 14), MK.soot, 0, -1.42, -7.28);
k.rod(V3(0, -1.2, -7.1), V3(0, -1.1, -7.0), 0.5, MK.ti, 0.5, 24);
for (const x of [-0.12, 0.12]) {
  k.rod(V3(x, -1.46, -7.4), V3(x, -1.48, -8.1), 0.075, MK.dark, 0.065, 14);
  k.rod(V3(x, -1.48, -8.05), V3(x, -1.49, -8.72), 0.042, MK.steel, 0.04, 12);
  k.rod(V3(x, -1.49, -8.6), V3(x, -1.49, -8.8), 0.065, MK.dark, 0.06, 12);
}
k.box(0.44, 0.2, 0.4, MK.ti, 0, -1.4, -7.62);
mirror((s) => {
  // landing light and a cluster of sensors in a collar; the two sides differ
  const c = P(s, -7.72, -20, 0.08);
  if (s < 0) {
    k.rod(c, c.clone().add(V3(0, 0, -0.26)), 0.24, MK.ti, 0.22, 20);
    k.add(new THREE.SphereGeometry(0.17, 18, 12), MK.black, c.x, c.y, c.z - 0.24);
  } else
    for (const [x, y, r] of [
      [-0.1, 0.14, 0.1],
      [0.12, 0.05, 0.13],
      [-0.06, -0.12, 0.08],
    ]) {
      k.rod(
        V3(c.x + x, c.y + y, c.z + 0.05),
        V3(c.x + x, c.y + y, c.z - 0.22),
        r + 0.045,
        MK.ti,
        r + 0.03,
        16,
      );
      k.add(new THREE.SphereGeometry(r, 16, 10), MK.black, c.x + x, c.y + y, c.z - 0.2);
    }
  // tow rings, cheek vents, a repaired plate
  k.add(new THREE.TorusGeometry(0.11, 0.035, 8, 16), MK.steel, ...P(s, -7.6, -52, 0.12));
  for (let i = 0; i < 6; i++)
    k.bar(
      P(s, -5.7 + i * 0.13, -30, 0.2),
      P(s, -5.7 + i * 0.13, -14, 0.2),
      V3(s, 0, 0.6),
      0.09,
      0.05,
      MK.dark,
    );
});
shell(k, -6.02, -5.3, 186, 214, MK.rust, { off: 0.2, lift: 0.02, th: 0.05 });

/* Middle: collar, roof ridge, ribs between the wing bays, deep lower hull */
shell(k, -4.62, -3.62, 36, 144, MK.umber, { off: 0.08, lift: 0.14, th: 0.14 });
pair(k, -4.8, -3.1, -44, 5, MK.umber, { off: 0.1, lift: 0.1, th: 0.13 });
for (const [z, m] of [
  [-3.72, MK.umber],
  [-2.2, MK.bone],
  [-0.68, MK.umber],
  [0.84, MK.umber],
])
  shell(k, z, z + 1.64, 64, 116, m, { off: 0.1, lift: 0.14, th: 0.14 });
const mid = [-3.88, -1.84, 0.24, 2.18];
for (const z of mid) pair(k, z - 0.15, z + 0.15, 6, 63, MK.soot, { off: 0.12, lift: 0, th: 0.5 });
pair(k, -3.8, 2.3, 58, 66, MK.ti, { off: 0.08, lift: 0, th: 0.24 });
pair(k, -3.8, 2.3, 5, 13, MK.umber, { off: 0.12, lift: 0, th: 0.3 });
// shoulder armour: curved plates that fall over the wing roots from the ridge
for (let i = 0; i < 3; i++)
  pair(k, mid[i] + 0.12, mid[i + 1] - 0.12, 47, 66, i == 1 ? MK.bone : MK.umber, {
    off: 0.42,
    lift: 0.05,
    th: 0.09,
  });
pair(k, -3.2, -1.1, -46, 4, MK.umber, { off: 0.12, lift: 0.08, th: 0.13 });
pair(k, -1.2, 1.25, -46, 4, MK.umber, { off: 0.12, lift: 0.06, th: 0.13 });
pair(k, 1.15, 2.9, -46, 4, MK.umber, { off: 0.12, lift: 0.1, th: 0.13 });
for (const [a, b] of [
  [-4.6, -2.4],
  [-2.5, -0.3],
  [-0.4, 1.8],
  [1.7, 3.4],
])
  shell(k, a, b, -135, -45, MK.soot, { off: 0.09, lift: 0.08 });
/* Row of cooling gills on the ridge */
for (let i = 0; i < 9; i++) {
  const z = -3.3 + i * 0.56,
    p = at(z, 90, 0.2);
  k.box(0.72 - Math.abs(i - 4) * 0.05, 0.3, 0.07, MK.soot, 0, p.y + 0.08, z, 0.75);
  for (const s of [-1, 1]) k.box(0.05, 0.3, 0.42, MK.ti, s * 0.4, p.y + 0.05, z);
}
mirror((s) => {
  // cabin door on each side, with a frame, a rail, a handle and a small window
  const m = (z, a) => P(s, z, a, 0.26);
  shell(k, -0.42, 1.0, s > 0 ? -41 : 221, s > 0 ? -1 : 181, MK.bone, { off: 0.21, lift: 0.0, th: 0.06 });
  for (const [a, b] of [
    [
      [-0.5, -43],
      [-0.5, 1],
    ],
    [
      [1.08, -43],
      [1.08, 1],
    ],
    [
      [-0.5, 1.5],
      [1.08, 1.5],
    ],
    [
      [-0.5, -43],
      [1.08, -43],
    ],
  ])
    k.bar(m(...a), m(...b), V3(s, 0, 0), 0.1, 0.09, MK.ti);
  k.rod(P(s, -1.9, 2.5, 0.34), P(s, 1.2, 2.5, 0.34), 0.04, MK.steel);
  k.rod(P(s, 0.05, -18, 0.36), P(s, 0.45, -18, 0.36), 0.03, MK.steel);
  k.box(0.05, 0.36, 0.5, MK.black, ...P(s, 0.25, -7, 0.27));
  // steps and grab rails
  for (let i = 0; i < 3; i++)
    k.rod(P(s, 1.3, -40 + i * 13, 0.26), P(s, 1.62, -40 + i * 13, 0.26), 0.028, MK.steel);
  // hydraulic box, louvres and lines in front of the door
  shell(k, -2.9, -1.7, s > 0 ? -34 : 214, s > 0 ? -8 : 188, MK.soot, { off: 0.2, lift: 0.0, th: 0.05 });
  for (let i = 0; i < 7; i++)
    k.bar(
      P(s, -2.8 + i * 0.16, -31, 0.27),
      P(s, -2.8 + i * 0.16, -11, 0.27),
      V3(s, 0, 0.9),
      0.12,
      0.035,
      MK.ti,
    );
  shell(k, 1.75, 2.6, s > 0 ? -35 : 215, s > 0 ? -12 : 192, MK.rust, { off: 0.21, lift: 0.0, th: 0.05 });
  for (let i = 0; i < 4; i++) {
    const L = [-3.6, -2.0, -0.9, 0.1, 1.1, 2.1].map((z) => P(s, z, 20 + i * 2.4, -0.3 + (i % 2) * 0.05));
    for (let j = 0; j < 5; j++) k.rod(L[j], L[j + 1], 0.045, [MK.steel, MK.brz, MK.rub, MK.brz][i], 0.045, 8);
  }
  for (let z = -4.5; z < 2.8; z += 0.42)
    for (const a of [-1, -43]) k.rod(P(s, z, a, 0.17), P(s, z, a, 0.25), 0.036, MK.steel, 0.036, 6);
  // air scoops behind the wings
  const q = P(s, 2.75, 52, 0.12);
  k.box(0.75, 0.42, 0.9, MK.umber, q.x, q.y + 0.05, q.z, 0.12, 0, -s * 0.5);
  for (let i = 0; i < 5; i++)
    k.box(0.62, 0.025, 0.05, MK.ti, q.x, q.y - 0.1 + i * 0.075, q.z - 0.46, 0.12, 0, -s * 0.5);
});
k.box(0.5, 0.06, 0.9, MK.dark, 0, at(1.6, 90, 0.28).y, 1.6);

/* Rear body: rings of armour in two tones, each one under the next, with cooling slots below */
for (let i = 0; i < 6; i++) {
  const z = 2.42 + i * 0.82;
  shell(k, z, z + 0.96, -56, 236, i % 2 ? MK.bone : MK.umber, {
    off: 0.04,
    lift: 0.17 - i * 0.012,
    th: 0.13,
  });
  shell(k, z + 0.02, z + 0.4, -56, 236, MK.soot, { off: 0.1, lift: 0.0, th: 0.05 });
  for (let j = 0; j < 5; j++)
    k.bar(
      at(z + 0.14 + j * 0.13, -122, 0.02),
      at(z + 0.14 + j * 0.13, -58, 0.02),
      V3(0, -1, 0),
      0.04,
      0.16,
      MK.heat,
      [0.6, 0.6, 0.6],
    );
  bolts(
    k,
    [90, 62, 118, 32, 148, 2, 178, -26, 206].map((a) => [z + 0.83, a, 0.17]),
    0.032,
  );
}
/* Tail end: two boosters, set back in a scorched box */
cap(7.62, -0.1, MK.heat);
const hot = new THREE.MeshBasicMaterial({ color: 0 }),
  flames = [];
export const NOZ = [0.42, 0.3]; // x and y of a booster
mirror((s) => {
  const x = s * NOZ[0],
    y = NOZ[1];
  k.rod(V3(x, y, 7.3), V3(x, y, 8.02), 0.4, MK.heat, 0.33, 18, (a, b, z) => {
    const t = (z - 7.3) / 0.7;
    return [1.15 - 0.5 * t, 0.95 - 0.35 * t, 0.85 + 0.25 * t];
  });
  k.add(new THREE.TorusGeometry(0.35, 0.05, 8, 24), MK.ti, x, y, 7.98);
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    k.box(
      0.16,
      0.035,
      0.3,
      MK.heat,
      x + sin(a) * 0.33,
      y + cos(a) * 0.33,
      8.12,
      0.12 * cos(a),
      -0.12 * sin(a),
      -a,
      [0.7, 0.6, 0.75],
    );
  }
  const g = noMask(add(live, new THREE.CircleGeometry(0.31, 20), hot, x, y, 7.9));
  g.receiveShadow = false;
  flames.push(
    plume(live, x, y, 8.2, 0.24, 0.24, { len: 0.42, core: [2.2, 1.5, 1.0], tail: [2.4, 0.7, 0.16] }),
  );
  lamp(live, ...P(s, 2.05, 36, 0.32), [2.2, 0.9, 0.14], 0, 0.045);
  lamp(live, ...P(s, -4.4, -38, 0.26), [2.2, 0.9, 0.14], 0, 0.045);
});
// armour lips above and below the nozzles
for (const [y, r] of [
  [0.98, -0.12],
  [-0.4, 0.12],
])
  k.box(1.9, 0.12, 0.75, MK.soot, 0, y, 7.75, r);
for (const s of [-1, 1]) k.box(0.12, 1.3, 0.75, MK.soot, s * 0.94, 0.3, 7.75, 0, s * 0.1);
lamp(live, 0, 2.98, 0.6, [4, 1.5, 0.2], 1, 0.065);
lamp(live, 0, 1.18, 7.9, [4, 1.5, 0.2], 1, 0.05);
{
  // landing light: warm white, only bright when it is dark
  const c = at(-7.72, 200, 0.08);
  lamp(live, c.x, c.y, c.z - 0.36, [2.6, 2.3, 1.8], 2, 0.13);
}
export const setBoost = (a, e) => {
  flames.forEach((f) => f.set(a * 0.8));
  hot.color.setRGB(0.05 + 0.12 * e + 1.6 * a, 0.012 + 0.5 * a * a, 0.004 + 0.16 * a ** 3);
};

/* Two short stabilisers that grow out of the rear armour, with moving rear parts */
export const makeFins = (par) =>
  [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 1.25, 1.28, 7.0);
    foil([s * 0.12, 0.08, 0], 0.6, [s * 1.45, 0.82, 0.32], 0.36, 0.07, MK.bone, g);
    g.ax = V3(s * 1.33, 0.74, 0.3).normalize();
    par.add(g);
    g.traverse((o) => o.geometry && whiten(o.geometry));
    return g;
  });
mirror((s) => {
  foil([s * 1.1, 1.18, 5.2], 1.85, [s * 2.72, 2.08, 6.5], 0.84, 0.085, MK.umber, hull);
  k.rod(V3(s * 1.0, 1.05, 5.5), V3(s * 1.75, 1.5, 6.0), 0.15, MK.ti, 0.08, 10);
  k.rod(V3(s * 0.95, 1.4, 6.0), V3(s * 1.5, 1.52, 7.1), 0.04, MK.steel);
});
k.build(hull);
hull.add(beds);
hull.traverse((o) => o.geometry && !o.geometry.attributes.color && whiten(o.geometry));
function whiten(g) {
  if (g.attributes.color) return;
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
  );
}
void WING;
