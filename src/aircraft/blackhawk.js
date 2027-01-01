/* UH-60M Black Hawk, built to the public dimensions: rotor 16.36 m, fuselage 15.26 m, tail rotor tilted by 20 degrees */
import * as THREE from 'three';
import { PI, V3, sin } from '../core/util.js';
import { craft, lamp, mat, pilot } from './parts.js';
import { Kit, MT } from './sirocco/kit.js';
import { blade, both, dress, draw, label, paint, skin } from './skin.js';
import { UH60 } from './heli/config.js';
import { makeHead, makeRotor } from './heli/rotor.js';
import { screen } from './heli/panel.js';

export const body6 = new THREE.Group();
body6.visible = false;
craft.add(body6);
export const FOOT6 = 1.95;
const GREEN = '#41443a';
/* Fuselage, from the nose to the end of the tail boom */
const SEC = [
  [-5.0, 0.26, -0.56, -0.92, -0.74, 2.2, 2.2],
  [-4.9, 0.46, -0.42, -1.07, -0.73, 2.3, 2.3],
  [-4.62, 0.7, -0.28, -1.21, -0.7, 2.6, 2.6],
  [-4.25, 0.88, -0.17, -1.3, -0.62, 3, 3],
  [-4.0, 0.96, -0.09, -1.34, -0.55, 3.2, 3.2],
  [-3.62, 1.05, 0.28, -1.37, -0.45, 3.6, 3.4],
  [-3.3, 1.11, 0.57, -1.39, -0.4, 4, 3.6],
  [-3.05, 1.14, 0.64, -1.4, -0.35, 4.6, 4],
  [-2.3, 1.18, 0.66, -1.4, -0.3, 5, 4.4],
  [1.1, 1.18, 0.66, -1.4, -0.3, 5, 4.4],
  [1.9, 1.1, 0.66, -1.3, -0.14, 4.4, 3.8],
  [2.9, 0.82, 0.66, -0.96, 0.02, 3.4, 3.2],
  [4.1, 0.54, 0.64, -0.55, 0.1, 2.8, 2.8],
  [6.0, 0.41, 0.58, -0.3, 0.14, 2.6, 2.6],
  [7.8, 0.32, 0.52, -0.17, 0.17, 2.5, 2.5],
  [9.0, 0.23, 0.48, -0.06, 0.2, 2.4, 2.4],
  [9.55, 0.1, 0.4, 0.06, 0.22, 2.2, 2.2],
];
/* Roof fairing over the gearbox and the engines' inner side */
const ROOF = [
  [-2.85, 0.3, 0.68, 0.4, 0.55, 2.4, 2.4],
  [-2.5, 0.52, 0.86, 0.4, 0.58, 2.8, 2.6],
  [-1.9, 0.64, 1.06, 0.4, 0.62, 3.2, 3],
  [-1.2, 0.68, 1.16, 0.4, 0.66, 3.6, 3],
  [0.4, 0.68, 1.16, 0.4, 0.66, 3.6, 3],
  [1.5, 0.6, 1.08, 0.4, 0.64, 3, 3],
  [2.6, 0.42, 0.9, 0.4, 0.6, 2.6, 2.6],
  [3.7, 0.2, 0.7, 0.4, 0.55, 2.3, 2.3],
];
const NAC = [
  [-1.42, 0.27, 1.05, 0.52, 0.78, 2.1, 2.1],
  [-1.3, 0.33, 1.12, 0.45, 0.78, 2.1, 2.1],
  [-0.9, 0.37, 1.17, 0.4, 0.78, 2.4, 2.4],
  [0.6, 0.37, 1.16, 0.41, 0.78, 2.5, 2.5],
  [1.35, 0.34, 1.13, 0.45, 0.79, 2.7, 2.7],
];
/* Exhaust suppressor: a deep box that turns the gas outward */
const SUP = [
  [1.3, 0.36, 1.17, 0.42, 0.8, 4, 4],
  [1.7, 0.42, 1.22, 0.38, 0.8, 5, 5],
  [2.45, 0.38, 1.2, 0.44, 0.82, 5, 5],
  [2.75, 0.24, 1.1, 0.56, 0.84, 4, 4],
];
const B = (z0, y0, z1, y1) => [
  [z0, y0],
  [z1, y0],
  [z1, y1],
  [z0, y1],
];
const side = draw(-5.2, 10.6, -1.7, 2.7, 259, (p) => {
  p.fill(GREEN);
  for (let k = 0; k < 130; k++)
    p.stain(
      -5 + ((k * 1.37) % 15),
      -1.5 + ((k * 0.77) % 3.4),
      0.3 + (k % 7) * 0.1,
      k % 2 ? '20,20,14' : '120,118,96',
      0.1,
    );
  // frames and long seams
  for (const z of [-4.25, -2.42, -1.5, 0.42, 1.12, 1.9, 2.9, 3.9, 4.9, 5.9, 6.9, 7.8]) {
    p.line(
      [
        [z, -1.45],
        [z, 0.66],
      ],
      '#00000070',
      0.01,
    );
    p.rivets([z + 0.04, -1.4], [z + 0.04, 0.62]);
    p.rivets([z - 0.04, -1.4], [z - 0.04, 0.62]);
  }
  p.line(
    [
      [-4.4, -1.08],
      [2.2, -1.08],
    ],
    '#00000060',
    0.009,
  );
  p.rivets([-4.4, -1.12], [2.2, -1.12]);
  p.line(
    [
      [1.1, 0.1],
      [9.2, 0.3],
    ],
    '#00000050',
    0.008,
  );
  p.rivets([1.1, 0.06], [9.2, 0.26], 0.06);
  p.line(
    [
      [-2.4, 0.5],
      [3, 0.56],
    ],
    '#00000066',
    0.01,
  );
  // cockpit door with its window
  p.panel(
    [
      [-3.72, -1.0],
      [-2.5, -1.0],
      [-2.5, 0.5],
      [-3.2, 0.5],
      [-3.72, 0.02],
    ],
    0.08,
    '#000000b0',
    0,
  );
  p.window(
    [
      [-3.5, -0.3],
      [-2.62, -0.3],
      [-2.62, 0.4],
      [-3.18, 0.4],
      [-3.5, 0.08],
    ],
    0.07,
  );
  p.area(B(-2.72, -0.52, -2.58, -0.46), '#16181a', 0.02);
  p.area(B(-3.42, -0.84, -3.1, -0.76), '#1b1d1e', 0.02); // step
  // gunner's window: two sliding panes
  p.panel(B(-2.38, -0.42, -1.56, 0.5), 0.06, '#000000a0', 0);
  p.window(B(-2.32, -0.34, -2.0, 0.42), 0.05, '#15181a', 0.04);
  p.window(B(-1.95, -0.34, -1.62, 0.42), 0.05, '#15181a', 0.04);
  // cabin door on its rails, with two windows
  p.panel(B(-1.46, -1.22, 0.4, 0.5), 0.07, '#000000c0', 0);
  p.rivets([-1.4, -1.15], [0.34, -1.15]);
  p.rivets([-1.4, 0.44], [0.34, 0.44]);
  for (const z of [-1.3, -0.42]) {
    p.window(B(z, -0.34, z + 0.72, 0.34), 0.1, '#15181a', 0.045);
    p.rim(B(z - 0.05, -0.39, z + 0.77, 0.39), 0.12, '#00000066', 0.008);
  }
  p.area(B(0.27, -0.52, 0.36, -0.34), '#141617', 0.02);
  p.line(
    [
      [-1.5, 0.55],
      [2.0, 0.55],
    ],
    '#15171a',
    0.03,
  );
  p.line(
    [
      [-1.5, -1.25],
      [2.0, -1.25],
    ],
    '#15171a',
    0.025,
  );
  // hatches, fuel and warning marks
  p.panel(B(0.55, -0.75, 1.0, -0.2), 0.04);
  p.panel(B(1.25, -0.5, 1.75, -0.05), 0.04);
  p.panel(B(2.2, -0.4, 2.7, 0.1), 0.04);
  p.panel(B(3.1, -0.2, 3.7, 0.2), 0.04);
  p.panel(B(-4.75, -0.9, -4.4, -0.5), 0.05);
  p.panel(B(-4.15, -0.95, -3.84, -0.35), 0.04);
  p.dot(0.78, -0.03, 0.07, '#1c1e1e');
  p.line(
    [
      [6.95, -0.25],
      [6.95, 0.6],
    ],
    '#8f8a5e80',
    0.03,
  );
  p.text('NO STEP', 0.78, -0.98, 0.05, '#0d0e0cc0');
  // fin and its seam
  p.line(
    [
      [8.2, 0.55],
      [9.9, 2.15],
    ],
    '#00000050',
    0.01,
  );
  for (const y of [0.8, 1.2, 1.6, 2.0]) p.rivets([7.9 + y * 0.55, y], [9.5 + y * 0.28, y], 0.06);
  // roof fairing and engine doors
  p.panel(B(-0.85, 0.5, 0.55, 1.12), 0.05);
  p.panel(B(0.62, 0.5, 1.28, 1.1), 0.04);
  p.panel(B(-2.3, 0.72, -1.55, 1.0), 0.05);
  for (let i = 0; i < 7; i++) p.area(B(1.62 + i * 0.13, 0.52, 1.69 + i * 0.13, 1.08), '#0c0d0e', 0.01); // louvres
  p.stain(2.4, 0.8, 0.9, '10,9,8', 0.75, 1.5);
  p.stain(3.6, 0.6, 1.1, '12,11,10', 0.5, 2.2);
  p.stain(-1.4, 0.78, 0.35, '16,15,13', 0.5);
  p.stain(-1.3, -1.3, 0.7, '90,74,52', 0.5, 1.6);
});
const top = draw(-5.2, 10.6, 0, 2.3, 259, (p) => {
  p.fill(GREEN);
  for (let k = 0; k < 60; k++)
    p.stain(-5 + ((k * 1.71) % 15), (k * 0.37) % 2, 0.5, k % 2 ? '18,18,12' : '110,106,84', 0.1);
  for (const z of [-3.0, -2.42, -1.5, 0.42, 1.12, 1.9, 2.9, 3.9, 4.9, 5.9, 6.9, 7.8]) {
    p.line(
      [
        [z, 0],
        [z, 1.3],
      ],
      '#00000066',
      0.01,
    );
    p.rivets([z + 0.04, 0], [z + 0.04, 1.2]);
  }
  // windows above the pilots
  p.window(
    [
      [-2.98, 0.24],
      [-2.52, 0.24],
      [-2.52, 0.86],
      [-2.98, 0.86],
    ],
    0.06,
    '#15181a',
    0.04,
  );
  p.panel(B(-1.1, 0.1, 0.1, 0.58), 0.05);
  p.area(B(-2.3, 0.55, 2.2, 1.05), '#2c2f28a0', 0.05); // walkway
  p.panel(B(0.3, 0.1, 1.3, 0.5), 0.05);
  for (let i = 0; i < 9; i++) p.area(B(1.5 + i * 0.1, 0.1, 1.55 + i * 0.1, 0.34), '#0c0d0e');
  p.stain(2.6, 0.9, 1.0, '10,9,8', 0.7, 1.6);
  // tailplane
  p.line(
    [
      [8.3, 0.25],
      [8.3, 2.2],
    ],
    '#00000050',
    0.01,
  );
  p.rivets([8.62, 0.25], [8.62, 2.2], 0.07);
  p.rivets([9.1, 0.25], [9.1, 2.2], 0.07);
});
const front = draw(0, 1.3, -1.5, 0.9, 560, (p) => {
  p.fill(GREEN);
  p.area(
    [
      [0, -0.3],
      [0.9, -0.32],
      [0.98, -0.1],
      [0, -0.08],
    ],
    '#1d201d',
  ); // dull black in front of the glass
  // the big windscreen of each pilot, and the narrow one between them
  p.window(
    [
      [0.2, -0.05],
      [0.93, -0.05],
      [1.02, 0.3],
      [0.9, 0.53],
      [0.2, 0.55],
    ],
    0.07,
    '#15181a',
    0.05,
  );
  p.window(
    [
      [-0.14, -0.05],
      [0.14, -0.05],
      [0.14, 0.55],
      [-0.14, 0.55],
    ],
    0.03,
    '#15181a',
    0.04,
  );
  // the lower windows, to see the ground when landing
  p.window(
    [
      [0.27, -1.0],
      [0.6, -0.98],
      [0.72, -0.62],
      [0.3, -0.62],
    ],
    0.07,
    '#15181a',
    0.045,
  );
  p.panel(
    [
      [-0.2, -0.55],
      [0.2, -0.55],
      [0.2, -0.36],
      [-0.2, -0.36],
    ],
    0.04,
  );
  p.line(
    [
      [0.26, -0.55],
      [0.86, -0.52],
    ],
    '#00000066',
    0.009,
  );
  p.rivets([0.24, -0.58], [0.9, -0.55], 0.05);
});
const art = paint({ side, top, front, nose: -3.28, rough: 0.72, metal: 0.05, dust: 0.3 });
const parts = [
  skin(SEC, { seg: 64, sub: 6 }),
  skin(ROOF, { seg: 40 }),
  skin(NAC, { x: 1.0, mirror: true, seg: 36, cap: false }),
  skin(SUP, { x: 1.03, mirror: true, seg: 32 }),
  blade([0, 0.2, 7.85], 1.75, [0, 2.28, 9.15], 0.95, 0.16),
];
const d = dress(body6, parts, art);
export const glass6 = d.glass;

/* Tailplane: one moving slab */
export const stab6 = new THREE.Group();
stab6.position.set(0, -0.06, 8.55);
const sh = new THREE.Mesh(
  both(blade([0.05, 0, -0.32], 1.02, [2.19, 0, -0.26], 0.9, 0.12)),
  mat(0x3d4036, 0.72, 0.06),
);
sh.castShadow = sh.receiveShadow = true;
stab6.add(sh);
body6.add(stab6);
/* Rotors */
export const main6 = makeRotor({
  R: UH60.R,
  c: UH60.c,
  N: 4,
  root: 1.5,
  hinge: 0.38,
  tip: [0.075, 0.2, 0.1],
  color: 0x1e2021,
});
main6.group.position.set(...UH60.hub);
main6.group.rotation.x = -UH60.shaft;
makeHead(main6, { arm: 1.62, mast: 0.95, cap: 0.33 });
body6.add(main6.group);
export const tail6 = makeRotor({
  R: 1.676,
  c: 0.247,
  N: 4,
  root: 0.28,
  hinge: 0.1,
  tip: [0.1, 0],
  twist: 0.6,
  mark: 1,
  color: 0x1e2021,
});
tail6.group.position.set(...UH60.tail.p);
tail6.group.rotation.z = -(PI / 2 - UH60.tail.cant);
{
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 16), MT.steel, 0, 0, 0);
  for (let i = 0; i < 2; i++) k.box(0.72, 0.05, 0.13, MT.ti, 0, i * 0.07 - 0.02, 0, 0, (i * PI) / 2, 0);
  k.build(tail6.spin);
}
body6.add(tail6.group);

/* Small parts */
const OL = mat(0x3f4238, 0.7, 0.08);
OL.vertexColors = true;
const k = new Kit();
for (const s of [-1, 1]) {
  // engine intake and its dark throat
  k.add(new THREE.TorusGeometry(0.28, 0.035, 10, 32), MT.ti, s, 0.785, -1.43);
  k.add(new THREE.CircleGeometry(0.27, 28), MT.rub, s, 0.785, -1.36, 0, PI, 0);
  k.add(new THREE.SphereGeometry(0.12, 16, 12), OL, s, 0.785, -1.45);
  // the exhaust: an open duct that points out and back
  k.box(0.07, 0.5, 0.78, MT.rub, s * 1.44, 0.8, 2.02, 0, s * 0.06, 0);
  for (let i = 0; i < 5; i++)
    k.box(0.11, 0.5, 0.025, MT.heat, s * 1.45, 0.8, 1.72 + i * 0.15, 0, s * -0.5, 0);
  // main landing gear: drag beam, shock strut, axle
  k.rod(V3(s * 1.0, -1.05, -0.35), V3(s * 1.2, -FOOT6 + 0.36, -1.33), 0.075, OL, 0.06);
  k.rod(V3(s * 1.12, -0.35, -1.5), V3(s * 1.24, -1.1, -1.42), 0.08, OL);
  k.rod(V3(s * 1.24, -1.1, -1.42), V3(s * 1.26, -FOOT6 + 0.42, -1.37), 0.05, MT.steel);
  k.bar(V3(s * 1.18, -0.3, -1.52), V3(s * 1.18, -1.3, -1.2), V3(s, 0, 0), 0.16, 0.05, OL);
  // pitot tubes, wire cutter guides, steps, door handles
  k.rod(V3(s * 0.52, 0.66, -3.05), V3(s * 0.6, 0.86, -3.1), 0.018, MT.ti);
  k.rod(V3(s * 0.6, 0.86, -3.0), V3(s * 0.6, 0.87, -3.42), 0.014, MT.steel, 0.008);
  k.rod(V3(s * 0.3, -0.06, -4.06), V3(s * 0.88, 0.0, -3.97), 0.011, MT.rub); // wiper, parked
  k.box(0.04, 0.05, 2.9, OL, s * 1.19, 0.56, 0.35);
  // missile warning sensors and chaff boxes
  k.add(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 14), MT.dark, s * 0.78, -0.58, -4.72, 0, 0, s * 1.1);
  k.add(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 14), MT.dark, s * 0.6, 0.32, 3.9, 0, 0, s * -1.2);
  k.box(0.12, 0.3, 0.34, MT.dark, s * 0.5, -0.02, 4.55);
  for (let i = 0; i < 12; i++)
    k.box(0.02, 0.045, 0.05, MT.steel, s * 0.565, -0.11 + (i % 4) * 0.065, 4.46 + floor3(i) * 0.085);
  // tail wheel yoke
  k.bar(V3(s * 0.09, -1.35, 7.4), V3(s * 0.09, -FOOT6 + 0.19, 7.5), V3(s, 0, 0), 0.07, 0.03, OL);
}
function floor3(i) {
  return Math.floor(i / 4);
}
k.rod(V3(0, -0.2, 7.05), V3(0, -1.35, 7.42), 0.06, OL);
k.rod(V3(0, -0.2, 7.9), V3(0, -1.2, 7.42), 0.05, MT.steel);
// wire cutters above and below, blade aerials, satellite dome, belly lights
k.bar(V3(0, 0.64, -3.05), V3(0, 1.0, -2.9), V3(1, 0, 0), 0.12, 0.02, MT.dark);
k.bar(V3(0, -1.36, -4.0), V3(0, -1.62, -3.85), V3(1, 0, 0), 0.12, 0.02, MT.dark);
k.add(new THREE.SphereGeometry(0.2, 20, 12), OL, 0, 0.68, 4.4);
for (const [x, y, z, h] of [
  [0, 0.62, 5.6, 0.34],
  [0, 0.57, 7.0, 0.3],
  [0, -1.4, -2.1, -0.3],
  [0, -1.35, 1.2, -0.26],
])
  k.bar(V3(x, y, z), V3(x, y + h, z + 0.12), V3(1, 0, 0), 0.17, 0.018, OL);
// long wire aerial on the left of the boom
for (const z of [3.9, 5.2, 6.5, 7.7]) k.rod(V3(-0.35, 0.36, z), V3(-0.55, 0.5, z), 0.012, MT.ti);
k.rod(V3(-0.55, 0.5, 3.9), V3(-0.55, 0.5, 7.7), 0.012, MT.ti);
k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 20), MT.dark, 0.3, -1.42, -3.7); // landing light
k.add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 20), MT.steel, 0.3, -1.49, -3.7);
// gearbox fairing at the top of the fin
k.add(new THREE.SphereGeometry(0.24, 20, 14), OL, 0.06, 1.95, 9.5);
k.rod(V3(0.05, 1.93, 9.5), V3(0.42, 1.95 + 0.12, 9.5), 0.1, MT.dark);
// two M134 guns in the gunners' windows, each on a swivel
export const guns6 = [-1, 1].map((s) => {
  k.bar(V3(s * 1.1, -0.5, -1.95), V3(s * 1.5, -0.56, -1.95), V3(0, 1, 0), 0.12, 0.06, MT.dark);
  const g = new THREE.Group(),
    q = new Kit();
  g.position.set(s * 1.5, -0.42, -1.95);
  q.box(0.14, 0.17, 0.5, MT.dark, 0, 0, 0.05);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      x = Math.cos(a) * 0.045,
      y = 0.02 + sin(a) * 0.045;
    q.rod(V3(x, y, -0.17), V3(x, y, -1.0), 0.011, MT.rub, 0.011, 6);
  }
  for (const z of [-0.4, -0.9])
    q.add(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14), MT.steel, 0, 0.02, z, PI / 2);
  for (const x of [-0.05, 0.05]) q.rod(V3(x, 0, 0.3), V3(x, 0.06, 0.46), 0.014, MT.rub);
  q.build(g);
  g.rotation.order = 'YXZ';
  body6.add(g);
  return g;
});
k.build(body6);
/* Wheels turn and move with the suspension */
export const wheels6 = [
  [-1.38, -1.35, 0.33, 0.22],
  [1.38, -1.35, 0.33, 0.22],
  [0, 7.5, 0.19, 0.14],
].map(([x, z, r, w]) => {
  const g = new THREE.Group(),
    q = new Kit();
  q.add(new THREE.TorusGeometry(r * 0.72, r * 0.3, 12, 28), MT.rub, 0, 0, 0, 0, PI / 2, 0);
  q.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.8, 20), MT.ti, 0, 0, 0, 0, 0, PI / 2);
  q.build(g);
  g.position.set(x, -FOOT6 + r, z);
  g.r = r;
  body6.add(g);
  return g;
});

/* Inside: two seats, instrument panel, controls and the cabin */
export const cab6 = new THREE.Group();
body6.add(cab6);
const c = new Kit();
c.box(2.1, 0.05, 5.1, MT.dark, 0, -1.08, -1.2);
c.box(2.1, 1.5, 0.05, MT.dark, 0, -0.35, 1.25);
c.box(1.84, 0.5, 0.3, MT.dark, 0, -0.33, -3.86, -0.12);
c.box(1.72, 0.05, 0.5, MT.rub, 0, -0.095, -3.78, 0.05);
c.box(0.36, 0.42, 1.25, MT.dark, 0, -0.72, -3.1, 0.06);
c.box(0.5, 0.1, 0.8, MT.dark, 0, 0.5, -2.9, 0.1); // overhead panel
for (let i = 0; i < 40; i++)
  c.box(
    0.022,
    0.03,
    0.022,
    i % 5 ? MT.ti : MT.brz,
    -0.2 + (i % 8) * 0.056,
    0.445 - 0.003 * (i >> 3),
    -3.15 + (i >> 3) * 0.11,
  );
for (let i = 0; i < 30; i++)
  c.box(
    0.035,
    0.02,
    0.035,
    i % 4 ? MT.rub : MT.brz,
    -0.12 + (i % 5) * 0.06,
    -0.495 - ((i / 5) | 0) * 0.005,
    -3.55 + ((i / 5) | 0) * 0.15,
  );
for (const s of [-1, 1]) {
  c.box(0.5, 0.1, 0.5, MT.rub, s * 0.55, -0.5, -2.78);
  c.box(0.52, 0.95, 0.1, MT.dark, s * 0.55, -0.02, -2.5, 0.12);
  c.box(0.06, 0.8, 0.5, MT.dark, s * 0.86, -0.3, -2.66); // armour wing of the seat
  // frame between windscreen and door, and the roof edge
  c.rod(V3(s * 1.0, -0.1, -3.95), V3(s * 0.98, 0.5, -3.3), 0.035, MT.dark);
}
// troop seats: two rows that face each other
for (const z of [-1.2, 0.2, 1.0])
  for (let i = 0; i < 4; i++) {
    c.box(0.44, 0.04, 0.42, MT.rub, -0.75 + i * 0.5, -0.66, z);
    c.box(0.44, 0.6, 0.04, MT.rub, -0.75 + i * 0.5, -0.33, z + (z < 0 ? -0.22 : 0.22));
  }
c.build(cab6);
[
  [2, -0.72],
  [3, -0.38],
  [1, 0.38],
  [0, 0.72],
].forEach(([i, x]) => screen(cab6, i, x, -0.265, -3.69, 0.3, -0.12));
export const crew6 = [-1, 1].map((s) => pilot(cab6, s * 0.55, -0.42, -2.72, 0x4a4b3c, 0x2b2d28));
export const sticks6 = [-1, 1].map((s) => {
  const g = new THREE.Group(),
    q = new Kit();
  g.position.set(s * 0.55, -1.0, -3.2);
  q.rod(V3(0, 0, 0), V3(0, 0.42, 0.02), 0.018, MT.steel);
  q.rod(V3(0, 0.4, 0.02), V3(0, 0.56, -0.02), 0.03, MT.rub);
  q.build(g);
  cab6.add(g);
  return g;
});
export const levers6 = [-1, 1].map((s) => {
  const g = new THREE.Group(),
    q = new Kit();
  g.position.set(s * 0.55 - 0.34, -0.78, -2.55);
  q.rod(V3(0, 0, 0), V3(0, 0.06, -0.45), 0.02, MT.steel);
  q.rod(V3(0, 0.055, -0.4), V3(0, 0.075, -0.6), 0.032, MT.rub);
  q.build(g);
  cab6.add(g);
  return g;
});
/* Lettering and lights */
for (const s of [-1, 1])
  label(body6, 'UNITED STATES ARMY', s * 0.437, 0.13, 5.95, 0.22, { ry: (s * PI) / 2 + s * -0.058, w: 2.1 });
for (const s of [-1, 1]) label(body6, '26417', s * 0.085, 1.18, 9.35, 0.17, { ry: (s * PI) / 2 });
lamp(body6, -1.22, -0.85, -0.2, [1.6, 0.05, 0.03]);
lamp(body6, 1.22, -0.85, -0.2, [0.03, 1.4, 0.25]);
lamp(body6, 0, 2.34, 9.9, [1.6, 1.6, 1.5]);
lamp(body6, 0, 1.2, 1.2, [2.4, 0.15, 0.08], 1);
lamp(body6, 0, -1.43, 0.6, [2.4, 0.15, 0.08], 1);
export const EYE6 = [0.55, 0.16, -2.86];
