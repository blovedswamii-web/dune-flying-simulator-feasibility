/* AH-64E Apache, built to the public dimensions: rotor 14.63 m, wing span 5.23 m, four-blade scissor tail rotor */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../core/util.js';
import { craft, lamp, mat, pilot } from './parts.js';
import { Kit, MT } from './sirocco/kit.js';
import { blade, both, dress, draw, label, paint, skin } from './skin.js';
import { AH64 } from './heli/config.js';
import { makeHead, makeRotor } from './heli/rotor.js';
import { screen } from './heli/panel.js';

export const body7 = new THREE.Group();
body7.visible = false;
craft.add(body7);
export const FOOT7 = 2.0;
const GREEN = '#3f4239';
const SEC = [
  [-4.95, 0.3, -0.26, -0.78, -0.5, 3, 3],
  [-4.75, 0.38, -0.12, -0.9, -0.48, 3.4, 3.2],
  [-4.35, 0.46, 0.0, -1.02, -0.45, 4, 3.6],
  [-3.6, 0.54, 0.03, -1.12, -0.42, 4.4, 4],
  [-2.6, 0.6, 0.1, -1.17, -0.38, 4.6, 4],
  [-1.7, 0.64, 0.34, -1.19, -0.3, 4.6, 4],
  [-1.1, 0.66, 0.5, -1.2, -0.24, 4.6, 4],
  [0.9, 0.66, 0.52, -1.18, -0.2, 4.4, 4],
  [1.8, 0.58, 0.52, -0.98, -0.1, 4, 3.6],
  [2.8, 0.44, 0.52, -0.58, 0.02, 3.2, 3],
  [4.2, 0.34, 0.48, -0.28, 0.1, 2.7, 2.7],
  [6.4, 0.29, 0.44, -0.13, 0.15, 2.5, 2.5],
  [7.8, 0.25, 0.42, -0.06, 0.18, 2.5, 2.5],
  [8.6, 0.18, 0.4, 0.0, 0.2, 2.4, 2.4],
  [9.05, 0.07, 0.32, 0.1, 0.21, 2.2, 2.2],
];
/* Electronics bays along both sides of the front */
const BAY = [
  [-4.35, 0.03, -0.42, -0.72, -0.57, 3, 3],
  [-4.05, 0.17, -0.27, -0.86, -0.56, 4, 4],
  [-3.4, 0.27, -0.2, -0.95, -0.56, 5, 5],
  [-0.9, 0.3, -0.14, -0.98, -0.55, 5, 5],
  [-0.35, 0.24, -0.18, -0.94, -0.55, 4, 4],
  [0.25, 0.05, -0.36, -0.76, -0.55, 3, 3],
];
/* Gearbox fairing behind the rear seat */
const ROOF = [
  [-1.72, 0.34, 1.22, 0.2, 0.6, 4, 4],
  [-1.35, 0.46, 1.3, 0.2, 0.62, 4, 4],
  [-0.7, 0.56, 1.34, 0.2, 0.64, 3.8, 3.8],
  [0.6, 0.56, 1.32, 0.2, 0.64, 3.6, 3.6],
  [1.5, 0.48, 1.14, 0.2, 0.6, 3.2, 3.2],
  [2.5, 0.32, 0.82, 0.2, 0.5, 2.8, 2.8],
  [3.4, 0.14, 0.58, 0.2, 0.42, 2.4, 2.4],
];
const NAC = [
  [-0.98, 0.28, 1.06, 0.5, 0.78, 2.2, 2.2],
  [-0.84, 0.35, 1.14, 0.42, 0.78, 2.3, 2.3],
  [-0.4, 0.39, 1.19, 0.37, 0.78, 2.7, 2.7],
  [0.9, 0.39, 1.18, 0.38, 0.78, 2.9, 2.9],
  [1.5, 0.36, 1.13, 0.43, 0.78, 3.2, 3.2],
  [1.75, 0.33, 1.1, 0.46, 0.78, 3.4, 3.4],
];
const B = (z0, y0, z1, y1) => [
  [z0, y0],
  [z1, y0],
  [z1, y1],
  [z0, y1],
];
const side = draw(-5.2, 9.6, -1.5, 2.2, 276, (p) => {
  p.fill(GREEN);
  for (let k = 0; k < 120; k++)
    p.stain(
      -5 + ((k * 1.37) % 14.4),
      -1.4 + ((k * 0.77) % 3.2),
      0.25 + (k % 7) * 0.09,
      k % 2 ? '18,18,13' : '118,116,94',
      0.1,
    );
  for (const z of [-4.35, -1.1, 1.0, 1.9, 2.9, 3.9, 4.9, 5.9, 6.9, 7.8]) {
    p.line(
      [
        [z, -1.25],
        [z, 0.55],
      ],
      '#00000070',
      0.01,
    );
    p.rivets([z + 0.035, -1.2], [z + 0.035, 0.5], 0.045);
    p.rivets([z - 0.035, -1.2], [z - 0.035, 0.5], 0.045);
  }
  // bay doors with latches
  for (const [a, b] of [
    [-3.95, -3.2],
    [-3.14, -2.3],
    [-2.24, -1.4],
    [-1.34, -0.5],
  ]) {
    p.panel(B(a, -0.9, b, -0.26), 0.05, '#000000a0', 0.07);
    for (const z of [a + 0.15, b - 0.15]) p.area(B(z - 0.03, -0.32, z + 0.03, -0.27), '#14161688', 0.01);
    for (let i = 0; i < 4; i++) p.area(B(b - 0.34, -0.84 + i * 0.05, b - 0.1, -0.82 + i * 0.05), '#0f1011aa');
  }
  p.area(B(-3.4, -0.1, -0.4, -0.04), '#2a2d27', 0.02);
  // hand holds and steps
  for (const z of [-3.3, -2.0]) p.area(B(z, -0.14, z + 0.18, -0.02), '#131515', 0.03);
  p.panel(B(-0.25, 0.48, 0.85, 1.12), 0.05, '#000000a0');
  p.panel(B(0.95, 0.5, 1.45, 1.06), 0.04);
  p.panel(B(-1.3, 0.66, -0.72, 1.18), 0.05);
  p.panel(B(1.15, -0.7, 1.75, -0.1), 0.05);
  p.panel(B(2.0, -0.35, 2.7, 0.2), 0.05);
  p.panel(B(3.1, -0.08, 3.7, 0.28), 0.04);
  p.panel(B(5.1, -0.02, 5.7, 0.26), 0.04);
  p.line(
    [
      [1.1, 0.34],
      [8.8, 0.34],
    ],
    '#00000058',
    0.009,
  );
  p.rivets([1.1, 0.31], [8.8, 0.31], 0.06);
  for (const y of [0.7, 1.1, 1.5]) p.rivets([7.6 + y * 0.55, y], [9.1 + y * 0.2, y], 0.06);
  p.line(
    [
      [8.55, 0.4],
      [9.3, 1.8],
    ],
    '#00000060',
    0.01,
  );
  p.text('DANGER', 7.35, 0.18, 0.07, '#8f8a62b0');
  p.stain(2.3, 0.7, 0.8, '10,9,8', 0.7, 1.7);
  p.stain(3.5, 0.45, 0.9, '12,11,10', 0.5, 2.4);
  p.stain(-0.9, 0.78, 0.3, '14,13,12', 0.5);
  p.stain(-2.6, -1.1, 0.5, '12,11,10', 0.6, 1.6); // gun smoke
});
const top = draw(-5.2, 9.6, 0, 2.7, 276, (p) => {
  p.fill(GREEN);
  for (let k = 0; k < 50; k++)
    p.stain(-5 + ((k * 1.71) % 14), (k * 0.37) % 2.4, 0.45, k % 2 ? '18,18,12' : '110,106,84', 0.1);
  for (const z of [-1.1, 1.0, 1.9, 2.9, 3.9, 4.9, 5.9, 6.9, 7.8]) {
    p.line(
      [
        [z, 0],
        [z, 0.8],
      ],
      '#00000066',
      0.01,
    );
    p.rivets([z + 0.035, 0], [z + 0.035, 0.8]);
  }
  p.panel(B(-0.4, 0.08, 0.5, 0.48), 0.05);
  for (let i = 0; i < 9; i++) p.area(B(1.05 + i * 0.1, 0.08, 1.1 + i * 0.1, 0.3), '#0c0d0e');
  // wings
  p.area(B(-0.3, 0.75, 0.6, 1.35), '#2b2e28b0', 0.04);
  p.line(
    [
      [0.42, 0.7],
      [0.42, 2.6],
    ],
    '#00000080',
    0.012,
  );
  for (const x of [0.95, 1.6, 2.3]) {
    p.line(
      [
        [-0.5, x],
        [0.85, x],
      ],
      '#00000060',
      0.009,
    );
    p.rivets([-0.45, x + 0.04], [0.8, x + 0.04], 0.05);
  }
  p.text('NO STEP', 0.66, 1.95, 0.07, '#8f8a62a0');
  p.stain(2.4, 0.8, 0.9, '10,9,8', 0.65, 1.7);
});
const art = paint({ side, top, rough: 0.74, metal: 0.05, dust: 0.28 });
const d = dress(
  body7,
  [
    skin(SEC, { seg: 56, sub: 6 }),
    skin(BAY, { x: 0.62, mirror: true, seg: 36 }),
    skin(ROOF, { seg: 44 }),
    skin(NAC, { x: 1.02, mirror: true, seg: 36, cap: false }),
    both(blade([0.55, -0.1, -0.52], 1.4, [2.56, -0.02, -0.34], 1.06, 0.15)),
    blade([0, 0.15, 7.6], 1.6, [0, 1.82, 8.62], 0.86, 0.16),
  ],
  art,
);
d.glass.visible = false; // the canopy has its own glass

const OL = mat(0x3c3f36, 0.72, 0.08);
OL.vertexColors = true;
/* Stepped canopy of flat panes: front seat for the gunner, rear seat for the pilot */
const RB = [
    // z, height and half width of the lower frame, height and half width of the upper frame
    [-4.42, -0.02, 0.42, -0.02, 0.42],
    [-3.78, 0.0, 0.5, 0.56, 0.31],
    [-3.05, 0.05, 0.56, 0.68, 0.33],
    [-2.55, 0.12, 0.59, 1.16, 0.32],
    [-1.68, 0.32, 0.62, 1.26, 0.35],
  ],
  lo = (i, s) => V3(s * RB[i][2], RB[i][1], RB[i][0]),
  hi = (i, s) => V3(s * RB[i][4], RB[i][3], RB[i][0]),
  gp = [],
  quad = (a, b, c, d) => gp.push(...a, ...b, ...c, ...a, ...c, ...d),
  fr = new Kit(),
  bar = (a, b, w = 0.07) => {
    const n = a
      .clone()
      .add(b)
      .multiplyScalar(0.5)
      .sub(V3(0, 0.1, (a.z + b.z) / 2))
      .normalize();
    fr.bar(a, b, n, w, 0.05, OL);
  };
for (let i = 0; i < 4; i++) {
  quad(hi(i, -1), hi(i, 1), hi(i + 1, 1), hi(i + 1, -1));
  for (const s of [-1, 1]) {
    i ? quad(lo(i, s), lo(i + 1, s), hi(i + 1, s), hi(i, s)) : gp.push(...lo(0, s), ...lo(1, s), ...hi(1, s));
    bar(lo(i, s), lo(i + 1, s), 0.09);
    bar(hi(i, s), hi(i + 1, s), 0.075);
    if (i) bar(lo(i, s), hi(i, s), i == 2 ? 0.11 : 0.07);
  }
  bar(hi(i, -1), hi(i, 1), 0.07);
}
for (const s of [-1, 1]) bar(lo(4, s), hi(4, s), 0.1);
bar(hi(4, -1), hi(4, 1), 0.1);
const gg = new THREE.BufferGeometry();
gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
gg.computeVertexNormals();
export const glass7 = new THREE.Mesh(
  gg,
  new THREE.MeshPhysicalMaterial({
    color: 0x0b1315,
    roughness: 0.04,
    metalness: 0.2,
    transparent: true,
    opacity: 0.5,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
glass7.renderOrder = 11;
body7.add(glass7);
fr.build(body7);

/* Rotors */
export const main7 = makeRotor({
  R: AH64.R,
  c: AH64.c,
  N: 4,
  root: 1.3,
  hinge: 0.35,
  tip: [0.06, 0.24],
  color: 0x1c1e1f,
});
main7.group.position.set(...AH64.hub);
main7.group.rotation.x = -AH64.shaft;
makeHead(main7, { arm: 1.4, mast: 0.75 });
body7.add(main7.group);
export const tail7 = makeRotor({
  R: 1.4,
  c: 0.254,
  N: 4,
  angs: [0, 0.96, PI, PI + 0.96], // 55 degrees between the pairs: quieter than 90
  root: 0.25,
  hinge: 0.1,
  tip: [0.1, 0],
  twist: 0.6,
  mark: 1,
  color: 0x1c1e1f,
});
tail7.group.position.set(...AH64.tail.p);
tail7.group.rotation.z = PI / 2;
{
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 16), MT.steel, 0, 0, 0);
  k.box(0.62, 0.05, 0.12, MT.ti, 0, 0.06, 0);
  k.box(0.62, 0.05, 0.12, MT.ti, 0, -0.06, 0, 0, 0.96, 0);
  k.build(tail7.spin);
}
body7.add(tail7.group);
export const stab7 = new THREE.Group();
stab7.position.set(0, -0.04, 8.45);
const sh = new THREE.Mesh(both(blade([0.05, 0, -0.3], 1.0, [1.7, 0, -0.16], 0.78, 0.12)), OL);
sh.geometry.setAttribute(
  'color',
  new THREE.BufferAttribute(new Float32Array(sh.geometry.attributes.position.count * 3).fill(1), 3),
);
sh.castShadow = sh.receiveShadow = true;
stab7.add(sh);
body7.add(stab7);

/* Radar dome on the mast, above the rotor. It does not turn */
const dome = new THREE.Mesh(
  new THREE.LatheGeometry(
    [
      [0, -0.3],
      [0.3, -0.3],
      [0.52, -0.25],
      [0.66, -0.12],
      [0.7, 0.02],
      [0.66, 0.15],
      [0.5, 0.27],
      [0.26, 0.33],
      [0, 0.34],
    ].map((q) => new THREE.Vector2(...q)),
    48,
  ),
  mat(0x44473d, 0.6, 0.05),
);
dome.castShadow = dome.receiveShadow = true;
dome.position.set(0, AH64.hub[1] + 0.78, AH64.hub[2] - 0.06);
body7.add(dome);

const k = new Kit();
k.add(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 16), MT.dark, 0, AH64.hub[1] + 0.3, AH64.hub[2] - 0.03);
k.add(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 24), OL, 0, AH64.hub[1] + 0.44, AH64.hub[2] - 0.05);
k.add(new THREE.BoxGeometry(0.24, 0.16, 0.2), MT.dark, 0, AH64.hub[1] + 1.18, AH64.hub[2] - 0.06);
/* Engines: intakes, and exhausts in three ducts that mix the gas with cool air */
for (const s of [-1, 1]) {
  k.add(new THREE.TorusGeometry(0.29, 0.035, 10, 32), MT.ti, s * 1.02, 0.78, -0.99);
  k.add(new THREE.CircleGeometry(0.28, 28), MT.rub, s * 1.02, 0.78, -0.93, 0, PI, 0);
  k.add(new THREE.ConeGeometry(0.12, 0.3, 18), OL, s * 1.02, 0.78, -1.05, -PI / 2);
  for (let i = 0; i < 3; i++) {
    const a = V3(s * (0.84 + i * 0.19), 0.78, 1.7),
      b = V3(s * (0.95 + i * 0.32), 0.86, 2.55 - i * 0.16);
    k.bar(a, b, V3(0, 1, 0), 0.18, 0.5, OL);
    k.box(0.17, 0.42, 0.03, MT.rub, b.x, b.y, b.z + 0.085, 0, s * 0.25, 0);
    for (let j = 0; j < 5; j++)
      k.box(
        0.2,
        0.012,
        0.6,
        MT.heat,
        (a.x + b.x) / 2,
        0.64 + j * 0.09,
        (a.z + b.z) / 2,
        0,
        s * (0.12 + i * 0.14),
        0,
      );
  }
  // main wheels on trailing arms
  k.rod(V3(s * 0.62, -0.98, -2.3), V3(s * 0.92, -FOOT7 + 0.35, -1.56), 0.085, OL, 0.065);
  k.rod(V3(s * 0.64, -0.45, -1.35), V3(s * 0.84, -1.2, -1.5), 0.07, OL);
  k.rod(V3(s * 0.84, -1.2, -1.5), V3(s * 0.9, -FOOT7 + 0.42, -1.56), 0.045, MT.steel);
  // pylons, launch rails and missiles
  for (const x of [1.5, 2.28]) {
    k.box(0.14, 0.34, 1.0, OL, s * x, -0.33, 0.12);
    k.box(0.1, 0.1, 1.5, MT.dark, s * x, -0.53, 0.05);
    for (const a of [-1, 1])
      for (const b of [0, 1]) {
        k.box(0.05, 0.07, 1.55, MT.dark, s * x + a * 0.19, -0.56 - b * 0.34, 0.05);
        k.bar(
          V3(s * x, -0.5, 0.3),
          V3(s * x + a * 0.19, -0.56 - b * 0.34, 0.3),
          V3(0, 0, 1),
          0.07,
          0.3,
          MT.dark,
        );
      }
  }
  // wing-tip sensor and light
  k.box(0.12, 0.12, 0.5, MT.dark, s * 2.62, -0.02, 0.1);
  // tail wheel fork
  k.bar(V3(s * 0.08, -1.5, 8.98), V3(s * 0.08, -FOOT7 + 0.2, 9.04), V3(s, 0, 0), 0.07, 0.03, OL);
  k.rod(V3(s * 0.16, 0.1, 8.25), V3(s * 0.03, -1.45, 8.97), 0.05, OL);
  // missile warning, chaff, aerials
  k.add(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 14), MT.dark, s * 0.94, -0.3, -3.75, 0, 0, s * -1.2);
  k.box(0.1, 0.26, 0.3, MT.dark, s * 0.34, 0.1, 6.2);
}
k.rod(V3(0, 0.0, 8.8), V3(0, -1.45, 8.97), 0.045, MT.steel);
k.add(new THREE.SphereGeometry(0.2, 18, 12), OL, -0.05, 1.3, 8.95);
k.rod(V3(-0.05, 1.3, 8.95), V3(-0.5, 1.3, 8.95), 0.09, MT.dark);
for (const [y, z, h] of [
  [0.44, 4.2, 0.3],
  [0.42, 5.6, 0.26],
  [-1.2, 0.4, -0.28],
])
  k.bar(V3(0, y, z), V3(0, y + h, z + 0.12), V3(1, 0, 0), 0.16, 0.018, OL);
k.bar(V3(0, 1.28, -1.9), V3(0, 1.62, -1.75), V3(1, 0, 0), 0.1, 0.02, MT.dark); // wire cutter
k.bar(V3(0, -1.0, -4.3), V3(0, -1.3, -4.15), V3(1, 0, 0), 0.1, 0.02, MT.dark);
k.rod(V3(0.3, 0.66, -3.1), V3(0.42, 0.78, -3.25), 0.012, MT.steel);
k.build(body7);

/* The sixteen missiles. The ones that are gone are hidden */
export const rails = [];
for (let n = 0; n < 4; n++)
  for (const s of [-1, 1])
    for (const x of [2.28, 1.5]) {
      const g = new THREE.Group(),
        q = new Kit();
      q.add(new THREE.CylinderGeometry(0.089, 0.089, 1.38, 16), OL, 0, 0, 0, PI / 2);
      q.add(new THREE.SphereGeometry(0.089, 16, 10), MT.rub, 0, 0, -0.69);
      q.add(new THREE.CylinderGeometry(0.091, 0.091, 0.05, 16), MT.brz, 0, 0, -0.42, PI / 2);
      for (let i = 0; i < 4; i++) {
        q.box(
          0.17,
          0.008,
          0.28,
          MT.dark,
          cos(i * 1.571 + 0.785) * 0.13,
          sin(i * 1.571 + 0.785) * 0.13,
          0.55,
          0,
          0,
          i * 1.571 + 0.785,
        );
        q.box(
          0.09,
          0.008,
          0.1,
          MT.dark,
          cos(i * 1.571 + 0.785) * 0.1,
          sin(i * 1.571 + 0.785) * 0.1,
          -0.3,
          0,
          0,
          i * 1.571 + 0.785,
        );
      }
      q.build(g);
      g.position.set(s * x + (n % 2 ? 0.19 : -0.19), -0.69 - (n > 1 ? 0.34 : 0), -0.05);
      body7.add(g);
      rails.push(g);
    }
/* Chin gun: turns to the side, and lifts */
export const gun7 = new THREE.Group(),
  barrel7 = new THREE.Group();
gun7.position.set(0, -1.12, -3.0);
gun7.add(barrel7);
barrel7.position.y = -0.22;
{
  const a = new Kit(),
    b = new Kit();
  a.add(new THREE.CylinderGeometry(0.3, 0.26, 0.12, 24), MT.dark, 0, 0, 0);
  for (const s of [-1, 1]) a.bar(V3(s * 0.19, 0, 0), V3(s * 0.17, -0.34, 0), V3(s, 0, 0), 0.26, 0.05, OL);
  b.box(0.22, 0.24, 0.66, MT.dark, 0, 0, 0.02);
  b.box(0.3, 0.13, 0.3, OL, 0, 0.1, 0.2);
  b.rod(V3(0, -0.02, -0.3), V3(0, -0.02, -1.35), 0.032, MT.rub, 0.027);
  b.rod(V3(0, -0.02, -1.3), V3(0, -0.02, -1.48), 0.045, MT.dark, 0.045);
  for (const s of [-1, 1]) b.rod(V3(s * 0.07, 0.05, -0.3), V3(s * 0.05, 0.0, -0.95), 0.016, MT.steel);
  for (const z of [-0.55, -0.75, -0.95])
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), MT.steel, 0, -0.02, z, PI / 2);
  for (let i = 0; i < 9; i++)
    a.box(0.16, 0.07, 0.05, MT.brz, 0.3 - i * 0.012, -0.02 - i * 0.035, 0.28 + i * 0.03, 0.4); // feed chute
  a.build(gun7);
  b.build(barrel7);
}
body7.add(gun7);
/* Nose sensors: day sight and night sight below, the pilot's night sight on top */
export const sight7 = new THREE.Group(),
  night7 = new THREE.Group();
sight7.position.set(0, -0.6, -5.08);
night7.position.set(0, -0.19, -5.0);
{
  const a = new Kit(),
    b = new Kit(),
    G = new THREE.CylinderGeometry(0.29, 0.29, 0.5, 28);
  a.add(G, OL, 0, 0, 0);
  a.box(0.26, 0.44, 0.5, OL, 0.31, 0, 0);
  a.box(0.26, 0.44, 0.5, OL, -0.31, 0, 0);
  a.box(0.2, 0.3, 0.03, MT.rub, -0.31, 0.02, -0.26);
  a.box(0.2, 0.3, 0.03, MT.rub, 0.31, 0.02, -0.26);
  a.add(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 18), MT.brz, 0.31, 0.06, -0.28, PI / 2);
  a.box(0.05, 0.4, 0.05, MT.steel, 0, 0, -0.29);
  b.add(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 22), OL, 0, 0, 0);
  b.box(0.24, 0.22, 0.26, OL, 0, 0.08, -0.02);
  b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18), MT.rub, 0, 0.09, -0.155, PI / 2);
  a.build(sight7);
  b.build(night7);
}
body7.add(sight7, night7);
export const wheels7 = [
  [-1.02, -1.55, 0.33, 0.22],
  [1.02, -1.55, 0.33, 0.22],
  [0, 9.04, 0.2, 0.13],
].map(([x, z, r, w]) => {
  const g = new THREE.Group(),
    q = new Kit();
  q.add(new THREE.TorusGeometry(r * 0.72, r * 0.3, 12, 28), MT.rub, 0, 0, 0, 0, PI / 2, 0);
  q.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.8, 20), MT.ti, 0, 0, 0, 0, 0, PI / 2);
  q.build(g);
  g.position.set(x, -FOOT7 + r, z);
  g.r = r;
  body7.add(g);
  return g;
});

/* Two cockpits, one behind and above the other */
export const cab7 = new THREE.Group();
body7.add(cab7);
const c = new Kit();
for (const [z, y] of [
  [-3.2, 0],
  [-1.95, 0.5],
]) {
  c.box(0.98, 0.05, 1.2, MT.dark, 0, y - 0.72, z - 0.1);
  c.box(0.9, 0.34, 0.22, MT.dark, 0, y - 0.16, z - 0.68, -0.15);
  c.box(0.96, 0.05, 0.34, MT.rub, 0, y + 0.03, z - 0.66, 0.06);
  for (const s of [-1, 1]) {
    c.box(0.16, 0.34, 0.95, MT.dark, s * 0.44, y - 0.44, z - 0.1);
    for (let i = 0; i < 12; i++)
      c.box(
        0.025,
        0.025,
        0.03,
        i % 4 ? MT.ti : MT.brz,
        s * (0.4 + (i % 2) * 0.06),
        y - 0.265,
        z - 0.5 + i * 0.07,
      );
  }
  c.box(0.44, 0.1, 0.42, MT.rub, 0, y - 0.42, z + 0.05);
  c.box(0.46, 0.86, 0.1, MT.dark, 0, y - 0.02, z + 0.3, 0.1);
}
// armour glass between the two seats
c.box(0.66, 0.05, 0.05, OL, 0, 0.64, -2.76);
c.build(cab7);
screen(cab7, 0, -0.24, 0.33, -2.505, 0.24, -0.15);
screen(cab7, 1, 0.24, 0.33, -2.505, 0.24, -0.15);
screen(cab7, 2, 0, 0.33, -2.503, 0.21, -0.15);
screen(cab7, 2, -0.24, -0.17, -3.755, 0.24, -0.15);
screen(cab7, 3, 0.24, -0.17, -3.755, 0.24, -0.15);
pilot(cab7, 0, -0.32, -3.1, 0x4a4b3c, 0x2b2d28);
pilot(cab7, 0, 0.18, -1.85, 0x4a4b3c, 0x2b2d28);
export const stick7 = new THREE.Group(),
  lever7 = new THREE.Group();
{
  const a = new Kit(),
    b = new Kit();
  stick7.position.set(0, -0.2, -2.25);
  a.rod(V3(0, 0, 0), V3(0, 0.3, 0.02), 0.016, MT.steel);
  a.rod(V3(0, 0.28, 0.02), V3(0, 0.43, -0.02), 0.028, MT.rub);
  lever7.position.set(-0.32, 0.0, -1.8);
  b.rod(V3(0, 0, 0), V3(0, 0.05, -0.36), 0.018, MT.steel);
  b.rod(V3(0, 0.045, -0.3), V3(0, 0.07, -0.48), 0.03, MT.rub);
  a.build(stick7);
  b.build(lever7);
  cab7.add(stick7, lever7);
}
for (const s of [-1, 1])
  label(body7, 'UNITED STATES ARMY', s * 0.345, 0.15, 5.0, 0.2, { ry: (s * PI) / 2 + s * -0.026, w: 2.0 });
for (const s of [-1, 1]) label(body7, '09161', s * 0.1, 0.9, 8.75, 0.14, { ry: (s * PI) / 2 });
lamp(body7, -2.7, -0.02, 0.05, [1.6, 0.05, 0.03]);
lamp(body7, 2.7, -0.02, 0.05, [0.03, 1.4, 0.25]);
lamp(body7, 0, 1.88, 9.2, [1.6, 1.6, 1.5]);
lamp(body7, 0, -1.22, 0.9, [2.4, 0.15, 0.08], 1);
export const EYE7 = [0, 0.72, -1.98];
