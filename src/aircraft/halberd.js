/* The Halberd: an original space-age fighter with forward-swept gull wings, a swallow tail and violet lift plates */
import * as THREE from 'three';
import { PI, V3, abs } from '../core/util.js';
import {
  add,
  canv,
  craft,
  foil,
  hullGeo,
  lamp,
  loft,
  mDark,
  mSteel,
  mat,
  noMask,
  pilot,
  plate,
  tube,
} from './parts.js';
import { plume } from '../effects/plume.js';

export const body5 = new THREE.Group();
craft.add(body5);
const skin = (base, line, seed) =>
  canv(1024, 1024, (g) => {
    let s = seed;
    const q = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);
    for (let k = 0; k < 70; k++) {
      g.fillStyle = k % 2 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.07)';
      const x = q() * 1024,
        y = q() * 1024;
      g.fillRect(x, y, 40 + q() * 190, 20 + q() * 90);
    }
    g.lineWidth = 3;
    for (let k = 0; k < 34; k++) {
      // long seams with one angled step
      const x = q() * 1024,
        y = q() * 1024,
        l = 120 + q() * 340,
        d = (q() - 0.5) * 90;
      for (const [c, o] of [
        [line, 0],
        ['rgba(255,255,255,.10)', 3],
      ]) {
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(x, y + o);
        g.lineTo(x + l * 0.45, y + o);
        g.lineTo(x + l * 0.45 + abs(d), y + d + o);
        g.lineTo(x + l + abs(d), y + d + o);
        g.stroke();
      }
    }
    for (let k = 0; k < 120; k++) {
      g.fillStyle = 'rgba(210,205,200,.10)';
      g.fillRect(q() * 1024, q() * 1024, 8 + q() * 50, 1.5);
    }
  });
const mGraph = mat(0xffffff, 0.42, 0.55, { map: skin('#33363d', '#14161a', 11), side: THREE.DoubleSide }),
  mBone = mat(0xffffff, 0.5, 0.2, { map: skin('#b9b2a4', '#6b665c', 29), side: THREE.DoubleSide }),
  mRed = mat(0xb1331f, 0.45, 0.3, { side: THREE.DoubleSide }),
  mVoid = mat(0x050507, 0.9, 0.1, { side: THREE.DoubleSide });
export const mLift = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide });
const piv = (x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  body5.add(g);
  return g;
};
const hinged = (a, ca, b, cb, th, m) => {
  const g = piv(...a),
    d = b.map((v, i) => v - a[i]);
  foil([0, 0, 0], ca, d, cb, th, m, g);
  g.ax = V3(...d).normalize();
  if (g.ax.x < 0) g.ax.negate();
  return g;
};
// needle body, wide and flat at the tail
add(
  body5,
  hullGeo([
    [-9.6, -0.1, 0.01, -0.11, 0.02, -0.12, 0.01, -0.13, -0.14],
    [-8.6, 0.06, 0.12, 0.02, 0.26, -0.12, 0.13, -0.24, -0.27],
    [-7.0, 0.3, 0.3, 0.2, 0.56, -0.08, 0.32, -0.42, -0.47],
    [-5.0, 0.6, 0.46, 0.44, 0.88, 0.0, 0.52, -0.58, -0.66],
    [-2.8, 0.92, 0.6, 0.72, 1.16, 0.12, 0.74, -0.68, -0.78],
    [-0.4, 1.0, 0.7, 0.8, 1.46, 0.22, 0.98, -0.72, -0.8],
    [2.4, 0.86, 0.78, 0.72, 1.62, 0.26, 1.08, -0.62, -0.7],
    [5.0, 0.64, 0.82, 0.55, 1.5, 0.22, 1.02, -0.4, -0.46],
    [6.6, 0.44, 0.84, 0.38, 1.24, 0.14, 0.9, -0.2, -0.22],
  ]),
  mGraph,
);
// bone-coloured spine: a raised blade from the cockpit to the drive
add(
  body5,
  hullGeo([
    [-3.4, 1.0, 0.05, 0.98, 0.1, 0.9, 0.08, 0.8, 0.78],
    [-1.6, 1.32, 0.17, 1.2, 0.34, 0.92, 0.3, 0.78, 0.74],
    [1.4, 1.36, 0.16, 1.2, 0.42, 0.84, 0.36, 0.66, 0.6],
    [4.4, 1.0, 0.12, 0.86, 0.34, 0.58, 0.3, 0.44, 0.4],
    [7.2, 0.5, 0.03, 0.46, 0.08, 0.38, 0.06, 0.3, 0.28],
  ]),
  mBone,
);
// long visor of black glass
export const glass5 = add(
  body5,
  loft(
    [
      [-6.5, 0.05, 0.02, 0.34, 2],
      [-5.7, 0.36, 0.26, 0.42, 2.4],
      [-4.6, 0.5, 0.5, 0.56, 2.4],
      [-3.6, 0.48, 0.42, 0.78, 2.4],
      [-2.7, 0.3, 0.14, 1.0, 2.2],
    ],
    40,
  ),
  new THREE.MeshPhysicalMaterial({
    color: 0x0b0a12,
    roughness: 0.03,
    metalness: 0.6,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1,
    depthWrite: false,
  }),
);
glass5.castShadow = false;
glass5.renderOrder = 20;
pilot(body5, 0, 0.42, -4.2, 0x2a2c33, 0xb9b2a4);
export const hal = { fl: [], tail: [], can: [], bay: [], pl: [], vap: [] };
for (const q of [-1, 1]) {
  // gull wing, swept forward: up to the knee, then down to the tip
  foil([q * 1.2, 0.34, 0.5], 4.9, [q * 3.3, 1.08, -0.5], 2.9, 0.06, mGraph, body5);
  foil([q * 3.3, 1.08, -0.5], 2.45, [q * 6.3, 0.36, -3.1], 0.75, 0.055, mBone, body5);
  hal.fl.push([hinged([q * 3.34, 1.08, 1.95], 0.72, [q * 6.2, 0.38, -2.35], 0.3, 0.09, mRed), q]);
  tube(body5, V3(q * 3.3, 1.1, -1.35), V3(q * 3.3, 1.02, 2.7), 0.1, mRed);
  tube(body5, V3(q * 6.32, 0.36, -3.9), V3(q * 6.32, 0.34, -2.2), 0.045, mDark);
  // small fore-planes behind the nose
  const c = piv(q * 0.72, 0.02, -5.9);
  foil([0, 0, -0.35], 0.95, [q * 1.25, 0.1, 0.35], 0.35, 0.05, mBone, c);
  hal.can.push([c, q]);
  // swallow tail: two long blades that spread behind the drive
  const t = piv(q * 1.28, 0.16, 5.2);
  foil([0, 0, -0.9], 2.6, [q * 1.7, -0.28, 2.6], 1.5, 0.05, mGraph, t);
  foil([q * 1.7, -0.28, 2.6], 1.5, [q * 1.95, -0.34, 3.2], 1.05, 0.06, mRed, t);
  hal.tail.push([t, q]);
  // open slot intakes under the shoulder
  plate(
    body5,
    [
      [q * 1.02, -2.4],
      [q * 1.5, -1.3],
      [q * 1.56, 0.4],
      [q * 1.1, 0.4],
    ],
    0.02,
    mVoid,
    0,
    -0.32,
    0,
    0,
    0,
    q * 0.35,
  );
  for (let k = 0; k < 6; k++)
    add(
      body5,
      new THREE.BoxGeometry(0.42, 0.03, 0.05),
      mSteel,
      q * 1.3,
      -0.38,
      -1.5 + k * 0.32,
      0.4,
      0,
      q * 0.35,
    );
  // lift plates: three slats of light in each wing root
  for (let k = 0; k < 3; k++) {
    const x = q * (1.75 + k * 0.52),
      y = 0.36 + k * 0.17;
    plate(
      body5,
      [
        [-0.17, -0.2],
        [0, -0.5],
        [0.17, -0.2],
        [0.17, 2.5 - k * 0.5],
        [0, 2.8 - k * 0.5],
        [-0.17, 2.5 - k * 0.5],
      ],
      0.03,
      mVoid,
      x,
      y - 0.09,
      1.1 - k * 0.3,
      0,
      0,
      q * 0.32,
    );
    noMask(
      plate(
        body5,
        [
          [-0.1, -0.1],
          [0, -0.32],
          [0.1, -0.1],
          [0.1, 2.35 - k * 0.5],
          [0, 2.6 - k * 0.5],
          [-0.1, 2.35 - k * 0.5],
        ],
        0.02,
        mLift,
        x,
        y - 0.115,
        1.1 - k * 0.3,
        0,
        0,
        q * 0.32,
      ),
    );
  }
  const d = piv(q * 0.7, -0.72, 0.4);
  plate(
    d,
    [
      [0, -1.3],
      [-q * 0.32, -1.5],
      [-q * 0.66, -1.3],
      [-q * 0.66, 1.4],
      [-q * 0.32, 1.6],
      [0, 1.4],
    ],
    0.03,
    mBone,
    0,
    0,
    0,
  );
  hal.bay.push([d, q]);
  lamp(body5, q * 6.33, 0.36, -2.15, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  lamp(body5, q * 3.0, -0.14, 9.0, [4, 3.6, 3.2], 1, 0.04);
}
// keel blade, and the single wide drive slot
foil([0, -0.5, 2.6], 3.2, [0, -1.55, 4.3], 1.2, 0.05, mBone, body5);
add(body5, new THREE.BoxGeometry(2.3, 0.52, 0.5), mDark, 0, 0.12, 6.7);
add(body5, new THREE.BoxGeometry(2.06, 0.34, 0.06), mVoid, 0, 0.12, 6.95);
export const mDrive = new THREE.MeshBasicMaterial({ color: 0 });
for (let k = -4; k <= 4; k++)
  noMask(add(body5, new THREE.BoxGeometry(0.15, 0.26, 0.03), mDrive, k * 0.22, 0.12, 6.99));
for (const q of [-1, 1])
  hal.pl.push(
    plume(body5, q * 0.52, 0.12, 7.0, 0.46, 0.15, {
      core: [1.9, 0.8, 3.6],
      tail: [1.5, 0.35, 2.6],
      boxy: 1,
      len: 0.95,
    }),
  );
// three folding struts with blade feet
export const legs5 = [
  [-1.5, 2.4],
  [1.5, 2.4],
  [0, -4.6],
].map(([x, z]) => {
  const g = piv(x, -0.45, z),
    s = Math.sign(x);
  tube(g, V3(0, 0.1, 0), V3(s * 0.28, -0.85, 0.12), 0.085, mDark);
  tube(g, V3(s * 0.28, -0.8, 0.12), V3(s * 0.34, -1.62, 0), 0.055, mSteel);
  tube(g, V3(0, 0, -0.75), V3(s * 0.28, -0.8, 0.1), 0.04, mDark);
  plate(
    g,
    [
      [0, -0.62],
      [0.17, -0.1],
      [0.12, 0.5],
      [-0.12, 0.5],
      [-0.17, -0.1],
    ],
    0.07,
    mRed,
    s * 0.34,
    -1.68,
    0,
  );
  return g;
});
