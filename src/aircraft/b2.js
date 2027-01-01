/* B-2A Spirit, built to the public dimensions: span 52.4 m, length 21 m, leading edge swept by 33 degrees.
   The outline is a list of edges; the surface is one smooth height field on it */
import * as THREE from 'three';
import { PI, V3, abs, clamp, exp, lerp, max, min, ss } from '../core/util.js';
import { craft, lamp, mat, pilot } from './parts.js';
import { Kit, MT } from './sirocco/kit.js';
import { dress, draw, paint } from './skin.js';
import { screen } from './heli/panel.js';

export const body8 = new THREE.Group();
body8.visible = false;
craft.add(body8);
export const FOOT8 = 2.9;
const ZO = 10.6, // the centre of mass, behind the nose
  SW = 0.6494, // tangent of the sweep
  TIP = 26.2;
/* Trailing edge: the double W */
const EDGE = [
  [0, 21],
  [5, 17.75],
  [8.4, 19.96],
  [16.02, 15],
  [22.63, 19.3],
  [TIP, 17.05],
];
const le = (x) => SW * x,
  te = (x) => {
    let i = 0;
    while (i < EDGE.length - 2 && x > EDGE[i + 1][0]) i++;
    const [a, b] = EDGE[i],
      [c, d] = EDGE[i + 1];
    return lerp(b, d, (x - a) / (c - a));
  };
/* Moving surfaces: [inner x, outer x, chord] */
const FLAP = [
  [9.1, 12.2, 1.5],
  [12.3, 15.7, 1.5],
  [16.6, 21.9, 1.45],
];
const hinge = (x) => {
  for (const [a, b, c] of FLAP) if (x > a && x < b) return te(x) - c;
  return te(x);
};
const foil = (t) =>
    clamp(t) <= 0
      ? 0
      : (2.969 * Math.sqrt(t) - 1.26 * t - 3.516 * t * t + 2.843 * t ** 3 - 1.036 * t ** 4) * 1.02,
  hill = (z, a, b, p, q) => {
    const u = clamp((z - a) / (b - a)),
      m = p / (p + q);
    return (u ** p * (1 - u) ** q) / (m ** p * (1 - m) ** q);
  };
/* Height of the surface. up: 1 above, -1 below. z from the nose */
export function skinY(x, z, up) {
  x = abs(x);
  const a = le(x),
    b = te(x),
    c = b - a,
    t = clamp((z - a) / max(c, 1e-3)),
    h = min(0.05 * c, 0.68 - 0.01 * x) * foil(t),
    dih = -0.12 * ss(0, 8, x);
  if (up < 0) return dih - h * 0.62 - 0.55 * exp(-((x / 5.2) ** 4)) * hill(z, 1.2, 19.5, 0.9, 1.1);
  const body = 1.5 * exp(-(abs(x / 2.45) ** 2.6)) * hill(z, 1.0, 19.5, 1.35, 1.9),
    e = (x - 4.35) / 1.62,
    nac = 0.86 * exp(-(abs(e) ** 3.2)) * ss(7.65, 8.35, z) * ss(17.2, 11, z);
  return dih + h + Math.hypot(body, nac);
}
/* Stations across the span: close together where the shape changes */
const X = [];
for (let x = 0; x < TIP; x += x < 7 ? 0.25 : 0.6) X.push(x);
for (const [a, b] of EDGE) X.push(a);
for (const [a, b] of FLAP) X.push(a - 0.001, a + 0.001, b - 0.001, b + 0.001);
X.sort((a, b) => a - b);
function shell() {
  const p = [],
    ix = [],
    n = 64;
  for (const up of [1, -1])
    for (const s of [1, -1]) {
      const o = p.length / 3;
      X.forEach((x0) => {
        const x = min(x0, TIP - 0.01),
          a = le(x),
          b = max(hinge(x), a + 0.05);
        for (let k = 0; k <= n; k++) {
          const t = (k / n) ** 1.45,
            z = a + (b - a) * t;
          p.push(s * x, skinY(x, z, up), z - ZO);
        }
      });
      for (let i = 0; i < X.length - 1; i++)
        for (let k = 0; k < n; k++) {
          const a = o + i * (n + 1) + k,
            b = a + n + 1;
          up * s > 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // both halves meet in the middle with one normal
  const P = g.attributes.position,
    N = g.attributes.normal;
  for (let i = 0; i < P.count; i++)
    if (abs(P.getX(i)) < 1e-4) {
      const v = V3(0, N.getY(i), N.getZ(i)).normalize();
      N.setXYZ(i, 0, v.y, v.z);
    }
  return g;
}
const GREY = '#4a5057',
  EDGEC = '#3a4047';
const saw = (a, b, x0, x1, n) => {
  // a door: saw teeth at the front and at the rear
  const L = [];
  for (let i = 0; i <= n * 2; i++) L.push([a + (i % 2 ? 0.34 : 0), lerp(x0, x1, i / (n * 2))]);
  for (let i = n * 2; i >= 0; i--) L.push([b + (i % 2 ? 0.34 : 0), lerp(x0, x1, i / (n * 2))]);
  return L;
};
const top = draw(-ZO - 0.2, 21.2 - ZO, 0, 26.6, 150, (p) => {
  const q = (L) => L.map(([z, x]) => [z - ZO, x]);
  p.fill(GREY);
  for (let k = 0; k < 110; k++)
    p.stain(
      -ZO + ((k * 4.37) % 21),
      (k * 2.31) % 26,
      0.8 + (k % 6) * 0.35,
      k % 2 ? '28,32,38' : '128,136,144',
      0.09,
    );
  // the edge bands that take in radar energy
  p.area(
    q([
      [0, 0],
      [SW * TIP, TIP],
      [SW * TIP + 1.05, TIP],
      [1.25, 0],
    ]),
    EDGEC,
  );
  for (let i = 0; i < EDGE.length - 1; i++) {
    const [a, b] = EDGE[i],
      [c, d] = EDGE[i + 1];
    p.area(
      q([
        [b + 0.3, a],
        [d + 0.3, c],
        [d - 0.55, c],
        [b - 0.55, a],
      ]),
      EDGEC,
    );
  }
  p.line(
    q([
      [1.25, 0],
      [SW * TIP + 1.05, TIP],
    ]),
    '#00000070',
    0.03,
  );
  // long seams follow the edges: every line on this aircraft is parallel to one of them
  for (const d of [3.4, 5.4])
    p.line(
      q([
        [SW * 8 + d, 8],
        [SW * 21 + d, 21],
      ]),
      '#00000048',
      0.018,
    );
  for (const x of [8.9, 12.25, 16.3, 20])
    p.line(
      q([
        [le(x) + 1.1, x],
        [te(x) - 0.5, x],
      ]),
      '#00000045',
      0.018,
    );
  for (const [a, b, c] of FLAP)
    p.line(
      q([
        [te(a), a],
        [te(a) - c, a],
        [te(b) - c, b],
        [te(b), b],
      ]),
      '#000000a8',
      0.035,
    );
  // engine doors, avionics doors and refuelling door, all with saw teeth
  p.line(q(saw(8.2, 13.6, 3.0, 5.7, 6)), '#00000085', 0.022, true);
  p.line(q(saw(6.0, 7.0, 0, 0.9, 2)), '#00000080', 0.02, true);
  p.line(q(saw(9.4, 11.2, 6.6, 8.3, 4)), '#00000070', 0.02, true);
  p.line(q(saw(5.3, 6.4, 6.3, 7.5, 3)), '#00000060', 0.018, true);
  for (const [z, x] of [
    [7.6, 9.7],
    [10.6, 13.5],
    [14.6, 19.2],
  ])
    p.line(q(saw(z, z + 0.9, x, x + 1.2, 3)), '#00000055', 0.016, true);
  for (let x = 1; x < 25; x += 0.9)
    p.rivets(q([[le(x) + 1.3, x]])[0], q([[le(x) + 2.6, x + 0.01]])[0], 0.16, '#00000030');
  // heat below and behind the exhausts
  p.area(
    q([
      [15.0, 3.2],
      [15.0, 5.5],
      [17.9, 5.4],
      [18.55, 3.4],
    ]),
    '#2b2b2c',
    0.1,
  );
  p.area(
    q([
      [15.1, 3.35],
      [15.1, 5.35],
      [17.4, 5.2],
      [18.0, 3.5],
    ]),
    '#4a433d',
    0.1,
  );
  for (let i = 0; i < 6; i++)
    p.line(
      q([
        [15.2, 3.5 + i * 0.33],
        [17.5, 3.55 + i * 0.31],
      ]),
      '#1b191880',
      0.02,
    );
  p.stain(16.6 - ZO, 4.4, 1.9, '16,14,13', 0.5);
  // the four big windows
  for (const L of [
    [
      [3.0, 0.07],
      [4.5, 0.07],
      [4.75, 0.82],
      [3.35, 1.02],
    ],
    [
      [3.47, 1.1],
      [4.86, 0.9],
      [5.75, 1.18],
      [5.1, 1.72],
    ],
  ])
    p.window(q(L), 0.09, '#1c2024', 0.09);
  p.text('NO STEP', 9.2 - ZO, 10.4, 0.2, '#1b1e2290');
});
/* Below: bomb bays, landing gear doors and engine doors, all with saw teeth */
const bot = draw(-ZO - 0.2, 21.2 - ZO, 0, 26.6, 90, (p) => {
  const q = (L) => L.map(([z, x]) => [z - ZO, x]),
    door = (a, b, x0, x1, n) => p.line(q(saw(a, b, x0, x1, n)), '#000000a0', 0.04, true);
  p.fill('#454b52');
  for (let k = 0; k < 70; k++)
    p.stain(
      -ZO + ((k * 4.37) % 21),
      (k * 2.31) % 26,
      1 + (k % 6) * 0.35,
      k % 2 ? '24,27,32' : '120,128,136',
      0.09,
    );
  p.area(
    q([
      [0, 0],
      [SW * TIP, TIP],
      [SW * TIP + 1.05, TIP],
      [1.25, 0],
    ]),
    EDGEC,
  );
  door(6.9, 13.9, 0.25, 1.55, 3);
  p.line(
    q([
      [6.9, 0],
      [14.2, 0],
    ]),
    '#000000a0',
    0.04,
  );
  door(10.2, 14.3, 5.2, 7.2, 4);
  door(2.8, 5.0, 0, 0.7, 2);
  door(7.6, 12.8, 2.5, 4.6, 5);
  for (const x of [8.9, 12.25, 16.3, 20])
    p.line(
      q([
        [le(x) + 1.1, x],
        [te(x) - 0.5, x],
      ]),
      '#00000055',
      0.025,
    );
  for (const [a, b, c] of FLAP)
    p.line(
      q([
        [te(a), a],
        [te(a) - c, a],
        [te(b) - c, b],
        [te(b), b],
      ]),
      '#000000a8',
      0.04,
    );
  p.stain(9 - ZO, 3.5, 2.4, '20,18,16', 0.3, 1.6);
});
const side = draw(-11, 11, -3, 3, 20, (p) => p.fill(EDGEC)),
  art = paint({ side, top, bot, flat: 0.34, rough: 0.58, metal: 0.08, dust: 0.1, inside: 0x15171a });
const d = dress(body8, [shell()], art);
export const glass8 = d.glass;
const SK = mat(0x3c4248, 0.58, 0.08),
  DK = mat(0x0b0c0d, 0.9, 0.05);
SK.vertexColors = DK.vertexColors = true;

/* Moving surfaces. The outer pair splits open: it is rudder and air brake in one */
export const fly8 = { elevon: [], split: [] };
const wedge = (x0, x1, c, s, half) => {
  // half: 1 upper skin, -1 lower skin, 0 both
  const g = new THREE.Group(),
    h0 = te(x0) - c,
    h1 = te(x1) - c,
    A = V3(s * x0, skinY(x0, h0, 1), h0 - ZO),
    B = V3(s * x1, skinY(x1, h1, 1), h1 - ZO),
    A2 = V3(s * x0, skinY(x0, h0, -1), h0 - ZO),
    B2 = V3(s * x1, skinY(x1, h1, -1), h1 - ZO),
    C = V3(s * x0, skinY(x0, te(x0), 1), te(x0) - ZO),
    D = V3(s * x1, skinY(x1, te(x1), 1), te(x1) - ZO),
    mid = (p, q) => p.clone().add(q).multiplyScalar(0.5);
  if (half > 0) (A2.copy(mid(A, A2)), B2.copy(mid(B, B2)));
  if (half < 0) (A.copy(mid(A, A2)), B.copy(mid(B, B2)));
  const O = mid(A, A2),
    p = [],
    // the faces point outward on both sides
    t = (...v) => {
      for (let i = 0; i < v.length; i += 3)
        for (const q of s > 0 ? [v[i], v[i + 1], v[i + 2]] : [v[i], v[i + 2], v[i + 1]])
          p.push(q.x - O.x, q.y - O.y, q.z - O.z);
    };
  t(A, C, B, B, C, D);
  t(A2, B2, C, B2, D, C);
  t(A, A2, C, B, D, B2, A, B, A2, B, B2, A2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1), 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, half ? [SK, DK][0] : SK);
  m.material.side = THREE.DoubleSide;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.position.copy(O);
  g.ax = mid(B, B2).sub(O).normalize().multiplyScalar(s);
  g.side = s;
  body8.add(g);
  return g;
};
for (const s of [1, -1]) {
  for (const f of [0, 1]) fly8.elevon.push(wedge(...FLAP[f], s, 0));
  fly8.split.push([wedge(...FLAP[2], s, 1), wedge(...FLAP[2], s, -1)]);
}

/* Engine intakes with saw-tooth lips, small intakes ahead of them, exhaust lips */
const k = new Kit();
for (const s of [-1, 1]) {
  const n = 4,
    L = [];
  for (let i = 0; i <= n * 2; i++) L.push([lerp(2.95, 5.75, i / (n * 2)), 6.75 + (i % 2 ? 0.55 : 0)]);
  for (let i = 0; i < n * 2; i++) {
    const [a, za] = L[i],
      [b, zb] = L[i + 1];
    const P = (x, z, y) => V3(s * x, y, z - ZO),
      roof = (x) => skinY(x, 8.5, 1) + 0.04,
      quad = (q, m) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            (s < 0 ? [q[0], q[1], q[2], q[2], q[1], q[3]] : [q[0], q[2], q[1], q[2], q[3], q[1]]).flatMap(
              (v) => v.toArray(),
            ),
            3,
          ),
        );
        g.computeVertexNormals();
        k.put(g, m, null);
      };
    // roof of the intake, its dark mouth, and the lip
    quad(
      [
        P(a, za, roof(a) - 0.06),
        P(b, zb, roof(b) - 0.06),
        P(a, 8.6, roof(a) - 0.01),
        P(b, 8.6, roof(b) - 0.01),
      ],
      SK,
    );
    quad(
      [
        P(a, za + 0.5, skinY(a, za, 1) - 0.1),
        P(b, zb + 0.5, skinY(b, zb, 1) - 0.1),
        P(a, za + 0.5, roof(a)),
        P(b, zb + 0.5, roof(b)),
      ],
      MT.rub,
    );
    k.rod(P(a, za, roof(a) - 0.07), P(b, zb, roof(b) - 0.07), 0.035, MT.ti, 0.035, 6);
    k.rod(
      P(a, za - 0.9, skinY(a, za - 0.9, 1) + 0.02),
      P(b, zb - 0.9, skinY(b, zb - 0.9, 1) + 0.02),
      0.05,
      MT.rub,
      0.05,
      6,
    );
  }
  for (const x of [5.75]) {
    // the body itself closes the inner side
    const P = (z, y) => V3(s * x, y, z - ZO),
      g = new THREE.BufferGeometry(),
      r0 = skinY(x, 8.5, 1) + 0.04;
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          P(6.75, r0 - 0.07),
          P(6.75, skinY(x, 6.75, 1) - 0.05),
          P(8.6, r0),
          P(8.6, r0),
          P(6.75, skinY(x, 6.75, 1) - 0.05),
          P(8.6, skinY(x, 8.6, 1) - 0.1),
        ]
          .map((v, i, a) => (s * (x - 4.35) > 0 ? a[[0, 2, 1, 3, 5, 4][i]] : v)) // it faces away from the intake
          .flatMap((v) => v.toArray()),
        3,
      ),
    );
    g.computeVertexNormals();
    k.put(g, SK, null);
  }
  // deep exhaust slots
  k.box(2.0, 0.05, 1.3, MT.rub, s * 4.35, skinY(4.35, 15, 1) + 0.03, 15 - ZO, 0.1);
  k.box(2.3, 0.07, 0.5, SK, s * 4.35, skinY(4.35, 14.5, 1) + 0.12, 14.35 - ZO, 0.13);
  // air data ports
  for (let i = 0; i < 4; i++)
    k.add(
      new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14),
      MT.ti,
      s * (1.5 + (i % 2) * 0.3),
      skinY(1.5 + (i % 2) * 0.3, 2.3 + (i >> 1) * 0.4, 1) + 0.01,
      2.3 + (i >> 1) * 0.4 - ZO,
    );
}
k.build(body8);

/* Landing gear: two nose wheels, and two bogies of four wheels */
const wheel = (q, x, y, z, r, w) => {
  q.add(new THREE.TorusGeometry(r * 0.72, r * 0.29, 12, 26), MT.rub, x, y, z, 0, PI / 2, 0);
  q.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, w, 18), MT.ti, x, y, z, 0, 0, PI / 2);
};
export const legs8 = [
  [-6.1, 1.35],
  [6.1, 1.35],
  [0, -7.0],
].map(([x, z], i) => {
  const g = new THREE.Group(),
    q = new Kit(),
    G = 2.45; // from the pivot to the ground
  if (i < 2) {
    q.rod(V3(0, 0.3, 0), V3(0, -G + 1.15, 0), 0.19, MT.ti);
    q.rod(V3(0, -G + 1.2, 0), V3(0, -G + 0.5, 0), 0.12, MT.steel);
    q.rod(V3(0, 0.1, -1.3), V3(0, -G + 1.2, -0.05), 0.08, MT.ti);
    q.bar(V3(0, -G + 0.53, -0.75), V3(0, -G + 0.53, 0.75), V3(0, 1, 0), 0.2, 0.2, MT.ti);
    for (const a of [-0.72, 0.72]) {
      q.rod(V3(-0.42, -G + 0.53, a), V3(0.42, -G + 0.53, a), 0.08, MT.steel);
      for (const b of [-0.42, 0.42]) wheel(q, b, -G + 0.53, a, 0.53, 0.32);
    }
    q.box(0.06, 1.55, 2.9, SK, (x < 0 ? -1 : 1) * 0.95, -0.55, 0, 0, 0, (x < 0 ? -1 : 1) * -0.08);
  } else {
    q.rod(V3(0, 0.3, 0), V3(0, -G + 0.9, 0), 0.13, MT.ti);
    q.rod(V3(0, -G + 0.95, 0), V3(0, -G + 0.42, 0), 0.085, MT.steel);
    q.rod(V3(0, 0.1, 1.2), V3(0, -G + 1.0, 0.05), 0.06, MT.ti);
    for (const b of [-0.26, 0.26]) wheel(q, b, -G + 0.43, 0, 0.43, 0.24);
    for (const b of [-0.85, 0.85]) q.box(0.05, 0.95, 2.0, SK, b, -0.3, 0.2, 0, 0, b * -0.1);
    q.add(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 18), MT.steel, 0, -G + 1.3, -0.18, PI / 2);
  }
  q.build(g);
  g.position.set(x, -0.45, z);
  body8.add(g);
  return g;
});

/* Flight deck: two seats side by side and eight screens */
const EX = -0.58,
  EZ = 5.35,
  EY = skinY(0.58, EZ, 1) - 0.27;
export const EYE8 = [EX, EY, EZ - ZO];
export const cab8 = new THREE.Group();
cab8.position.set(0, EY, EZ - ZO);
body8.add(cab8);
const c = new Kit();
c.box(3.0, 0.06, 3.4, MT.dark, 0, -1.1, 0.2);
c.box(2.5, 1.5, 0.06, MT.dark, 0, -0.78, 1.3); // it stays below the roof
c.box(2.7, 0.52, 0.3, MT.dark, 0, -0.47, -0.98, -0.1);
c.box(2.8, 0.05, 0.5, MT.rub, 0, -0.19, -0.9, 0.06);
c.box(0.42, 0.5, 1.5, MT.dark, 0, -0.75, -0.2);
for (let i = 0; i < 4; i++) {
  c.rod(V3(-0.09 + i * 0.06, -0.5, -0.45), V3(-0.09 + i * 0.06, -0.37, -0.5), 0.014, MT.steel);
  c.box(0.045, 0.045, 0.07, MT.rub, -0.09 + i * 0.06, -0.36, -0.51);
}
for (let i = 0; i < 30; i++)
  c.box(
    0.03,
    0.02,
    0.03,
    i % 4 ? MT.ti : MT.brz,
    -0.14 + (i % 6) * 0.055,
    -0.49,
    -0.25 + ((i / 6) | 0) * 0.12,
  );
for (const s of [-1, 1]) {
  c.rod(V3(s * 0.58, -1.05, -0.42), V3(s * 0.58, -0.52, -0.4), 0.02, MT.steel);
  c.rod(V3(s * 0.58, -0.54, -0.4), V3(s * 0.58, -0.38, -0.43), 0.03, MT.rub);
}
c.build(cab8);
[2, 0, 1, 3].forEach((i, n) => {
  screen(cab8, i, -1.03 + n * 0.3, -0.37, -0.832, 0.28, -0.1);
  screen(cab8, i, 0.13 + n * 0.3, -0.37, -0.832, 0.28, -0.1);
});
for (const s of [-1, 1]) pilot(cab8, s * 0.58, -0.5, 0.12, 0x4b5148, 0x50565a);
for (const s of [-1, 1]) {
  lamp(body8, s * 26.0, skinY(26, 17.2, 1) + 0.03, 17.1 - ZO, s < 0 ? [1.6, 0.05, 0.03] : [0.03, 1.4, 0.25]);
  lamp(body8, s * 24.5, skinY(24.5, 17.4, 1) + 0.05, 17.4 - ZO, [0.35, 0.8, 0.35], 2);
}
lamp(body8, 0, skinY(0, 12, 1) + 0.03, 12 - ZO, [2.4, 0.15, 0.08], 1);

/* Control surfaces. It has no fin: the computer moves them all the time, and the split pair stays a little open */
const js = { p: 0, r: 0, y: 0, o: 0 };
export function poseB2(dt, S, I) {
  const q = 1 - exp(-dt * 9),
    c = S.ctl,
    low = S.gear * ss(150, 95, S.ias);
  js.p = lerp(js.p, clamp(c.x * 2.2 + I.pitch * 0.3, -0.42, 0.42), q);
  js.r = lerp(js.r, clamp(-c.z * 0.7 + I.roll * 0.16, -0.42, 0.42), q);
  js.y = lerp(js.y, clamp(-c.y * 2 + I.yaw * 0.8, -1, 1), q);
  js.o = lerp(js.o, S.landed && S.ias < 30 ? 0 : 0.1 + 0.55 * low + 0.45 * S.brake, 1 - exp(-dt * 2));
  fly8.elevon.forEach((g, i) =>
    g.quaternion.setFromAxisAngle(g.ax, clamp(-js.p - js.r * g.side * (i % 2 ? 1 : 0.6), -0.5, 0.5)),
  );
  fly8.split.forEach(([a, b]) => {
    const o = clamp(js.o + max(0, js.y * a.side) * 0.5, 0, 0.95);
    a.quaternion.setFromAxisAngle(a.ax, -o);
    b.quaternion.setFromAxisAngle(b.ax, o);
  });
  body8.position.y = 0;
}
