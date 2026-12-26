/* The Sirocco: smooth hull and its hull, fins and legs */
import * as THREE from 'three';
import { PI, V3, abs, cos, lerp, max, min, rnd, sin, sqrt } from '../core/util.js';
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
  tube,
} from './parts.js';

export const body2 = new THREE.Group();
craft.add(body2);
const hull2T = canv(2048, 1024, (g) => {
  const q = g.createLinearGradient(0, 0, 2048, 0);
  q.addColorStop(0, '#59626b');
  q.addColorStop(0.1, '#99a1a8');
  q.addColorStop(0.26, '#ccd0d4');
  q.addColorStop(1, '#bcc2c7');
  g.fillStyle = q;
  g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,78,88'},${rnd() * 0.035})`;
    g.fillRect(rnd() * 2048, rnd() * 1024, 120 + rnd() * 500, 1);
  }
  const seam = (x, b) => {
    g.strokeStyle = 'rgba(58,66,74,.55)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + b, 170, x + b, 340, x, 512);
    g.bezierCurveTo(x + b, 680, x + b, 850, x, 1024);
    g.stroke();
  };
  for (const [x, b] of [
    [430, 60],
    [900, 40],
    [1420, -50],
    [1800, -70],
  ])
    seam(x, b);
  g.strokeStyle = '#b9683a';
  g.lineWidth = 5;
  for (const y of [36, 476, 548, 988]) {
    g.beginPath();
    g.moveTo(330, y);
    g.bezierCurveTo(900, y + (y % 512 < 256 ? 16 : -16), 1500, y, 2048, y);
    g.stroke();
  }
  g.fillStyle = '#3b444c';
  g.textAlign = 'center';
  g.font = '600 40px "Saira Condensed",sans-serif';
  for (const y of [640, 925]) g.fillText('S-12', 1290, y);
});
export const mFin = mat(0xc6cace, 0.32, 0.8, { side: THREE.DoubleSide }),
  mGlassD = new THREE.MeshPhysicalMaterial({
    color: 0x120a18,
    roughness: 0.05,
    metalness: 0.7,
    clearcoat: 1,
  });
export const mHull2 = mat(0xffffff, 0.3, 0.82, { map: hull2T }),
  mCop = mat(0xb9683a, 0.32, 0.85),
  mGun = mat(0x4a5158, 0.42, 0.8);
const mSil = mat(0xc3c8cc, 0.24, 0.86),
  hullS = add(
    body2,
    hullGeo([
      [-7, -0.03, 0.05, -0.035, 0.1, -0.05, 0.05, -0.08, -0.09],
      [-6.4, 0.11, 0.28, 0.075, 0.56, -0.04, 0.28, -0.19, -0.21],
      [-5.2, 0.34, 0.68, 0.26, 1.24, -0.02, 0.68, -0.4, -0.43],
      [-3.6, 0.57, 1.02, 0.45, 1.9, 0.01, 1.12, -0.55, -0.6],
      [-1.6, 0.82, 1.25, 0.65, 2.28, 0.06, 1.4, -0.62, -0.68],
      [0.4, 0.87, 1.2, 0.7, 2.2, 0.1, 1.32, -0.58, -0.64],
      [2.4, 0.72, 0.92, 0.58, 1.62, 0.15, 0.98, -0.4, -0.45],
      [4.2, 0.5, 0.55, 0.41, 0.95, 0.19, 0.5, -0.12, -0.16],
      [5.6, 0.3, 0.16, 0.27, 0.34, 0.21, 0.16, 0.12, 0.1],
    ]),
    mHull2,
  );
const mGlass2 = new THREE.MeshPhysicalMaterial({
  color: 0x1a2a33,
  roughness: 0.03,
  metalness: 0.75,
  transparent: true,
  opacity: 0.8,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  iridescence: 0.7,
  iridescenceIOR: 1.5,
  depthWrite: false,
});
export const canP = new THREE.Group();
canP.position.set(0, 0.8, 0.9);
body2.add(canP);
const canG = new THREE.Group();
canG.position.set(0, -0.8, -0.9);
canP.add(canG);
export const glass2 = add(
  canG,
  loft(
    [
      [-5.7, 0.05, 0.03, 0.2, 2],
      [-4.9, 0.54, 0.36, 0.3, 2],
      [-3.8, 0.9, 0.72, 0.42, 2],
      [-2.5, 1.0, 0.9, 0.54, 2],
      [-1.1, 0.82, 0.72, 0.64, 2],
      [0.2, 0.46, 0.38, 0.72, 2],
      [1.2, 0.08, 0.06, 0.8, 2],
    ],
    56,
  ),
  mGlass2,
);
glass2.castShadow = false;
glass2.renderOrder = 20; // one seamless teardrop, no frame
pilot(body2, 0, 0.78, -2.35, 0x3f4a3c, 0x6b7278);
export const tur = new THREE.Group();
tur.position.set(0, -0.5, -4.75);
body2.add(tur);
add(body2, new THREE.CylinderGeometry(0.3, 0.36, 0.2, 20), mGun, 0, -0.44, -4.75); // sensor turret, turns with your view
add(tur, new THREE.SphereGeometry(0.3, 32, 22), mGlassD, 0, -0.12, 0);
const lensM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.1, 0.04) });
add(tur, new THREE.SphereGeometry(0.06, 16, 12), lensM, 0, -0.14, -0.262);
export const fins = [-1, 1].map((q) => {
  // everything is a soft, blended form: shoulder, inlet, exhaust, pod
  add(
    body2,
    hullGeo([
      [-2.8, 0.02, 0.05, 0.01, 0.1, 0, 0.05, -0.02, -0.03],
      [-1.7, 0.27, 0.3, 0.21, 0.52, 0, 0.32, -0.2, -0.24],
      [-0.4, 0.38, 0.36, 0.3, 0.64, 0, 0.38, -0.26, -0.3],
      [1.1, 0.26, 0.28, 0.2, 0.48, 0, 0.3, -0.18, -0.22],
      [2.8, 0.02, 0.05, 0.015, 0.1, 0, 0.05, -0.02, -0.03],
    ]),
    mSil,
    q * 1.72,
    0.5,
    0,
  ).rotation.z = -q * 0.08;
  const jn = add(body2, new THREE.SphereGeometry(1, 28, 20), mGlassD, q * 2.1, 0.52, -0.5);
  jn.scale.set(0.3, 0.27, 0.62);
  const it = add(body2, new THREE.SphereGeometry(1, 28, 18), mGlassD, q * 1.38, 0.3, -3.35);
  it.scale.set(0.22, 0.13, 0.95);
  it.rotation.y = q * 0.3;
  add(
    body2,
    loft(
      [
        [2, 0.05, 0.04, 0.5, 2],
        [2.8, 0.27, 0.17, 0.46, 2],
        [3.8, 0.33, 0.2, 0.38, 2],
        [4.7, 0.27, 0.13, 0.32, 2],
      ],
      36,
    ),
    mSil,
    q * 0.72,
    0,
    0,
  );
  const ex = noMask(add(body2, new THREE.CircleGeometry(1, 28), mHot, q * 0.72, 0.32, 4.68));
  ex.scale.set(0.23, 0.1, 1);
  const py = add(body2, new THREE.SphereGeometry(1, 20, 16), mSil, q * 1.45, -0.62, -0.5);
  py.scale.set(0.07, 0.3, 0.75);
  const pc = new THREE.CapsuleGeometry(0.27, 1.9, 14, 28);
  pc.rotateX(PI / 2);
  add(body2, pc, mSil, q * 1.45, -0.92, -0.5);
  const pn2 = new THREE.SphereGeometry(0.262, 24, 16);
  add(body2, pn2, mGlassD, q * 1.45, -0.92, -1.5);
  lamp(body2, q * 2.28, 0.1, -0.2, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  flush(body2, hullS, q, 0.05, -4.3, 1.5, 0.03);
  flush(body2, hullS, q, 0.16, 3.1, 1.3, 0.03);
  const g = new THREE.Group();
  g.position.set(q * 0.62, 0.4, 2.9);
  body2.add(g);
  const F = [[0, 0, 0], 1.9, [q * 0.85, 1.75, 1.2], 0.85];
  foil(...F, 0.05, mFin, g);
  lamp(g, q * 0.87, 1.8, 1.6, [4, 3.6, 3.2], 1, 0.04);
  const rd = new THREE.Group();
  rd.position.set(0, 0, 1.92);
  g.add(rd);
  foil([0, 0.02, 0], 0.55, [q * 0.85, 1.72, 0.17], 0.32, 0.05, mSil, rd);
  rd.ax = V3(q * 0.85, 1.72, 0.17).normalize();
  return rd;
});
lamp(body2, 0, -0.66, 0.6, [7, 0.5, 0.3], 1, 0.07);
for (const q of [-1, 1]) {
  tube(body2, V3(q * 0.36, -0.3, -4.6), V3(q * 0.36, -0.32, -6.35), 0.045, mGun);
  tube(body2, V3(q * 0.36, -0.32, -6.35), V3(q * 0.36, -0.322, -6.75), 0.026, mDark);
  {
    const b = add(body2, new THREE.SphereGeometry(1, 22, 16), mSil, q * 0.36, -0.3, -4.7);
    b.scale.set(0.14, 0.13, 0.85);
  }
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
  tube(g, V3(), V3(x * 0.45, -1.05, 0.45), 0.12, mSil);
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
  const d = add(g, new THREE.SphereGeometry(1, 22, 16), mSil, x * 0.28 + o * 0.16, -0.45, 0.22);
  d.scale.set(0.09, 0.5, 0.3);
  d.rotation.z = o * 0.35;
  return g;
});
