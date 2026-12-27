/* Fuselage: a dark skeleton, armour shells above it, vents, hatches, boosters and tail */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../../core/util.js';
import { add, foil, lamp, noMask } from '../parts.js';
import { plume } from '../../effects/plume.js';
import { BARE, Kit, MT, at, bolts, pair, shell } from './kit.js';

export const hull = new THREE.Group();
const k = new Kit(),
  mirror = (f) => [-1, 1].forEach(f);

/* Skeleton: set back below the armour, deeper at the wing roots, open at the cockpit */
{
  const p = [],
    A = 72,
    zs = [];
  for (let z = -5.3; z < 5.76; z += 0.17) zs.push(z);
  const q = (z, a) => {
    const d = a > 90 ? 180 - a : a,
      bay = z > -2.25 && z < 2.05 && d > 2 && d < 60 ? 0.32 : 0;
    return at(z, a, -0.12 - bay);
  };
  for (let i = 0; i < zs.length - 1; i++)
    for (let j = 0; j < A; j++) {
      const a = -90 + (j * 360) / A,
        b = a + 360 / A,
        m = a + 2.5,
        zc = zs[i] + 0.08;
      if (zc > -4.95 && zc < -2.45 && m > 12 && m < 168) continue;
      const [e, f, g, h] = [q(zs[i], a), q(zs[i + 1], a), q(zs[i + 1], b), q(zs[i], b)];
      p.push(...e, ...f, ...g, ...e, ...g, ...h);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  k.put(g, MT.dark, null);
}

/* Head: blunt snout, protected chin, armoured cheeks and brow */
shell(k, -5.34, -4.92, -170, -10, MT.black, { off: 0.03, lift: 0.04 });
shell(k, -5.36, -4.98, 12, 168, MT.shell, { off: 0.03, lift: 0.0 });
k.add(new THREE.CircleGeometry(0.44, 20), MT.shell, 0, -0.44, -5.33, 0, PI, 0);
pair(k, -4.98, -3.72, -48, 11, MT.shell, { off: 0.05, lift: 0.07 });
pair(k, -3.8, -2.45, -48, 11, MT.shell, { off: 0.07, lift: 0.08 });
shell(k, -4.95, -3.7, -130, -50, MT.black, { off: 0.07, lift: 0.07 });
shell(k, -3.76, -2.3, -130, -50, MT.black, { off: 0.09, lift: 0.07 });
mirror((s) => {
  // jaws: a curved armour blade over each cannon
  const J = [
    V3(s * 0.62, -0.62, -4.5),
    V3(s * 0.72, -0.78, -5.2),
    V3(s * 0.56, -0.86, -5.75),
    V3(s * 0.34, -0.86, -6.02),
  ];
  for (let i = 0; i < 3; i++) {
    k.rod(J[i], J[i + 1], [0.24, 0.2, 0.13][i], i ? MT.black : MT.shell, [0.2, 0.13, 0.05][i], 8);
    k.bar(
      J[i].clone().add(V3(s * 0.1, 0.06, 0)),
      J[i + 1].clone().add(V3(s * 0.07, 0.05, 0)),
      V3(s, 0.6, 0),
      0.16 - i * 0.03,
      0.09,
      MT.ti,
    );
  }
  k.rod(V3(s * 0.4, -0.66, -4.6), V3(s * 0.4, -0.68, -5.6), 0.085, MT.dark);
  k.rod(V3(s * 0.4, -0.68, -5.5), V3(s * 0.4, -0.7, -6.35), 0.042, MT.steel);
  for (let i = 0; i < 3; i++)
    k.rod(V3(s * 0.4, -0.7, -6.14 - i * 0.08), V3(s * 0.4, -0.7, -6.18 - i * 0.08), 0.07, MT.dark);
  // sensor cluster: three lenses in a collar, like the small eyes of an insect
  for (const [x, y, r] of [
    [0.36, -0.28, 0.11],
    [0.54, -0.4, 0.085],
    [0.3, -0.52, 0.07],
  ]) {
    k.rod(V3(s * x, y, -5.2), V3(s * x, y, -5.44), r + 0.04, MT.ti, r + 0.025, 16);
    k.add(new THREE.SphereGeometry(r, 16, 10), MT.black, s * x, y, -5.42);
  }
  // probes
  k.rod(V3(s * 0.5, -0.02, -5.1), V3(s * 0.62, 0.1, -5.75), 0.022, MT.steel, 0.016, 8);
  k.rod(V3(s * 0.62, 0.1, -5.75), V3(s * 0.6, 0.06, -6.5), 0.014, MT.steel, 0.006, 8);
  // cheek: vent, hatch, lines
  for (let i = 0; i < 5; i++) {
    const p = at(-3.3 + i * 0.13, -18, 0.15);
    k.box(0.05, 0.26, 0.05, MT.dark, s * p.x, p.y, p.z, 0.5);
  }
});

/* Thorax: collar, hunched back, ribs around each wing bay */
shell(k, -2.55, -1.75, -24, 204, MT.black, { off: 0.1, lift: 0.17, th: 0.14 });
shell(k, -2.05, -0.75, 63, 117, MT.shell, { off: 0.1, lift: 0.12, th: 0.14 });
shell(k, -0.95, 0.6, 61, 119, MT.black, { off: 0.12, lift: 0.12, th: 0.14 });
shell(k, 0.42, 1.95, 60, 120, MT.shell, { off: 0.1, lift: 0.15, th: 0.14 });
for (const z of [-2.34, -0.92, 0.52, 1.95])
  pair(k, z, z + 0.2, 2, 62, MT.ti, { off: 0.03, lift: 0, th: 0.42 });
pair(k, -2.3, 2.1, 55, 63, MT.ti, { off: 0.03, lift: 0, th: 0.2 });
pair(k, -2.3, 2.1, -2, 5, MT.ti, { off: 0.05, lift: 0, th: 0.24 });
pair(k, -2.25, -0.85, -40, -4, MT.shell, { off: 0.08, lift: 0.08 });
pair(k, -0.95, 0.55, -40, -4, MT.black, { off: 0.1, lift: 0.08 });
pair(k, 0.45, 1.9, -40, -4, MT.shell, { off: 0.08, lift: 0.1 });
shell(k, -2.3, -0.7, -138, -42, MT.shell, { off: 0.07, lift: 0.07 });
shell(k, -0.8, 0.8, -138, -42, MT.black, { off: 0.07, lift: 0.07 });
shell(k, 0.7, 2.1, -138, -42, MT.shell, { off: 0.07, lift: 0.07 });
mirror((s) => {
  // flank: louvres in a recess, a hatch with a handle, hydraulic lines, bolts
  const P = (z, a, o) => {
    const p = at(z, a, o);
    p.x *= s;
    return p;
  };
  for (let i = 0; i < 7; i++) {
    const a = P(-0.62 + i * 0.12, -30, 0.2),
      b = P(-0.62 + i * 0.12, -11, 0.2);
    k.bar(a, b, V3(s, 0, 0.9), 0.09, 0.03, MT.ti, [0.5, 0.49, 0.47]);
  }
  for (const [a, b] of [
    [-0.74, -9.5],
    [-0.74, -31.5],
  ])
    k.bar(P(a, b, 0.2), P(0.24, b, 0.22), V3(s, 0, 0), 0.05, 0.05, MT.steel);
  shell(k, 0.8, 1.5, s > 0 ? -32 : 212, s > 0 ? -13 : 193, MT.ti, { off: 0.15, lift: 0.02, th: 0.05 });
  k.rod(P(1.0, -22, 0.24), P(1.3, -22, 0.24), 0.022, MT.steel);
  shell(k, -1.95, -1.25, s > 0 ? -33 : 213, s > 0 ? -12 : 192, MT.dark, { off: 0.14, lift: 0.0, th: 0.05 });
  for (let i = 0; i < 4; i++) {
    const L = [-2.2, -1.2, 0.0, 1.1, 2.1, 3.0].map((z) => P(z, 8 + i * 2.6, -0.26 + (i % 2) * 0.03));
    for (let j = 0; j < 5; j++) k.rod(L[j], L[j + 1], 0.028, [MT.steel, MT.brz, MT.rub, MT.brz][i], 0.028, 8);
  }
  for (let z = -2.1; z < 2; z += 0.36)
    for (const a of [-7, -37]) {
      const p = P(z, a, 0.12);
      k.rod(p, P(z, a, 0.17), 0.028, MT.steel, 0.028, 6);
    }
});

/* Rear body: ring after ring of overlapping armour, open below for cooling */
for (let i = 0; i < 6; i++) {
  const z = 1.86 + i * 0.62;
  shell(k, z, z + 0.72, -52, 232, i % 2 ? MT.shell : MT.black, {
    off: 0.03,
    lift: 0.13 - i * 0.012,
    th: 0.1,
  });
  for (let j = 0; j < 5; j++) {
    const a = at(z + 0.12 + j * 0.1, -122, 0.0),
      b = at(z + 0.12 + j * 0.1, -58, 0.0);
    k.bar(a, b, V3(0, -1, 0), 0.03, 0.12, MT.heat, [0.6, 0.6, 0.6]);
  }
  bolts(k, [
    [z + 0.6, 90, 0.13],
    [z + 0.6, 60, 0.13],
    [z + 0.6, 120, 0.13],
    [z + 0.6, 25, 0.13],
    [z + 0.6, 155, 0.13],
  ]);
}
k.rod(V3(0, 0.23, 5.5), V3(0, 0.26, 6.15), 0.2, MT.ti, 0.05, 10);
k.rod(V3(0, 0.26, 6.1), V3(0, 0.26, 6.75), 0.022, MT.steel, 0.01, 8);

/* Boosters: two armoured pods with scorched nozzles */
const hot = new THREE.MeshBasicMaterial({ color: 0 }),
  flames = [];
mirror((s) => {
  const c = V3(s * 1.68, -0.12, 0);
  const ring = [
    [2.0, 0.34],
    [2.25, 0.41],
    [3.0, 0.43],
    [3.7, 0.36],
    [3.95, 0.33],
  ];
  for (let i = 0; i < 4; i++)
    k.rod(
      V3(c.x, c.y, ring[i][0]),
      V3(c.x, c.y, ring[i][0] + ring[i + 1][0] - ring[i][0]),
      ring[i][1],
      i == 3 ? MT.heat : i % 2 ? MT.black : MT.shell,
      ring[i + 1][1],
      10,
    );
  k.add(new THREE.TorusGeometry(0.34, 0.05, 8, 20), MT.ti, c.x, c.y, 2.0);
  for (let i = 0; i < 7; i++) k.box(0.03, 0.62, 0.05, MT.steel, c.x + (i - 3) * 0.085, c.y, 1.99);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    k.box(
      0.17,
      0.03,
      0.42,
      MT.heat,
      c.x + sin(a) * 0.32,
      c.y + cos(a) * 0.32,
      4.12,
      0.14 * cos(a),
      -0.14 * sin(a),
      -a,
      (x, y, z) => {
        const t = (z - 3.9) * 2;
        return [1.1 - 0.5 * t, 0.9 - 0.35 * t, 0.85 + 0.3 * t]; // blue and straw heat tint
      },
    );
  }
  for (const y of [-0.28, 0.12])
    k.bar(V3(s * 1.0, y + 0.1, 2.5), V3(s * 1.45, y, 2.7), V3(0, 1, 0), 0.4, 0.09, MT.ti);
  bolts(k, []);
  const g = noMask(add(hull, new THREE.CircleGeometry(0.29, 20), hot, c.x, c.y, 3.93));
  g.receiveShadow = false;
  flames.push(plume(hull, c.x, c.y, 4.3, 0.26, 0.26, { len: 0.62 }));
  // spine lamps, muted amber
  lamp(hull, s * 1.72, 0.32, 2.0, [2.2, 0.9, 0.14], 0, 0.035);
  lamp(hull, s * 1.24, -0.68, -3.0, [2.2, 0.9, 0.14], 0, 0.035);
});
lamp(hull, 0, 1.99, 0.55, [4, 1.5, 0.2], 1, 0.05);
lamp(hull, 0, 0.27, 6.8, [4, 1.5, 0.2], 1, 0.04);
export const setBoost = (a, e) => {
  flames.forEach((f) => f.set(a));
  hot.color.setRGB(0.05 + 0.12 * e + 2.6 * a, 0.012 + 0.9 * a * a, 0.004 + 0.35 * a ** 3);
};

/* Tail: two short, canted surfaces with moving rear parts, and a keel */
export const fins = [-1, 1].map((s) => {
  foil([s * 0.3, 0.42, 4.15], 1.35, [s * 1.75, 1.5, 5.1], 0.62, 0.075, MT.shell, hull);
  k.rod(V3(s * 0.22, 0.34, 4.3), V3(s * 0.75, 0.75, 4.55), 0.09, MT.ti, 0.05, 8);
  const g = new THREE.Group();
  g.position.set(s * 0.32, 0.43, 5.52);
  foil([s * 0.12, 0.1, 0], 0.42, [s * 1.4, 1.06, 0.22], 0.26, 0.06, MT.ti, g);
  g.ax = V3(s * 1.28, 0.96, 0.22).normalize();
  hull.add(g);
  k.rod(V3(s * 0.2, 0.55, 4.7), V3(s * 0.55, 0.68, 5.6), 0.03, MT.steel);
  return g;
});
foil([0, -0.25, 4.4], 1.1, [0, -1.05, 5.3], 0.5, 0.08, MT.shell, hull);
void BARE;
void cos;
k.build(hull);
hull.traverse(
  (o) => o.geometry && !o.geometry.attributes.color && o.material.vertexColors && whiten(o.geometry),
);
function whiten(g) {
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
  );
}
