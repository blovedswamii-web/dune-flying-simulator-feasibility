/* Shapes of the fulgur dredge: 120 m long, 65 m wide, 35 m high. Front is -z, y = 0 is the ground */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../../core/util.js';
import { COL as C, Kit, M } from './kit.js';

/* Four support frames, each with two crawlers side by side */
export const FRAMES = [
    [-22.5, -25],
    [22.5, -25],
    [-22.5, 31],
    [22.5, 31],
  ],
  CR = { gap: 6.1, len: 25, w: 7.6, r: 2.7, wheels: 7, shoe: 1.36 };
/* Length of the track loop, and the place of a shoe on it: [z, y, angle] */
const flat = CR.len - 2 * CR.r;
export const LOOP = 2 * flat + 2 * PI * CR.r,
  SHOES = Math.floor(LOOP / CR.shoe);
export function onLoop(s) {
  s = ((s % LOOP) + LOOP) % LOOP;
  const h = flat / 2,
    a = PI * CR.r;
  if (s < flat) return [-h + s, 0, 0]; // on the ground: the shoe lies still while the machine passes over it
  s -= flat;
  if (s < a) return [h + sin(s / CR.r) * CR.r, CR.r - cos(s / CR.r) * CR.r, -s / CR.r];
  s -= a;
  if (s < flat) return [h - s, 2 * CR.r - 0.22 * sin((s / flat) * PI), PI];
  s -= flat;
  return [-h - sin(s / CR.r) * CR.r, CR.r + cos(s / CR.r) * CR.r, PI - s / CR.r];
}
export const DRUMS = 4,
  DRUM = { r: 3.1, w: 13.4, z: -56.5, y: 3.2 };
/* Lifting points, joined to the main frames */
export const LUGS = [
  [-17, -27],
  [17, -27],
  [-17, 41],
  [17, 41],
];
export const LUGY = 28.6;
export const STACKS = [
  [-5, 47],
  [0, 47],
  [5, 47],
];
export const FANS = [
  [-19.5, 24.4, 26],
  [-19.5, 24.4, 33],
  [19.5, 24.4, 26],
  [19.5, 24.4, 33],
];
export const BINS = [
  [0, 9],
  [0, 18],
  [0, 27],
  [0, 36],
];
/* Mouths of the waste chutes: x, y, z, width */
export const CHUTES = [
  [-29, 12.5, 53, 3.4],
  [29, 12.5, 53, 3.4],
  [0, 11, 63, 7],
];

export function hullGeo() {
  const k = new Kit();
  // main frame: a central spine with two side bodies and heavy ribs
  k.side(
    [
      [-40, 12],
      [-34, 9.5],
      [44, 9.5],
      [50, 13],
      [50, 21],
      [44, 24],
      [-30, 24],
      [-40, 19],
    ],
    0,
    15,
    C.hull,
  );
  for (const s of [-1, 1]) {
    k.side(
      [
        [-37, 13],
        [-33, 11],
        [42, 11],
        [47, 14],
        [47, 19],
        [43, 21.5],
        [-29, 21.5],
        [-37, 17.5],
      ],
      s * 16.5,
      17,
      C.hull2,
    );
    // sloped side armour with gaps for access
    for (let i = 0; i < 6; i++) {
      const z = -27 + i * 12.6;
      k.box(0.7, 7.4, 11.2, s * 26.1, 16.4, z, i % 3 == 1 ? C.hull2 : C.hull, M.paint, 0.3, [0, 0, s * 0.2]);
      k.box(0.5, 1.6, 11.2, s * 26.9, 12.2, z, C.steel, M.steel, 0.2, [0, 0, s * -0.3]);
    }
    k.box(2.2, 2.2, 82, s * 25.4, 11.2, 4, C.dark, M.steel, 0.4);
  }
  for (const z of [-36, -25, -14, -2, 9, 20, 31, 45]) {
    k.box(51, 2.2, 2, 0, 9.6, z, C.dark, M.rust, 0.3);
    for (const s of [-1, 1]) {
      k.box(1.5, 13.5, 1.7, s * 8.4, 17.5, z, C.steel, M.paint, 0.25);
      k.bar(V3(s * 24.6, 10.4, z), V3(s * 9, 23.4, z), 0.55, 0.55, C.dark, M.rust, 6);
    }
  }
  // pivots above the four support frames
  for (const [x, z] of FRAMES) {
    k.cyl(3.6, 4.4, 4, x, 10.2, z, C.dark, M.steel, 'y', 20);
    k.cyl(4.6, 4.6, 0.8, x, 11.6, z, C.steel, M.grease, 'y', 24);
  }
  // control house, set to the left of the centre, with a wide view of the intake
  k.side(
    [
      [-39.5, 22],
      [-38, 26.4],
      [-36.2, 29.2],
      [-25, 29.2],
      [-24, 27],
      [-24, 21],
      [-37, 20.5],
    ],
    -9.5,
    13,
    C.bone,
  );
  k.box(12.2, 1.9, 0.4, -9.5, 27.8, -37.5, C.dark, M.glass, 0.1, [-0.56, 0, 0]);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      k.box(0.25, 1.4, 1.9, -9.5 + s * 6.5, 26.6, -34.5 + i * 2.6, C.dark, M.glass, 0.05);
  k.cyl(0.18, 0.3, 7, -13, 32.4, -28, C.dark, M.paint, 'y', 6);
  k.cyl(2.1, 2.1, 0.35, -6, 30.6, -29, C.bone, M.paint, 'x', 18);
  // three washing drums on the left, with flanges and saddles
  for (const z of [-15, -4, 7]) {
    k.cyl(4, 4, 9.6, -15.5, 25.2, z, C.steel, M.paint, 'x', 26);
    for (const x of [-20.5, -17, -13.5, -10.5]) k.cyl(4.35, 4.35, 0.5, x, 25.2, z, C.dark, M.rust, 'x', 26);
    k.box(10, 3, 5, -15.5, 21.8, z, C.dark, M.paint, 0.5);
    k.cyl(0.8, 0.8, 3, -21.8, 25.2, z, C.steel, M.grease, 'x', 12);
  }
  // six cyclones on the right: they part glass from dust
  for (let i = 0; i < 6; i++) {
    const x = 12.6 + (i % 2) * 6.6,
      z = -17 + ((i / 2) | 0) * 8.4;
    k.cyl(2.7, 2.7, 5.4, x, 32, z, C.hull2, M.paint, 'y', 20);
    k.cyl(2.7, 0.8, 6.6, x, 26, z, C.hull2, M.paint, 'y', 20);
    k.cyl(1.1, 1.1, 2.2, x, 35.4, z, C.dark, M.heat, 'y', 12);
    k.cyl(2.85, 2.85, 0.3, x, 29.4, z, C.dark, M.rust, 'y', 20);
    k.box(1.6, 1.8, 5, x + (i % 2 ? 2.2 : -2.2), 33, z + 2, C.steel, M.paint, 0.2);
  }
  k.bar(V3(16, 34.3, -21), V3(16, 34.3, 4), 1.3, 1.3, C.steel, M.paint, 14);
  k.bar(V3(16, 34.3, 4), V3(8, 27, 10), 1.3, 1.3, C.steel, M.paint, 14);
  // pipes that link the stages
  for (let i = 0; i < 6; i++) {
    const x = -7 + i * 1.1,
      m = i % 3 ? M.paint : M.rust;
    k.bar(
      V3(x, 24.6 + (i % 2) * 0.7, -22),
      V3(x, 24.6 + (i % 2) * 0.7, 4),
      0.34,
      0.34,
      i % 2 ? C.band : C.steel,
      m,
      8,
    );
  }
  for (const z of [-15, -4, 7]) {
    k.bar(V3(-10, 27.6, z), V3(-3, 29.4, z), 0.6, 0.6, C.steel, M.paint, 10);
    k.bar(V3(-3, 29.4, z), V3(9.5, 32, z - 4), 0.6, 0.6, C.steel, M.paint, 10);
  }
  // open bins for the refined glass
  for (const [x, z] of BINS) {
    for (const s of [-1, 1]) {
      k.box(0.6, 4.4, 8, x + s * 6.6, 25.6, z, C.hull, M.paint, 0.1);
      k.box(13, 4.4, 0.6, x, 25.6, z + s * 4, C.hull, M.paint, 0.1);
    }
    k.box(14.4, 0.5, 0.9, x, 27.9, z - 4.2, C.steel, M.steel, 0.1);
  }
  // power house, coolers and exhaust stacks
  k.box(30, 7, 10, 0, 24.5, 46.5, C.hull2, M.paint, 1.2);
  for (const [x, z] of STACKS) {
    k.cyl(1.25, 1.5, 9, x, 31, z, C.dark, M.heat, 'y', 16, true);
    k.cyl(1.55, 1.55, 0.6, x, 35, z, C.dark, M.heat, 'y', 16, true);
  }
  for (const [x, y, z] of FANS) {
    k.box(7, 3, 6.6, x, y - 1.6, z, C.hull, M.paint, 0.4);
    k.cyl(3, 3, 0.7, x, y + 0.1, z, C.dark, M.steel, 'y', 24, true);
  }
  // waste booms at the rear
  for (const s of [-1, 1]) {
    k.box(3.6, 0.8, 24, s * 24.8, 16.6, 44, C.dark, M.paint, 0.2, [0.2, s * 0.32, 0]);
    k.bar(V3(s * 20, 23, 38), V3(s * 28, 15.4, 52), 0.35, 0.35, C.steel, M.steel, 6);
  }
  k.box(8, 1.2, 16, 0, 14, 56, C.dark, M.paint, 0.3, [0.24, 0, 0]);
  for (const s of [-1, 1]) k.box(0.5, 2, 16, s * 4, 15.2, 56, C.hull, M.paint, 0.1, [0.24, 0, 0]);
  // lifting posts: they stand on the ribs, so the whole frame takes the load
  for (const [x, z] of LUGS) {
    k.box(3.4, 8, 3.4, x, 23.4, z, C.band, M.paint, 0.5);
    for (const s of [-1, 1]) k.box(0.7, 3.2, 3, x + s * 1.1, 28, z, C.steel, M.steel, 0.3);
    k.cyl(0.6, 0.6, 3.2, x, LUGY, z, C.steel, M.grease, 'x', 12);
  }
  // intake arms end at these brackets
  for (const x of [-22, -8, 8, 22]) k.box(2.6, 5, 4, x, 13.4, -38.5, C.dark, M.steel, 0.5);
  // service crane
  k.cyl(1.4, 1.7, 5, 21, 24, 13, C.band, M.paint, 'y', 14);
  k.box(1.2, 1.5, 21, 21, 27.6, 5, C.band, M.paint, 0.2, [0.12, 0, 0]);
  k.box(2.6, 2, 3.4, 21, 27, 16.6, C.dark, M.paint, 0.3);
  // lamps
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) k.box(0.25, 0.35, 1.2, s * 26.9, 20.2, -30 + i * 12.6, C.bone, M.lamp, 0.05);
    for (const x of [5, 15, 23]) k.box(1.5, 0.7, 0.4, s * x, 20.6, -39.4, C.bone, M.lamp, 0.1);
    k.cyl(0.5, 0.5, 0.8, s * 12, 29.2, 50, C.dark, M.beacon, 'y', 10);
    k.cyl(0.5, 0.5, 0.8, s * 23, 22.6, -30, C.dark, M.beacon, 'y', 10);
  }
  return k.build();
}
/* Doors, stairs, rails and hatches: the parts that give the scale. Drawn only when near */
export function detailGeo() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    // walkway along each side
    k.box(1.5, 0.12, 78, s * 27.6, 14.1, 5, C.dark, M.steel, 0.04);
    k.rail([
      [s * 28.3, 14.2, -34],
      [s * 28.3, 14.2, 44],
    ]);
    k.rail([
      [s * 25, 21.6, -29],
      [s * 25, 21.6, 43],
    ]);
    for (let i = 0; i < 5; i++) {
      const z = -20 + i * 13;
      k.box(0.12, 2.05, 0.95, s * 26.6, 15.3, z, C.band, M.paint, 0.05);
      k.box(0.14, 0.5, 0.5, s * 26.6, 17.1, z + 1.6, C.bone, M.lamp, 0.05);
      k.ladder(s * 28.3, 6, 14.2, z + 6, 1);
      for (let j = 0; j < 3; j++) k.box(1.6, 0.14, 1.6, s * (13 + j * 4), 21.6, z - 4, C.dark, M.paint, 0.3);
    }
    k.ladder(s * 25.6, 14.2, 21.6, -6, 1);
    // cooling fins
    for (let i = 0; i < 16; i++)
      k.box(0.14, 5.2, 0.5, s * (15.1 + 0.05), 24.4, 42.6 + i * 0.5, C.dark, M.heat, 0.02);
    for (let i = 0; i < 26; i++) k.cyl(0.13, 0.13, 0.2, s * 25.6, 21, -28 + i * 2.7, C.rust, M.rust, 'y', 5);
  }
  k.rail([
    [-16, 29.3, -35.4],
    [-3, 29.3, -35.4],
    [-3, 29.3, -25],
    [-16, 29.3, -25],
    [-16, 29.3, -35.4],
  ]);
  k.ladder(-9, 21.4, 29.3, -23.7);
  for (let i = 0; i < 3; i++) {
    const z = -15 + i * 11;
    k.box(12, 0.12, 1.2, -15.5, 27.4, z + 5.4, C.dark, M.steel, 0.04);
    k.rail([
      [-21.4, 27.5, z + 5.9],
      [-9.6, 27.5, z + 5.9],
    ]);
  }
  k.box(1.4, 0.12, 30, 16, 29.8, -9, C.dark, M.steel, 0.04);
  k.rail([
    [15.4, 29.9, -23],
    [15.4, 29.9, 5],
  ]);
  k.ladder(22.6, 21.6, 34.6, -17);
  k.box(1.1, 0.12, 38, 8, 28, 22, C.dark, M.steel, 0.04);
  k.rail([
    [8.5, 28.1, 4],
    [8.5, 28.1, 40],
  ]);
  for (let i = 0; i < 9; i++)
    k.box(26, 0.35, 0.3, 0, 21.8 + i * 0.62, 51.7, C.dark, M.paint, 0.05, [0.5, 0, 0]);
  // cables that hang below the pipe rack
  for (let i = 0; i < 9; i++) {
    const z = -30 + i * 8;
    for (let j = 0; j < 4; j++) {
      const f = (t) => V3(-7.8, 20.8 - 1.1 * sin(t * PI), z + t * 8);
      k.bar(f(j / 4), f((j + 1) / 4), 0.09, 0.09, C.dark, M.grease, 4);
    }
  }
  return k.build();
}
/* One of the four supports: a cross beam that rocks on the pivot */
export function frameGeo() {
  const k = new Kit();
  k.box(17, 2.6, 5.4, 0, 7.4, 0, C.hull2, M.paint, 0.6);
  k.box(4.6, 2.2, 13, 0, 7.6, 0, C.dark, M.paint, 0.5);
  k.cyl(2.9, 2.9, 2.6, 0, 8.7, 0, C.steel, M.grease, 'y', 20);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      k.bar(V3(s * 2, 8.6, t * 5.6), V3(s * 5.6, 5.9, t * 5.6), 0.5, 0.5, C.dark, M.paint, 10);
      k.bar(V3(s * 3.4, 7.5, t * 5.6), V3(s * 5.6, 5.9, t * 5.6), 0.28, 0.28, C.steel, M.steel, 10);
    }
  return k.build();
}
export function crawlerGeo() {
  const k = new Kit(),
    h = CR.len / 2;
  for (const s of [-1, 1]) {
    // side armour, open below so that the wheels stay in view
    k.side(
      [
        [-h + 1.6, 3.3],
        [-h + 2.6, 5.7],
        [-h + 5, 6.2],
        [h - 5, 6.2],
        [h - 2.6, 5.7],
        [h - 1.6, 3.3],
        [h - 4, 2.9],
        [-h + 4, 2.9],
      ],
      s * 3.95,
      0.3,
      C.hull,
    );
    for (let i = 0; i < 5; i++) k.box(0.2, 2.2, 0.5, s * 4.15, 4.6, -8 + i * 4, C.dark, M.rust, 0.05);
    k.bar(V3(s * 3.3, 3, -h + 3), V3(s * 3.3, 3, -h + 7), 0.34, 0.34, C.steel, M.grease, 10); // tensioner
    k.box(0.5, 1, 1.6, s * 4.2, 3.4, h - 3, C.band, M.paint, 0.2);
  }
  k.box(5.6, 1.5, CR.len - 7, 0, 3.6, 0, C.dark, M.rust, 0.3);
  k.box(3, 2.4, 6, 0, 5.6, 0, C.dark, M.steel, 0.4);
  k.box(7.4, 0.3, CR.len - 9, 0, 6.25, 0, C.hull2, M.paint, 0.1);
  return k.build();
}
export function wheelGeo(teeth) {
  const k = new Kit(),
    r = teeth ? 2.25 : 1.28;
  for (const s of [-1, 1]) {
    k.cyl(r, r, 1.1, s * 1.9, 0, 0, C.steel, M.steel, 'x', teeth ? 24 : 18);
    k.cyl(r * 0.4, r * 0.4, 1.5, s * 2.1, 0, 0, C.dark, M.grease, 'x', 12);
    for (let i = 0; i < 6; i++)
      k.cyl(
        0.13,
        0.13,
        1.3,
        s * 1.95,
        cos((i * PI) / 3) * r * 0.66,
        sin((i * PI) / 3) * r * 0.66,
        C.rust,
        M.rust,
        'x',
        6,
      );
    if (teeth)
      for (let i = 0; i < 13; i++) {
        const a = (i * 2 * PI) / 13,
          g = new THREE.BoxGeometry(0.9, 0.7, 0.55);
        g.translate(s * 1.9, r + 0.15, 0);
        g.rotateX(a);
        k.add(g, C.steel, M.steel);
      }
  }
  return k.build();
}
export function shoeGeo() {
  const k = new Kit();
  k.box(CR.w - 0.5, 0.34, CR.shoe * 0.92, 0, 0.17, 0, C.steel, M.steel, 0.05);
  k.box(CR.w - 0.5, 0.36, 0.2, 0, -0.1, 0.25, C.steel, M.steel, 0.05); // cleat
  for (const s of [-1, 1]) k.box(0.5, 0.7, 0.7, s * 0.75, 0.6, 0, C.dark, M.grease, 0.1);
  return k.build();
}
/* One of four digging drums, with staggered picks on a spiral */
export function drumGeo() {
  const k = new Kit(),
    { r, w } = DRUM;
  k.cyl(r * 0.72, r * 0.72, w - 0.5, 0, 0, 0, C.steel, M.steel, 'x', 24);
  for (const s of [-1, 1]) k.cyl(r * 0.9, r * 0.9, 0.3, s * (w / 2 - 0.3), 0, 0, C.dark, M.steel, 'x', 24);
  for (let j = 0; j < 11; j++)
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5 + Math.abs(j - 5) * 0.3,
        g = new THREE.BoxGeometry(0.85, 1.25, 0.6),
        p = g.attributes.position;
      for (let q = 0; q < p.count; q++)
        if (p.getY(q) > 0) p.setXYZ(q, p.getX(q) * 0.4, p.getY(q), p.getZ(q) * 0.25 - 0.5);
      g.computeVertexNormals();
      g.translate(-w / 2 + 1 + j * ((w - 2) / 10), r * 0.86, 0);
      g.rotateX(a);
      k.add(g, C.steel, M.steel);
    }
  return k.build();
}
/* The hood that holds a drum. Origin at the drum's axle */
export function hoodGeo() {
  const k = new Kit(),
    { r, w } = DRUM,
    P = [];
  for (let i = 0; i <= 8; i++) {
    const a = 0.95 + (i / 8) * 1.7;
    P.push([-cos(a) * (r + 1.1), sin(a) * (r + 1.1)]);
  }
  for (let i = 8; i >= 0; i--) {
    const a = 0.95 + (i / 8) * 1.7;
    P.push([-cos(a) * (r + 0.7), sin(a) * (r + 0.7)]);
  }
  k.side(P, 0, w, C.hull);
  for (const s of [-1, 1]) {
    k.side(
      [
        [-1.6, -0.9],
        [-2.7, 1.4],
        [-1.5, 4],
        [2.4, 4],
        [5.4, 1.6],
        [4.4, -2.6],
        [1.4, -1.4],
      ],
      s * (w / 2 - 0.1),
      0.4,
      C.hull2,
      M.paint,
    );
    k.cyl(1.2, 1.2, 0.8, s * (w / 2 - 0.1), 0, 0, C.dark, M.grease, 'x', 16);
  }
  for (let i = 0; i < 7; i++) k.box(1.5, 0.5, 0.9, -5.4 + i * 1.8, 3.3, -2.45, C.steel, M.steel, 0.1); // wear plates
  k.box(w - 1, 0.5, 3.4, 0, -2.3, 3.7, C.steel, M.steel, 0.1, [-0.5, 0, 0]); // scraper that lifts the sand
  k.box(w - 2, 1.4, 3, 0, 3.9, 1.2, C.dark, M.rust, 0.4);
  k.box(4, 0.3, 0.3, 0, 4.9, -0.6, C.bone, M.lamp, 0.05);
  return k.build();
}
/* Unit lengths along z, stretched between two points */
export const linkGeo = (m) => {
  const k = new Kit();
  if (m == 'arm') {
    for (const s of [-1, 1]) k.box(0.7, 1.7, 1, s * 2.4, 0, 0, C.hull2, M.paint, 0.2);
  } else if (m == 'belt') {
    k.box(3.6, 0.25, 1, 0, 0.3, 0, C.dark, M.belt, 0.02);
  } else if (m == 'cable') k.cyl(0.16, 0.16, 1, 0, 0, 0, C.dark, M.grease, 'z', 6);
  else {
    k.cyl(0.62, 0.62, 0.55, 0, 0, -0.225, C.dark, M.paint, 'z', 12);
    k.cyl(0.34, 0.34, 0.55, 0, 0, 0.225, C.steel, M.steel, 'z', 12);
  }
  return k.build();
};
/* Belts on the hull: the scale of z stays true, so the pattern moves at the right speed */
export function beltGeo() {
  const k = new Kit();
  k.box(3, 0.3, 44, 0, 24.3, -14, C.dark, M.belt, 0.02);
  k.box(7, 0.3, 16, 0, 14.75, 56, C.dark, M.belt, 0.02, [0.24, 0, 0]);
  for (const s of [-1, 1]) k.box(3, 0.3, 24, s * 24.8, 17.1, 44, C.dark, M.belt, 0.02, [0.2, s * 0.32, 0]);
  return k.build();
}
export function fanGeo(r, n, col) {
  const k = new Kit();
  k.cyl(r * 0.2, r * 0.24, r * 0.2, 0, 0, 0, C.dark, M.grease, 'y', 12);
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(r * 0.78, r * 0.03, r * 0.24);
    g.rotateX(0.45);
    g.translate(r * 0.56, 0, 0);
    g.rotateY((i * 2 * PI) / n);
    k.add(g, col, M.steel);
  }
  return k.build();
}
export function heapGeo() {
  const k = new Kit(),
    g = new THREE.PlaneGeometry(12.6, 7.6, 14, 10);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 6.3,
      z = p.getZ(i) / 3.8;
    p.setY(i, 1.5 * Math.max(0, 1 - Math.hypot(x, z)) + 0.12 * sin(x * 19 + z * 7) * cos(z * 13));
  }
  g.computeVertexNormals();
  k.add(g, [0.3, 0.12, 0.05], M.ore);
  return k.build();
}
/* The lift frame: an open six-sided truss with a rotor at each corner. It has no wings and no cargo hold */
export const LIFT = { R: 37, r: 11.5 };
export const ROTORS = [0, 1, 2, 3, 4, 5].map((i) => [
  cos((i * PI) / 3) * LIFT.R,
  1.5,
  sin((i * PI) / 3) * LIFT.R * 1.12,
]);
export function liftGeo() {
  const k = new Kit(),
    P = ROTORS.map(([x, , z]) => V3(x, 0, z));
  for (let i = 0; i < 6; i++) {
    const a = P[i],
      b = P[(i + 1) % 6];
    for (const y of [-2, 3]) k.bar(a.clone().setY(y), b.clone().setY(y), 0.75, 0.75, C.navy, M.paint, 8);
    for (let j = 0; j < 6; j++)
      k.bar(
        a
          .clone()
          .lerp(b, j / 6)
          .setY(j % 2 ? 3 : -2),
        a
          .clone()
          .lerp(b, (j + 1) / 6)
          .setY(j % 2 ? -2 : 3),
        0.32,
        0.32,
        C.bone,
        M.paint,
        6,
      );
    k.bar(a.clone().multiplyScalar(0.2), a, 1, 0.8, C.navy, M.paint, 8);
    k.cyl(LIFT.r + 0.7, LIFT.r + 0.2, 4.4, a.x, 1.6, a.z, C.bone, M.paint, 'y', 36, true);
    k.cyl(LIFT.r + 0.1, LIFT.r + 0.1, 4, a.x, 1.6, a.z, C.dark, M.paint, 'y', 36, true);
    k.cyl(LIFT.r + 0.9, LIFT.r + 0.9, 0.5, a.x, 3.7, a.z, C.band, M.paint, 'y', 36, true);
    for (const t of [0, 1])
      k.box(LIFT.r * 2, 0.6, 0.9, a.x, -0.2, a.z, C.navy, M.paint, 0.1, [0, t * PI * 0.5 + i, 0]);
    k.cyl(0.6, 0.6, 0.7, a.x * 1.33, 3, a.z * 1.33, C.dark, M.beacon, 'y', 8);
  }
  // engine and winch house in the middle, with a small cabin below
  k.box(14, 5, 22, 0, 1, 0, C.bone, M.paint, 1.6);
  k.box(9, 3, 14, 0, 4.4, 0, C.navy, M.paint, 1);
  for (const z of [-4, 0, 4]) k.cyl(1, 1.2, 3, 0, 6.6, z, C.dark, M.heat, 'y', 14, true);
  k.box(6, 2.6, 5, 0, -2.6, -7.6, C.navy, M.paint, 0.8);
  k.box(5.6, 1.2, 0.3, 0, -2.4, -10.1, C.dark, M.glass, 0.1);
  for (const [x, z] of LUGS) {
    k.box(3, 2.4, 3, x, -1.4, z - 7, C.dark, M.grease, 0.4);
    k.bar(V3(x, -0.4, z - 7), V3(Math.sign(x) * 6, 0, Math.sign(z - 7) * 9), 0.7, 0.7, C.navy, M.paint, 8);
    k.box(1, 0.4, 1, x, -2.8, z - 7, C.bone, M.lamp, 0.1);
  }
  return k.build();
}
export function clampGeo() {
  const k = new Kit();
  k.box(2, 1.6, 2, 0, 1.9, 0, C.band, M.paint, 0.3);
  for (const s of [-1, 1]) k.box(0.5, 2.6, 1.5, s * 0.9, 0.4, 0, C.steel, M.steel, 0.1, [0, 0, s * 0.12]);
  return k.build();
}
