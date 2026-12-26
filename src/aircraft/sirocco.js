/* The Sirocco: a dragonfly built as a stealth aircraft */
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
  loft,
  mDark,
  mHot,
  mSteel,
  mat,
  noMask,
  pilot,
  plate,
  tube,
} from './parts.js';

// The terrain uses the shared random sequence. The paint has its own, so that a new paint does not move the map;
// the loop uses up the numbers that the first paint took.
for (let i = 0; i < 13000; i++) rnd();
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const body2 = new THREE.Group();
craft.add(body2);
// Paint: petrol-black panels in two tones, saw-tooth seams, small grey marks
const hull2T = canv(2048, 1024, (g) => {
  g.fillStyle = '#23272b';
  g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < 26; k++) {
    // large angular patches, as on low-observable paint
    const x = rand() * 2048,
      y = rand() * 1024,
      w = 140 + rand() * 300,
      h = 60 + rand() * 150;
    g.fillStyle = k % 2 ? 'rgba(52,59,64,.75)' : 'rgba(17,23,27,.8)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.7, y - h * 0.3);
    g.lineTo(x + w, y + h * 0.5);
    g.lineTo(x + w * 0.4, y + h);
    g.lineTo(x - w * 0.15, y + h * 0.6);
    g.fill();
  }
  for (const x of [260, 620, 980, 1330, 1690]) {
    for (const [c, o, w] of [
      ['#0b0d0f', 0, 4],
      ['#59636a', 4, 1.5],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      for (let y = 0, k = 0; y <= 1024; y += 32, k++) g.lineTo(x + o + (k % 2 ? 16 : 0), y);
      g.stroke();
    }
  }
  for (let k = 0; k < 500; k++) {
    g.fillStyle = k % 2 ? 'rgba(120,130,136,.05)' : 'rgba(0,0,0,.08)';
    g.fillRect(rand() * 2048, rand() * 1024, 40 + rand() * 220, 1 + rand() * 3);
  }
  g.fillStyle = '#76828a';
  g.textAlign = 'center';
  g.font = '600 34px "Saira Condensed",sans-serif';
  for (const y of [640, 925]) g.fillText('S-12', 1180, y);
});
// Sensor eyes: a fine hexagon grid, like the eye of an insect
const eyeT = canv(1024, 512, (g) => {
  g.fillStyle = '#0a1414';
  g.fillRect(0, 0, 1024, 512);
  const r = 9;
  for (let j = 0; j * r * 1.5 < 530; j++)
    for (let i = 0; i * r * 1.732 < 1040; i++) {
      const x = (i + (j % 2) / 2) * r * 1.732,
        y = j * r * 1.5,
        t = 0.5 + 0.5 * sin(x * 0.012 + y * 0.02);
      g.fillStyle = `rgb(${(20 + 60 * t) | 0},${(72 + 20 * t) | 0},${(74 - 30 * t) | 0})`;
      g.beginPath();
      for (let k = 0; k < 6; k++)
        g.lineTo(x + cos(((k + 0.5) * PI) / 3) * r * 0.88, y + sin(((k + 0.5) * PI) / 3) * r * 0.88);
      g.fill();
    }
});
export const mGlassD = new THREE.MeshPhysicalMaterial({
    color: 0x0b1012,
    roughness: 0.06,
    metalness: 0.7,
    clearcoat: 1,
  }),
  mGun = mat(0x2c3136, 0.45, 0.75);
const mSkin = mat(0xffffff, 0.52, 0.4, { map: hull2T, bumpMap: hull2T, bumpScale: 0.4 }),
  mPan = mat(0x1d2226, 0.5, 0.45, { side: THREE.DoubleSide }),
  mTeal = new THREE.MeshPhysicalMaterial({
    color: 0x0d4a4c,
    roughness: 0.28,
    metalness: 0.8,
    iridescence: 0.8,
    iridescenceIOR: 1.7,
  }),
  mEye = new THREE.MeshPhysicalMaterial({
    map: eyeT,
    color: 0x6a7472,
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.6,
    iridescenceIOR: 1.6,
  });
// head and thorax: one flat-panelled hull with a sharp edge line from nose to tail
const hullS = add(
  body2,
  hullGeo(
    [
      [-7.3, -0.03, 0.03, -0.045, 0.07, -0.07, 0.03, -0.1, -0.12],
      [-6.1, 0.14, 0.26, 0.08, 0.56, -0.05, 0.3, -0.28, -0.34],
      [-4.5, 0.4, 0.52, 0.32, 1.08, 0, 0.62, -0.48, -0.56],
      [-2.8, 0.66, 0.8, 0.54, 1.46, 0.05, 0.92, -0.62, -0.72],
      [-0.7, 0.96, 0.9, 0.76, 1.66, 0.1, 1.02, -0.66, -0.76],
      [1.1, 0.88, 0.74, 0.68, 1.4, 0.16, 0.84, -0.5, -0.6],
      [2.4, 0.66, 0.46, 0.54, 0.8, 0.22, 0.48, -0.2, -0.28],
      [3.2, 0.54, 0.3, 0.46, 0.42, 0.25, 0.28, 0.0, -0.05],
    ],
    1,
  ),
  mSkin,
);
// abdomen: seven slim segments with teal rings between them
for (let i = 0, z = 2.95; i < 7; i++) {
  const l = 0.98 - i * 0.02,
    w = [0.42, 0.34, 0.29, 0.27, 0.28, 0.31, 0.27][i],
    y = 0.25 + i * 0.035,
    sec = (zz, k) => [
      zz,
      y + w * 0.82 * k,
      w * 0.62 * k,
      y + w * 0.6 * k,
      w * k,
      y,
      w * 0.6 * k,
      y - w * 0.6 * k,
      y - w * 0.78 * k,
    ];
  add(
    body2,
    hullGeo([sec(z, 0.8), sec(z + 0.14, 1), sec(z + l - 0.16, 0.95), sec(z + l, 0.76)], 1),
    i % 2 ? mPan : mSkin,
  );
  const r = new THREE.CylinderGeometry(w * 0.82, w * 0.82, 0.09, 8);
  r.rotateX(PI / 2);
  add(body2, r, mTeal, 0, y, z - 0.01);
  z += l;
}
const mGlass2 = new THREE.MeshPhysicalMaterial({
  color: 0x2a2110,
  roughness: 0.03,
  metalness: 0.75,
  transparent: true,
  opacity: 0.8,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  iridescence: 0.5,
  iridescenceIOR: 1.5,
  depthWrite: false,
});
export const canP = new THREE.Group();
canP.position.set(0, 0.9, 0.1);
body2.add(canP);
const canG = new THREE.Group();
canG.position.set(0, -0.9, -0.1);
canP.add(canG);
export const glass2 = add(
  canG,
  loft(
    [
      [-4.75, 0.04, 0.03, 0.34, 2],
      [-4.1, 0.4, 0.4, 0.42, 2],
      [-3.2, 0.62, 0.78, 0.52, 2],
      [-2.4, 0.68, 0.9, 0.6, 2],
      [-1.3, 0.56, 0.66, 0.74, 2],
      [-0.4, 0.32, 0.32, 0.84, 2],
      [0.3, 0.05, 0.05, 0.9, 2],
    ],
    56,
  ),
  mGlass2,
);
glass2.castShadow = false;
glass2.renderOrder = 20;
pilot(body2, 0, 0.78, -2.35, 0x2b3033, 0x3a4046);
export const tur = new THREE.Group();
tur.position.set(0, -0.44, -4.3);
body2.add(tur);
add(body2, new THREE.CylinderGeometry(0.26, 0.32, 0.18, 8), mGun, 0, -0.5, -4.3); // sensor turret, turns with your view
add(tur, new THREE.SphereGeometry(0.25, 28, 20), mGlassD, 0, -0.18, 0);
const lensM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.35, 0.3) });
add(tur, new THREE.SphereGeometry(0.05, 16, 12), lensM, 0, -0.2, -0.22);
export const fins = [-1, 1].map((q) => {
  // the large eye on each side of the nose, in a dark socket
  const e = add(body2, new THREE.SphereGeometry(1, 48, 32), mEye, q * 0.66, 0.1, -4.75);
  e.scale.set(0.46, 0.42, 0.82);
  e.rotation.set(0, q * 0.32, 0);
  const so = add(body2, new THREE.TorusGeometry(1, 0.07, 8, 40), mPan, q * 0.6, 0.09, -4.72);
  so.scale.set(0.8, 0.42, 0.5);
  so.rotation.y = PI / 2 + q * 0.32;
  // air inlet and flat exhaust, both with angled lips
  plate(
    body2,
    [
      [0, 0],
      [q * 0.5, 0.12],
      [q * 0.44, 1.0],
      [0, 0.85],
    ],
    0.05,
    mPan,
    q * 0.72,
    0.68,
    -1.75,
    0,
    0,
    q * -0.32,
  );
  const it = add(body2, new THREE.BoxGeometry(0.42, 0.13, 0.05), mDark, q * 0.95, 0.6, -1.78);
  it.rotation.set(0, q * -0.24, q * -0.32);
  const nz = add(body2, new THREE.BoxGeometry(0.5, 0.2, 1.1), mPan, q * 0.68, 0.3, 2.1);
  nz.rotation.y = q * 0.18;
  const ex = noMask(add(body2, new THREE.PlaneGeometry(0.42, 0.11), mHot, q * 0.58, 0.3, 2.665));
  ex.rotation.y = q * 0.18;
  // missile pod under the shoulder
  add(body2, new THREE.BoxGeometry(0.1, 0.42, 1.0), mPan, q * 1.18, -0.5, -0.5);
  add(
    body2,
    hullGeo(
      [
        [-1.6, 0.02, 0.03, 0.01, 0.06, 0, 0.03, -0.02, -0.03],
        [-1.0, 0.2, 0.17, 0.18, 0.28, 0, 0.17, -0.18, -0.2],
        [0.9, 0.2, 0.17, 0.18, 0.28, 0, 0.17, -0.18, -0.2],
        [1.4, 0.09, 0.08, 0.08, 0.14, 0, 0.08, -0.08, -0.09],
      ],
      1,
    ),
    mPan,
    q * 1.22,
    -0.82,
    -0.5,
  );
  lamp(body2, q * 1.68, 0.1, -0.7, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  flush(body2, hullS, q, 0.2, -2.6, 1.1, 0.025);
  // V tail on the last segments: a fixed fin and a moving rear part
  const g = new THREE.Group();
  g.position.set(q * 0.16, 0.5, 7.7);
  body2.add(g);
  foil([0, 0, 0], 1.45, [q * 1.55, 1.25, 1.25], 0.5, 0.045, mPan, g);
  const rd = new THREE.Group();
  rd.position.set(0, 0, 1.47);
  g.add(rd);
  foil([0, 0.02, 0], 0.42, [q * 1.55, 1.23, 0.29], 0.24, 0.05, mTeal, rd);
  rd.ax = V3(q * 1.55, 1.21, 0.29).normalize();
  lamp(g, q * 1.57, 1.28, 1.5, [4, 3.6, 3.2], 1, 0.04);
  foil([q * 0.08, -0.25, 1.0], 0.9, [q * 0.5, -0.7, 2.1], 0.3, 0.05, mPan, g); // small lower fins
  return rd;
});
lamp(body2, 0, -0.78, 0.4, [7, 0.5, 0.3], 1, 0.07);
for (const q of [-1, 1]) {
  tube(body2, V3(q * 0.36, -0.36, -4.6), V3(q * 0.36, -0.34, -6.35), 0.045, mGun);
  tube(body2, V3(q * 0.36, -0.34, -6.35), V3(q * 0.36, -0.322, -6.75), 0.026, mDark);
  add(body2, new THREE.BoxGeometry(0.2, 0.2, 1.5), mPan, q * 0.36, -0.34, -4.8);
} // nose cannons

export const legs2 = [
  [-1.3, 1],
  [1.3, 1],
  [0, -3.5],
].map(([x, z]) => {
  const o = x ? Math.sign(x) : 0;
  const g = new THREE.Group();
  g.position.set(x, -0.45, z);
  body2.add(g);
  tube(g, V3(), V3(x * 0.45, -1.05, 0.45), 0.12, mPan);
  tube(g, V3(x * 0.45, -1.05, 0.45), V3(x * 0.5, -1.55, 0.21), 0.095, mGun);
  tube(g, V3(x * 0.5, -1.55, 0.21), V3(x * 0.52, -1.98, 0), 0.055, mSteel);
  tube(g, V3(x * 0.1, -0.1, -0.5), V3(x * 0.42, -1.0, 0.36), 0.04, mSteel);
  tube(g, V3(x * 0.45 + 0.14, -1.0, 0.5), V3(x * 0.5 + 0.12, -1.9, 0.1), 0.018, mDark);
  add(g, new THREE.SphereGeometry(0.13, 14, 10), mDark, x * 0.45, -1.05, 0.45);
  for (const [a, l] of [
    [0, 0.62],
    [0.5, 0.5],
    [-0.5, 0.5],
    [PI, 0.4],
  ]) {
    const t = add(
      g,
      new THREE.BoxGeometry(0.13, 0.07, l),
      mDark,
      x * 0.52 - sin(a) * l * 0.42,
      -2.015,
      -cos(a) * l * 0.42,
    );
    t.rotation.y = a;
  }
  const d = add(g, new THREE.SphereGeometry(1, 22, 16), mPan, x * 0.28 + o * 0.16, -0.45, 0.22);
  d.scale.set(0.09, 0.5, 0.3);
  d.rotation.z = o * 0.35;
  return g;
});
