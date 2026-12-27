/* The Sirocco: an armoured gunship that flies like an insect */
import * as THREE from 'three';
import { PI, V3, cos, rnd, sin } from '../core/util.js';
import {
  add,
  canv,
  craft,
  flush,
  foil,
  hullGeo,
  lamp,
  mDark,
  mSteel,
  mat,
  noMask,
  pilot,
  tube,
} from './parts.js';
import { plume } from '../effects/plume.js';

// The terrain uses the shared random sequence. The paint has its own, so that a new paint does not move the map;
// the loop uses up the numbers that the first paint took.
for (let i = 0; i < 13000; i++) rnd();
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const body2 = new THREE.Group();
craft.add(body2);
// Worn gunmetal: steel plates, scratches, oil, bare edges, one oxide-red band
const metalT = canv(2048, 1024, (g) => {
  g.fillStyle = '#454a4d';
  g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < 90; k++) {
    g.fillStyle = ['rgba(28,31,34,.35)', 'rgba(104,108,108,.22)', 'rgba(70,58,48,.25)'][k % 3];
    g.fillRect(((rand() * 16) | 0) * 128, ((rand() * 12) | 0) * 85, 128 * (1 + ((rand() * 2) | 0)), 85);
  }
  g.fillStyle = 'rgba(122,42,26,.85)';
  g.fillRect(1310, 0, 70, 1024);
  g.fillRect(1400, 0, 16, 1024);
  for (let x = 0; x <= 2048; x += 128) {
    g.fillStyle = '#14171a';
    g.fillRect(x - 2, 0, 4, 1024);
    g.fillStyle = 'rgba(170,174,172,.55)';
    g.fillRect(x + 2, 0, 2, 1024);
    for (let y = 12; y < 1024; y += 28) {
      g.fillStyle = '#1b1e21';
      g.beginPath();
      g.arc(x + 12, y, 3.4, 0, 7);
      g.fill();
      g.fillStyle = '#8d9292';
      g.beginPath();
      g.arc(x + 11.3, y - 0.7, 1.7, 0, 7);
      g.fill();
    }
  }
  for (let y = 0; y <= 1024; y += 128) {
    g.fillStyle = '#17191c';
    g.fillRect(0, y - 1.5, 2048, 3);
  }
  for (let k = 0; k < 1500; k++) {
    // scratches and bare metal along the direction of flight
    const x = rand() * 2048,
      y = rand() * 1024,
      l = 10 + rand() * 110;
    g.strokeStyle = k % 4 ? `rgba(190,192,188,${0.06 + rand() * 0.2})` : `rgba(8,8,8,${0.1 + rand() * 0.25})`;
    g.lineWidth = 0.6 + rand() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y + (rand() - 0.5) * 12);
    g.stroke();
  }
  for (let k = 0; k < 60; k++) {
    // oil and soot streaks
    const x = rand() * 2048,
      y = rand() * 1024,
      l = 120 + rand() * 300,
      q = g.createLinearGradient(x, 0, x + l, 0);
    q.addColorStop(0, 'rgba(10,9,8,.4)');
    q.addColorStop(1, 'rgba(10,9,8,0)');
    g.fillStyle = q;
    g.fillRect(x, y, l, 4 + rand() * 14);
  }
});
export const mGlassD = new THREE.MeshPhysicalMaterial({
    color: 0x0b1012,
    roughness: 0.06,
    metalness: 0.7,
    clearcoat: 1,
  }),
  mGun = mat(0x33383b, 0.45, 0.8);
const mSkin = mat(0xd2d6d6, 0.44, 0.72, { map: metalT, bumpMap: metalT, bumpScale: 0.9, flatShading: true }),
  mPlate = mat(0x5d6467, 0.46, 0.74, { flatShading: true, side: THREE.DoubleSide }),
  mPan = mat(0x2a2e31, 0.55, 0.65, { flatShading: true, side: THREE.DoubleSide }),
  mRed = mat(0x742c1c, 0.62, 0.45, { flatShading: true, side: THREE.DoubleSide }),
  mBrz = mat(0x7d6a4c, 0.4, 0.85),
  mFrame = mat(0x22262a, 0.42, 0.75);
// central body: hunched, flat-sided, sharp-edged
const hullS = add(
  body2,
  hullGeo(
    [
      [-6.7, 0.02, 0.16, -0.02, 0.3, -0.12, 0.2, -0.26, -0.3],
      [-5.7, 0.2, 0.42, 0.16, 0.74, -0.04, 0.56, -0.52, -0.6],
      [-4.2, 0.42, 0.8, 0.38, 1.12, 0.04, 0.88, -0.74, -0.86],
      [-2.2, 0.72, 0.98, 0.66, 1.42, 0.1, 1.1, -0.84, -0.96],
      [-0.4, 1.12, 0.98, 0.9, 1.54, 0.16, 1.14, -0.8, -0.92],
      [1.2, 1.22, 0.92, 0.94, 1.42, 0.2, 1.0, -0.64, -0.76],
      [2.9, 1.0, 0.7, 0.8, 1.02, 0.24, 0.72, -0.36, -0.46],
      [3.9, 0.78, 0.5, 0.64, 0.66, 0.26, 0.46, -0.1, -0.16],
    ],
    1,
  ),
  mSkin,
);
hullS.updateMatrixWorld(true);
const RC = new THREE.Raycaster(),
  hit = (q, y, z) => {
    RC.set(V3(q * 6, y, z), V3(-q, 0, 0));
    return RC.intersectObject(hullS, false)[0]?.point;
  };
const bolts = [];
/* One armour plate: four corners on the hull side (y, z), lifted off the hull, with bevelled edges and bolts */
function armour(q, L, m = mPlate, up = 0.07) {
  const P = L.map(([y, z]) => hit(q, y, z));
  if (P.some((p) => !p)) return;
  const n = V3().subVectors(P[1], P[0]).cross(V3().subVectors(P[3], P[0])).normalize();
  if (n.x * q < 0) n.negate();
  const c = P.reduce((a, p) => a.add(p), V3()).multiplyScalar(0.25),
    o = P.map((p) => p.clone().addScaledVector(n, -0.03)),
    t = P.map((p) => p.clone().lerp(c, 0.07).addScaledVector(n, up)),
    v = [],
    f = (a, b, d, e) => v.push(...a, ...b, ...d, ...a, ...d, ...e);
  f(...t);
  for (let k = 0; k < 4; k++) f(o[k], o[(k + 1) % 4], t[(k + 1) % 4], t[k]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  add(body2, g, m);
  for (const p of t) bolts.push([p.clone().lerp(c, 0.12), n]);
}
// canopy: a tall, stepped greenhouse of flat panes in a steel frame. [z, x and y of sill, shoulder and roof]
const CAN = [
    [-5.75, 0.36, 0.16, 0.3, 0.24, 0.16, 0.3],
    [-4.75, 0.74, 0.34, 0.7, 0.72, 0.36, 0.94],
    [-3.6, 0.92, 0.5, 0.9, 1.12, 0.48, 1.46],
    [-2.4, 0.98, 0.66, 0.98, 1.42, 0.54, 1.84],
    [-1.2, 0.95, 0.82, 0.92, 1.42, 0.52, 1.8],
    [-0.2, 0.86, 0.94, 0.7, 1.18, 0.38, 1.4],
  ],
  ring = ([z, a, b, c, d, e, f]) => [
    V3(-a, b, z),
    V3(-c, d, z),
    V3(-e, f, z),
    V3(e, f, z),
    V3(c, d, z),
    V3(a, b, z),
  ],
  mGlass2 = new THREE.MeshPhysicalMaterial({
    color: 0x1c2a2b,
    roughness: 0.04,
    metalness: 0.7,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
    side: THREE.DoubleSide,
    flatShading: true,
    depthWrite: false,
  });
export const canP = new THREE.Group();
canP.position.set(0, 1.0, -0.1);
body2.add(canP);
const canG = new THREE.Group();
canG.position.set(0, -1.0, 0.1);
canP.add(canG);
const panes = [];
const RN = CAN.map(ring);
for (let i = 0; i < RN.length - 1; i++)
  for (let k = 0; k < 5; k++) {
    const [a, b, c, d] = [RN[i][k], RN[i][k + 1], RN[i + 1][k + 1], RN[i + 1][k]];
    panes.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3));
pg.computeVertexNormals();
export const glass2 = add(canG, pg, mGlass2);
glass2.castShadow = false;
glass2.renderOrder = 20;
RN.forEach((r, i) => {
  for (let k = 0; k < 5; k++) tube(canG, r[k], r[k + 1], i == 0 || i == 5 ? 0.045 : 0.021, mFrame);
  if (i)
    r.forEach((p, k) => {
      tube(canG, RN[i - 1][k], p, k % 5 ? 0.021 : 0.055, mFrame);
      add(canG, new THREE.OctahedronGeometry(k % 5 ? 0.045 : 0.07), mFrame, ...p);
    });
});
pilot(body2, 0, 0.78, -2.35, 0x4a4436, 0x5c5f58);
// chin windows, so that the pilot sees the ground
for (const q of [-1, 1]) {
  armour(
    q,
    [
      [-0.12, -5.5],
      [-0.12, -4.3],
      [-0.5, -4.4],
      [-0.42, -5.3],
    ],
    mGlassD,
    0.03,
  );
  armour(
    q,
    [
      [0.34, -2.2],
      [0.36, -0.9],
      [0.16, -0.75],
      [0.16, -2.4],
    ],
    mPlate,
    0.05,
  );
  // three rows of side armour
  armour(
    q,
    [
      [0.0, -4.0],
      [0.05, -2.75],
      [-0.62, -2.6],
      [-0.58, -3.9],
    ],
    mPlate,
    0.09,
  );
  armour(
    q,
    [
      [0.05, -2.62],
      [0.1, -1.0],
      [-0.66, -0.85],
      [-0.64, -2.45],
    ],
    mPlate,
    0.12,
  );
  armour(
    q,
    [
      [0.1, -0.86],
      [0.14, 0.75],
      [-0.52, 0.8],
      [-0.62, -0.7],
    ],
    mPan,
    0.1,
  );
  armour(
    q,
    [
      [0.14, 0.9],
      [0.18, 2.3],
      [-0.3, 2.35],
      [-0.48, 0.95],
    ],
    mPlate,
    0.09,
  );
}
// back armour: overlapping plates, like the back of a beetle
for (let i = 0; i < 5; i++) {
  const z = 0.0 + i * 0.72,
    w = [0.92, 0.98, 0.92, 0.78, 0.6][i],
    y = [1.2, 1.28, 1.22, 1.08, 0.92][i];
  add(
    body2,
    hullGeo(
      [
        [z - 0.1, y - 0.06, w * 0.5, y - 0.12, w, y - 0.4, w * 0.9, y - 0.44, y - 0.44],
        [z + 0.72, y + 0.1, w * 0.54, y + 0.02, w * 1.04, y - 0.3, w * 0.9, y - 0.36, y - 0.36],
        [z + 0.8, y + 0.02, w * 0.5, y - 0.06, w * 0.98, y - 0.36, w * 0.9, y - 0.4, y - 0.4],
      ],
      1,
    ),
    i == 3 ? mRed : i % 2 ? mPan : mPlate,
  );
  for (const q of [-1, 1]) bolts.push([V3(q * w * 0.72, y - 0.09, z + 0.5), V3(q * 0.5, 0.86, 0)]);
}
export const tur = new THREE.Group();
tur.position.set(0, -0.72, -4.9);
body2.add(tur);
add(body2, new THREE.CylinderGeometry(0.3, 0.36, 0.24, 8), mGun, 0, -0.68, -4.9); // sensor turret, turns with your view
add(tur, new THREE.BoxGeometry(0.42, 0.34, 0.4), mPan, 0, -0.2, 0);
add(tur, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), mGlassD, -0.09, -0.2, -0.21, PI / 2);
add(tur, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), mGlassD, 0.12, -0.15, -0.21, PI / 2);
// jet engine between the tail booms
const eng = add(body2, new THREE.CylinderGeometry(0.44, 0.52, 1.0, 12), mGun, 0, 0.3, 4.1, PI / 2);
eng.castShadow = true;
for (let k = 0; k < 12; k++) {
  const a = (k * PI) / 6;
  add(
    body2,
    new THREE.BoxGeometry(0.2, 0.035, 0.6),
    k % 2 ? mBrz : mSteel,
    sin(a) * 0.42,
    0.3 + cos(a) * 0.42,
    4.8,
    0.12 * cos(a),
    -0.12 * sin(a),
    -a,
  );
}
const jetHot = noMask(
  add(body2, new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: 0 }), 0, 0.3, 4.63),
);
const jetF = plume(body2, 0, 0.3, 5.0, 0.36, 0.36, { len: 0.8 });
export const setJet = (a, e) => {
  jetF.set(a);
  jetHot.material.color.setRGB(0.12 + 0.3 * e + 3 * a, 0.03 + 1.1 * a * a, 0.01 + 0.5 * a ** 3);
};
export const fins = [-1, 1].map((q) => {
  // shoulder intake with a grille
  add(
    body2,
    hullGeo(
      [
        [0.5, 0.2, 0.2, 0.2, 0.34, 0, 0.24, -0.24, -0.24],
        [1.7, 0.24, 0.22, 0.22, 0.36, 0, 0.24, -0.26, -0.26],
        [3.6, 0.08, 0.12, 0.08, 0.2, 0, 0.12, -0.12, -0.12],
      ],
      1,
    ),
    mPlate,
    q * 1.12,
    0.24,
    0.4,
  );
  add(body2, new THREE.BoxGeometry(0.56, 0.36, 0.04), mDark, q * 1.12, 0.24, 0.92);
  for (let k = 0; k < 4; k++)
    add(body2, new THREE.BoxGeometry(0.58, 0.025, 0.08), mSteel, q * 1.12, 0.12 + k * 0.085, 0.88, 0.5);
  // tail boom: tapered box in three armoured lengths, with open truss work at the joints
  const bx = (t) => 0.98 + 0.3 * t,
    by = (t) => 0.34 + 0.26 * t,
    P = (t) => V3(q * bx(t), by(t), 2.6 + 6.0 * t);
  for (const [a, b, w, m] of [
    [0, 0.3, 0.27, mSkin],
    [0.36, 0.64, 0.22, mPlate],
    [0.7, 1, 0.18, mPan],
  ]) {
    const A = P(a),
      B = P(b),
      sc = (z, k, p) => [
        z,
        p + w * k,
        w * 0.5 * k,
        p + w * 0.9 * k,
        w * k,
        p,
        w * 0.6 * k,
        p - w * 0.8 * k,
        p - w * k,
      ];
    const o = add(
      body2,
      hullGeo(
        [sc(0, 0.8, 0), sc(0.18, 1, 0), sc(B.z - A.z - 0.12, 0.9, B.y - A.y), sc(B.z - A.z, 0.72, B.y - A.y)],
        1,
      ),
      m,
      A.x,
      A.y,
      A.z,
    );
    o.rotation.y = q * 0.05;
  }
  for (const [a, b] of [
    [0.27, 0.39],
    [0.61, 0.73],
  ])
    for (const [u, v] of [
      [0.1, 0.1],
      [-0.1, 0.1],
      [0.1, -0.1],
      [-0.1, -0.1],
    ])
      tube(body2, P(a).add(V3(u, v, 0)), P(b).add(V3(-u * 0.8, v * 0.8, 0)), 0.024, mSteel);
  tube(body2, V3(q * 1.02, 0.62, 1.6), P(0.4).add(V3(0, 0.26, 0)), 0.03, mBrz); // control line on top of the boom
  // missile pod on a stub beam
  add(body2, new THREE.BoxGeometry(0.5, 0.1, 0.7), mPan, q * 1.25, -0.58, -0.3, 0, 0, q * -0.35);
  add(body2, new THREE.BoxGeometry(0.44, 0.44, 1.7), mPlate, q * 1.45, -0.86, -0.4);
  for (const [u, v] of [
    [-0.1, 0.1],
    [0.1, 0.1],
    [-0.1, -0.1],
    [0.1, -0.1],
  ])
    add(
      body2,
      new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14),
      mDark,
      q * 1.45 + u,
      -0.86 + v,
      -1.26,
      PI / 2,
    );
  lamp(body2, q * 1.68, -0.6, -0.6, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  flush(body2, hullS, q, 0.3, -3.2, 0.9, 0.025);
  // V tail on the boom ends, joined by a cross beam
  const g = new THREE.Group();
  g.position.copy(P(0.84));
  body2.add(g);
  foil([0, 0.1, 0], 1.25, [q * 0.75, 1.65, 0.95], 0.6, 0.05, mPlate, g);
  foil([q * 0.36, 0.85, 0.45], 0.55, [q * 0.47, 1.07, 0.6], 0.55, 0.075, mRed, g);
  const rd = new THREE.Group();
  rd.position.set(0, 0.1, 1.27);
  g.add(rd);
  foil([0, 0.02, 0], 0.42, [q * 0.75, 1.53, 0.29], 0.26, 0.05, mPan, rd);
  rd.ax = V3(q * 0.75, 1.51, 0.29).normalize();
  lamp(g, q * 0.77, 1.7, 1.2, [4, 3.6, 3.2], 1, 0.04);
  return rd;
});
add(body2, new THREE.BoxGeometry(2.5, 0.09, 0.62), mPlate, 0, 0.58, 8.1);
add(body2, new THREE.BoxGeometry(0.9, 0.11, 0.64), mRed, 0, 0.58, 8.1);
lamp(body2, 0, -0.98, 0.0, [7, 0.5, 0.3], 1, 0.07);
for (const q of [-1, 1]) {
  tube(body2, V3(q * 0.36, -0.4, -5.2), V3(q * 0.36, -0.34, -6.4), 0.06, mGun);
  tube(body2, V3(q * 0.36, -0.34, -6.4), V3(q * 0.36, -0.322, -6.8), 0.034, mDark);
  add(body2, new THREE.BoxGeometry(0.26, 0.24, 0.9), mPan, q * 0.36, -0.42, -5.2);
  // hydraulic lines along the side
  for (let k = 0; k < 3; k++)
    tube(
      body2,
      V3(q * (1.36 - k * 0.05), 0.36 + k * 0.075, -2.0),
      V3(q * (1.42 - k * 0.05), 0.42 + k * 0.075, 0.3),
      0.022,
      k == 1 ? mBrz : mSteel,
    );
}
{
  const g = new THREE.CylinderGeometry(0.034, 0.04, 0.035, 6),
    m = new THREE.InstancedMesh(g, mSteel, bolts.length),
    o = new THREE.Object3D();
  bolts.forEach(([p, n], i) => {
    o.position.copy(p);
    o.quaternion.setFromUnitVectors(V3(0, 1, 0), n);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.frustumCulled = false;
  body2.add(m);
}

/* Jointed legs: thigh, knee with a shock strut, shin, and a wide foot with four toes for sand and rock */
export const legs2 = [
  [-1.15, 1],
  [1.15, 1],
  [0, -3.5],
].map(([x, z]) => {
  const o = x ? Math.sign(x) : 0,
    g = new THREE.Group(),
    kn = V3(o * 0.95, -0.7, 0.55),
    an = V3(o * 1.05, -1.85, -0.05);
  g.position.set(x, -0.45, z);
  g.foot = V3(x + an.x, 0, z + an.z);
  body2.add(g);
  add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12), mGun, 0, 0, 0, 0, 0, PI / 2);
  for (const d of [-0.1, 0.1]) {
    tube(g, V3(d, 0, 0), kn.clone().add(V3(d, 0, 0)), 0.07, mGun);
    tube(g, kn.clone().add(V3(d * 0.8, 0, 0)), an.clone().add(V3(d * 0.5, 0, 0)), 0.05, mSteel);
  }
  const pl = add(
    g,
    new THREE.BoxGeometry(0.34, 0.09, 0.95),
    mPlate,
    kn.x * 0.5 + o * 0.1,
    kn.y * 0.5 + 0.1,
    kn.z * 0.5,
  );
  pl.lookAt(pl.getWorldPosition(V3()).add(kn));
  add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), mBrz, ...kn, 0, 0, PI / 2);
  add(g, new THREE.BoxGeometry(0.26, 0.7, 0.08), mPlate, an.x * 0.5 + kn.x * 0.5, -1.2, 0.12, 0.45);
  tube(g, V3(o * 0.3, -0.3, -0.25), kn.clone().lerp(an, 0.5), 0.055, mGun);
  tube(g, V3(o * 0.3, -0.3, -0.25), kn.clone().lerp(an, 0.7), 0.03, mSteel);
  add(g, new THREE.SphereGeometry(0.13, 14, 10), mGun, ...an);
  for (const a of [0.45, -0.45, PI - 0.5, PI + 0.5]) {
    const t = add(
      g,
      new THREE.BoxGeometry(0.2, 0.08, 0.7),
      mPan,
      an.x - sin(a) * 0.36,
      -1.96,
      an.z - cos(a) * 0.36,
      0,
      a,
    );
    t.rotateX(0.12);
    add(
      g,
      new THREE.ConeGeometry(0.075, 0.24, 6),
      mSteel,
      an.x - sin(a) * 0.74,
      -1.99,
      an.z - cos(a) * 0.74,
      -PI / 2,
      0,
      0,
    ).rotation.set(-PI / 2, 0, a);
  }
  return g;
});
