/* The F-22: diamond wings, twin canted tails, flat vectoring nozzles and a one-piece canopy */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, min, sin } from '../core/util.js';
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
import { hotM, legs3 } from './f35.js';
import { plume } from '../effects/plume.js';

export const body4 = new THREE.Group();
craft.add(body4);
/* Paint: upper half of the picture is the plan view, lower half the side view. z runs left to right. */
const Z0 = -9.4,
  ZL = 19.4,
  PX = 3072 / ZL;
const paintT = canv(3072, 2048, (g) => {
  const X = (z) => (z - Z0) * PX,
    mid = '#6d7276',
    dark = '#565b60',
    lite = '#8d9294';
  let sd = 5;
  const q = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  g.fillStyle = mid;
  g.fillRect(0, 0, 3072, 2048);
  // two greys with soft edges
  const blob = (x, y, r, c) => {
    const a = g.createRadialGradient(x, y, r * 0.55, x, y, r);
    a.addColorStop(0, c);
    a.addColorStop(1, c + '00');
    g.fillStyle = a;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  for (const [z, w, r] of [
    [-4.2, 0.4, 1.7],
    [-1.4, 1.6, 1.5],
    [1.6, 0.6, 2.1],
    [2.7, 3.4, 1.7],
    [4.9, 5.3, 1.2],
    [5.8, 1.6, 1.7],
    [8.4, 3.2, 1.3],
  ])
    blob(X(z), w * PX, r * PX, dark);
  for (const [z, y, r] of [
    [-5, 0.6, 1.5],
    [-0.5, -0.5, 1.6],
    [5.2, 1.6, 1.4],
    [4.5, -0.4, 1.5],
  ])
    blob(X(z), 1024 + (3.6 - y) * PX, r * PX, dark);
  const line = (pts, c, w, close) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([a, b]) => g.lineTo(a, b));
    if (close) g.closePath();
    g.stroke();
  };
  const top = (L) => L.map(([z, x]) => [X(z), x * PX]),
    side = (L) => L.map(([z, y]) => [X(z), 1024 + (3.6 - y) * PX]);
  // pale leading and trailing edges
  const edge = (L) => line(top(L), lite, 30);
  edge([
    [-0.75, 2],
    [3.6, 6.78],
    [5.3, 6.78],
    [6.75, 2],
  ]);
  edge([
    [6.5, 1.9],
    [8.6, 4.4],
    [9.5, 4.4],
    [9.9, 1.9],
  ]);
  line(
    side([
      [2.9, 0.6],
      [5.45, 3.35],
      [7.3, 3.35],
      [7.6, 0.6],
    ]),
    lite,
    26,
  );
  g.fillStyle = lite;
  g.fillRect(0, 0, X(-8.55), 2048);
  // panel seams: dark groove with a pale lip
  const seam = (L, c) => {
      line(L, '#3c4145', 4, c);
      line(
        L.map(([a, b]) => [a + 3, b + 3]),
        '#8a8f92',
        1.5,
        c,
      );
    },
    saw = (z0, z1, x, n, amp, f = top) =>
      seam(f([...Array(n + 1)].map((_, k) => [z0 + ((z1 - z0) * k) / n, x + (k % 2 ? amp : 0)])));
  saw(-7.9, -7.9001, 0.1, 1, 1.4);
  for (const z of [-7.4, -5.9, -2.1, -0.4, 1.3, 3.1, 4.6, 6.1])
    seam(
      top([
        [z, 0],
        [z + 0.16, 0.35],
        [z, 0.7],
        [z + 0.2, 1.15],
        [z + 0.55, 2],
      ]),
    );
  for (const [z, w, l, h] of [
    [-1.9, 0.55, 1.3, 0.5],
    [0.2, 0.95, 1.5, 0.6],
    [2.1, 0.3, 1.2, 0.7],
    [3.7, 1.0, 1.3, 0.6],
    [5.1, 0.4, 1.2, 0.7],
    [1.2, 2.5, 1.3, 0.7],
    [2.9, 3.0, 1.2, 0.9],
    [3.9, 4.4, 0.9, 0.7],
  ])
    seam(
      top([
        [z, w],
        [z + 0.12, w + h * 0.5],
        [z, w + h],
        [z + l, w + h],
        [z + l + 0.12, w + h * 0.5],
        [z + l, w],
      ]),
      1,
    );
  seam(
    top([
      [5.05, 2.1],
      [4.35, 6.7],
    ]),
  );
  seam(
    top([
      [-0.1, 2],
      [3.95, 6.7],
    ]),
  );
  saw(-0.6, 3.6, 0.03, 14, 0.12);
  for (const [z, y, l, h] of [
    [-6.8, 0.0, 1.1, 0.5],
    [-5.2, -0.45, 1.0, 0.45],
    [-2.2, -0.35, 1.7, 0.7],
    [0.2, -0.45, 2.6, 0.8],
    [3.4, -0.3, 1.8, 0.6],
    [4.2, 1.2, 1.1, 0.8],
    [5.2, 2.2, 0.9, 0.7],
  ])
    seam(
      side([
        [z, y],
        [z + 0.13, y + h * 0.5],
        [z, y + h],
        [z + l, y + h],
        [z + l + 0.13, y + h * 0.5],
        [z + l, y],
      ]),
      1,
    );
  g.fillStyle = '#4a4f54';
  for (let k = 0; k < 900; k++) g.fillRect(q() * 3072, q() * 2048, 3, 3);
  // light streaks and stains
  for (let k = 0; k < 260; k++) {
    g.fillStyle = k % 2 ? 'rgba(30,33,36,.05)' : 'rgba(200,205,205,.045)';
    g.fillRect(q() * 3072, q() * 2048, 60 + q() * 340, 2 + q() * 9);
  }
});
const mDuct = mat(0x7d8283, 0.7, 0.05, { side: THREE.DoubleSide }),
  mSkin = mat(0xc4c8cb, 0.6, 0.2, {
    map: paintT,
    bumpMap: paintT,
    bumpScale: 0.6,
    side: THREE.DoubleSide,
  }),
  mEdge = mat(0x777c80, 0.42, 0.5),
  mBlack = mat(0x070809, 1, 0, { side: THREE.DoubleSide }),
  mHot = mat(0x57524c, 0.45, 0.8, { side: THREE.DoubleSide }),
  mGoldC = new THREE.MeshPhysicalMaterial({
    color: 0x6b4a18,
    roughness: 0.03,
    metalness: 0.75,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
    depthWrite: false,
  });
const piv = (x, y, z, par = body4) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  par.add(g);
  return g;
};
/* Flat-sided body: sections of points joined by straight, sharp-edged panels */
function prism(secs, m, par = body4, closed = true) {
  const p = [],
    n = secs[0].length,
    t = (a, b, c) => p.push(...a, ...b, ...c);
  for (let i = 0; i < secs.length - 1; i++)
    for (let k = 0; k < n - (closed ? 0 : 1); k++) {
      const a = secs[i][k],
        b = secs[i][(k + 1) % n],
        c = secs[i + 1][k],
        d = secs[i + 1][(k + 1) % n];
      t(a, c, b);
      t(b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return add(par, g, m);
}
add(
  body4,
  hullGeo([
    [-9.2, -0.02, 0.012, -0.03, 0.03, -0.045, 0.012, -0.06, -0.07],
    [-8.9, 0.1, 0.12, 0.06, 0.2, -0.04, 0.12, -0.16, -0.19],
    [-8.2, 0.27, 0.26, 0.18, 0.44, -0.02, 0.27, -0.33, -0.39],
    [-7.0, 0.5, 0.44, 0.34, 0.72, 0.02, 0.45, -0.51, -0.59],
    [-5.6, 0.72, 0.58, 0.5, 0.95, 0.08, 0.62, -0.64, -0.72],
    [-3.8, 0.94, 0.7, 0.74, 1.1, 0.17, 0.78, -0.72, -0.8],
    [-1.8, 1.16, 0.8, 0.93, 1.2, 0.3, 0.88, -0.76, -0.84],
    [1.2, 1.14, 0.88, 0.95, 1.3, 0.38, 0.9, -0.77, -0.85],
    [4.2, 0.95, 0.88, 0.82, 1.3, 0.34, 0.85, -0.66, -0.74],
    [6.6, 0.68, 0.8, 0.6, 1.1, 0.26, 0.7, -0.42, -0.5],
    [7.9, 0.46, 0.5, 0.4, 0.7, 0.16, 0.4, -0.2, -0.24],
  ]),
  mSkin,
);
export const glass4 = add(
  body4,
  loft(
    [
      [-7.35, 0.05, 0.03, 0.42, 2],
      [-6.8, 0.36, 0.3, 0.47, 2],
      [-5.9, 0.56, 0.62, 0.55, 2.1],
      [-4.9, 0.6, 0.78, 0.65, 2.1],
      [-3.9, 0.55, 0.62, 0.82, 2.1],
      [-3.0, 0.42, 0.28, 0.98, 2],
      [-2.4, 0.2, 0.06, 1.1, 2],
    ],
    44,
  ),
  mGoldC,
);
glass4.castShadow = false;
glass4.renderOrder = 20;
pilot(body4, 0, 0.62, -4.85, 0x4c5344, 0x30343a);

export const jet4 = {
  slat: [],
  flap: [],
  ail: [],
  stab: [],
  rud: [],
  noz: [],
  bay: [],
  vap: [],
  gd: [],
  side: [],
  aux: [],
  fan: [],
};
const hinged = (a, ca, b, cb, th) => {
  const g = piv(...a),
    d = b.map((v, i) => v - a[i]);
  foil([0, 0, 0], ca, d, cb, th, mSkin, g);
  g.ax = V3(...d).normalize();
  if (g.ax.x < 0 && abs(d[1]) < 1) g.ax.negate();
  return g;
};
const rake = (z, L, q) => L.map(([x, y]) => [q * x, y, z + (x - 1.1) * 0.85 + (0.6 - y) * 0.42]);
for (const q of [-1, 1]) {
  // engine duct with a raked, four-cornered inlet
  const lip = [
    [1.14, 0.66],
    [1.78, 0.6],
    [2.02, 0.42],
    [1.72, -0.72],
    [1.06, -0.74],
  ];
  const flat = (z, L) => L.map(([x, y]) => [q * x, y, z]);
  prism(
    [
      rake(-3.55, lip, q),
      flat(-0.5, [
        [1.0, 0.86],
        [1.82, 0.7],
        [2.12, 0.4],
        [1.8, -0.8],
        [0.95, -0.83],
      ]),
      flat(3.2, [
        [0.9, 0.84],
        [1.78, 0.68],
        [2.12, 0.36],
        [1.78, -0.76],
        [0.85, -0.82],
      ]),
      flat(6.2, [
        [0.5, 0.72],
        [1.5, 0.6],
        [1.95, 0.28],
        [1.5, -0.42],
        [0.5, -0.5],
      ]),
      flat(7.55, [
        [0.1, 0.52],
        [1.36, 0.5],
        [1.46, 0.2],
        [1.36, -0.22],
        [0.1, -0.28],
      ]),
    ],
    mSkin,
  );
  const inn = lip.map(([x, y]) => [1.52 + (x - 1.52) * 0.93, -0.05 + (y + 0.05) * 0.95]);
  prism([rake(-3.56, lip, q), rake(-3.5, inn, q)], mEdge);
  prism(
    [
      rake(-3.5, inn, q),
      flat(
        -1.2,
        inn.map(([x, y]) => [1.38 + (x - 1.1) * 0.62, y * 0.86]),
      ),
    ],
    mDuct,
  );
  prism(
    [
      flat(
        -1.2,
        inn.map(([x, y]) => [1.38 + (x - 1.1) * 0.62, y * 0.86]),
      ),
      flat(
        0.6,
        inn.map(([x, y]) => [1.42 + (x - 1.1) * 0.5, y * 0.7]),
      ),
    ],
    mBlack,
  );
  // splitter gap beside the cockpit, and the strake that runs back to the wing
  plate(
    body4,
    [
      [q * 1.05, -3.2],
      [q * 1.75, -2.75],
      [q * 2.05, -0.6],
      [q * 2.05, 0.6],
      [q * 1.1, 0.6],
    ],
    0.05,
    mSkin,
    0,
    0.63,
    0,
  );
  // wing: clipped diamond, 13.6 m tip to tip
  foil([q * 1.95, 0.3, -0.35], 5.75, [q * 6.78, 0.12, 4.0], 0.95, 0.045, mSkin, body4);
  const sl = hinged([q * 2.05, 0.3, -0.62], 0.46, [q * 6.76, 0.12, 3.62], 0.3, 0.12);
  jet4.slat.push(sl);
  jet4.flap.push([hinged([q * 2.1, 0.29, 5.36], 1.35, [q * 4.35, 0.2, 5.12], 0.86, 0.075), q]);
  jet4.ail.push([hinged([q * 4.42, 0.2, 5.12], 0.84, [q * 6.7, 0.12, 4.93], 0.42, 0.075), q]);
  // tail boom and all-moving tail
  prism(
    [
      flat(5.6, [
        [1.45, 0.5],
        [2.0, 0.36],
        [2.0, 0.02],
        [1.45, -0.3],
      ]),
      flat(8.2, [
        [1.42, 0.38],
        [1.86, 0.3],
        [1.86, 0.04],
        [1.42, -0.12],
      ]),
      flat(9.0, [
        [1.5, 0.26],
        [1.8, 0.24],
        [1.8, 0.1],
        [1.5, 0.06],
      ]),
      flat(9.05, [
        [1.6, 0.2],
        [1.7, 0.2],
        [1.7, 0.16],
        [1.6, 0.16],
      ]),
    ],
    mSkin,
  );
  const st = piv(q * 1.9, 0.2, 8.0);
  foil([0, 0, -1.55], 3.3, [q * 2.5, -0.02, 0.7], 0.95, 0.036, mSkin, st);
  jet4.stab.push([st, q]);
  // fin, canted 28 degrees, with a separate rudder
  foil([q * 1.66, 0.45, 2.95], 3.5, [q * 3.2, 3.35, 5.5], 1.2, 0.045, mSkin, body4);
  jet4.rud.push(hinged([q * 1.7, 0.52, 6.46], 1.15, [q * 3.17, 3.3, 6.7], 0.55, 0.05));
  // flat nozzle: fixed side walls, two moving wedges, 20 degrees up or down
  const N = { up: piv(q * 0.73, 0.42, 7.5), lo: piv(q * 0.73, -0.2, 7.5) };
  for (const [g, s] of [
    [N.up, 1],
    [N.lo, -1],
  ]) {
    prism(
      [
        [
          [-0.6, s * 0.05, 0],
          [0.6, s * 0.05, 0],
          [0.6, -s * 0.05, 0],
          [-0.6, -s * 0.05, 0],
        ],
        [
          [-0.58, 0, 1.15],
          [0.58, 0, 1.15],
          [0.58, -s * 0.05, 1.15],
          [-0.58, -s * 0.05, 1.15],
        ],
      ],
      mSkin,
      g,
    );
    plate(
      g,
      [
        [-0.58, 1.13],
        [0.58, 1.13],
        [0.3, 1.52],
        [0, 1.74],
        [-0.3, 1.52],
      ],
      0.03,
      mHot,
      0,
      0.0,
      0,
    );
    for (let k = -2; k <= 2; k++)
      add(g, new THREE.BoxGeometry(0.012, 0.012, 1.1), mDark, k * 0.22, -s * 0.06, 0.6);
  }
  for (const s of [-1, 1])
    plate(
      body4,
      [
        [0, 7.4],
        [0.5, 7.45],
        [0.42, 8.35],
        [0.1, 8.5],
      ],
      0.06,
      mHot,
      q * 0.73 + s * 0.64 + 0.03,
      -0.14,
      0,
      0,
      0,
      PI / 2,
    );
  noMask(add(body4, new THREE.PlaneGeometry(1.14, 0.46), hotM, q * 0.73, 0.11, 7.72));
  N.fl = plume(piv(q * 0.73, 0.11, 7.9), 0, 0, 0, 0.52, 0.2, { boxy: 1 });
  jet4.noz.push(N);
  // main weapon bay door, and gear doors
  const bay = [
    [0, -1.2],
    [-q * 0.4, -1.32],
    [-q * 0.8, -1.2],
    [-q * 0.8, 2.5],
    [-q * 0.4, 2.62],
    [0, 2.5],
  ];
  plate(body4, bay, 0.005, mBlack, q * 0.84, -0.835, 0).castShadow = false;
  const d = piv(q * 0.84, -0.85, 0);
  plate(d, bay, 0.022, mSkin, 0, 0, 0);
  jet4.bay.push([d, q]);
  const gd = piv(q * 1.95, -0.6, 2.2);
  plate(
    gd,
    [
      [-q * 0.62, -0.85],
      [-q * 0.3, -0.72],
      [0, -0.85],
      [0, 0.8],
      [-q * 0.3, 0.92],
      [-q * 0.62, 0.8],
    ],
    0.03,
    mEdge,
    0,
    0,
    0,
  );
  jet4.gd.push([gd, q]);
  const nd = piv(q * 0.26, -0.72, -5.2);
  plate(
    nd,
    [
      [-q * 0.25, -0.8],
      [0, -0.7],
      [0, 0.7],
      [-q * 0.25, 0.8],
    ],
    0.025,
    mEdge,
    0,
    0.02,
    0,
  );
  jet4.gd.push([nd, q]);
  lamp(body4, q * 6.79, 0.12, 4.6, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  lamp(body4, q * 3.2, 3.38, 6.6, [4, 3.6, 3.2], 1, 0.04);
  const v = noMask(
    add(
      body4,
      new THREE.PlaneGeometry(4.4, 3.2),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaMap: canv(128, 128, (g) => {
          const a = g.createRadialGradient(64, 64, 4, 64, 64, 62);
          a.addColorStop(0, '#fff');
          a.addColorStop(1, '#000');
          g.fillStyle = a;
          g.fillRect(0, 0, 128, 128);
        }),
      }),
      q * 3.4,
      0.6,
      1.9,
      -PI / 2,
    ),
  );
  v.renderOrder = 18;
  jet4.vap.push(v);
  // tail letters, laid on the canted fin
  const Y = V3(q * 1.54, 2.9, 0).normalize(),
    X3 = V3(0, 0, -q),
    n = X3.clone().cross(Y),
    t = add(
      body4,
      new THREE.PlaneGeometry(1.15, 0.58),
      mat(0xffffff, 0.5, 0.3, {
        transparent: true,
        depthWrite: false,
        map: canv(512, 256, (g) => {
          g.fillStyle = '#3b4044';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = '700 200px "Saira Condensed",sans-serif';
          g.fillText('SW', 256, 136);
        }),
      }),
    );
  t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X3, Y, n));
  t.position.set(q * 2.45, 1.95, 5.75).addScaledVector(n, 0.13);
  t.castShadow = false;
  t.renderOrder = 2;
}
// air-data probes, gun port in the right shoulder, arresting-hook fairing
for (const q of [-1, 1]) tube(body4, V3(q * 0.42, 0.0, -7.9), V3(q * 0.56, 0.0, -8.25), 0.014, mSteel);
add(body4, new THREE.BoxGeometry(0.26, 0.03, 0.75), mBlack, 1.45, 0.79, -0.95, 0.03, 0, -0.2);
prism(
  [
    [
      [-0.08, -0.72, 3.2],
      [0.08, -0.72, 3.2],
      [0, -0.74, 3.2],
    ],
    [
      [-0.12, -0.6, 4.4],
      [0.12, -0.6, 4.4],
      [0, -0.86, 4.4],
    ],
    [
      [-0.08, -0.36, 6.8],
      [0.08, -0.36, 6.8],
      [0, -0.6, 6.8],
    ],
  ],
  mEdge,
);
export const legs4 = [
  [-1.62, 2.2],
  [1.62, 2.2],
  [0, -5.2],
].map(([x, z], i) => {
  const g = legs3[i].clone();
  g.position.set(x, -0.45, z);
  body4.add(g);
  return g;
});
/* Small parts */
{
  const m = mat(0x8b9092, 0.45, 0.45),
    rib = mat(0x3a3e42, 0.5, 0.5),
    formation = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.95, 0.42) }),
    red = mat(0x8d2a20, 0.6, 0.1);
  // saw-tooth strips where the big panels meet
  const saw = (par, z, w, y, up, n = 9, c = m) => {
    const pts = [];
    for (let k = 0; k <= n; k++) pts.push([-w + (2 * w * k) / n, z + (k % 2 ? 0.13 : 0)]);
    for (let k = n; k >= 0; k--) pts.push([-w + (2 * w * k) / n, z + 0.045 + (k % 2 ? 0.13 : 0)]);
    plate(par, pts, 0.012, c, 0, y, 0, up);
  };
  saw(body4, 6.55, 0.62, 0.71, 0.1, 9);
  saw(body4, -0.55, 0.52, 1.19, 0, 7);
  saw(body4, 2.6, 0.55, 1.085, 0.05, 7);
  saw(body4, -1.62, 0.7, -0.8, 0, 9);
  saw(body4, 2.75, 0.7, -0.79, 0, 9);
  // canopy sill with teeth at each end, and the frame bow inside the glass
  for (const q of [-1, 1]) {
    const c = [];
    for (const [z, x, y] of [
      [-7.3, 0.08, 0.44],
      [-6.8, 0.38, 0.48],
      [-5.9, 0.575, 0.56],
      [-4.9, 0.615, 0.66],
      [-3.9, 0.565, 0.83],
      [-3.0, 0.43, 0.99],
      [-2.45, 0.21, 1.1],
    ])
      c.push(V3(q * x, y, z));
    add(body4, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 60, 0.026, 6), m);
  }
  // cockpit: coaming, display glass, side consoles, seat rails
  add(
    body4,
    loft(
      [
        [-6.5, 0.2, 0.05, 0.52, 2.5],
        [-5.95, 0.42, 0.13, 0.6, 2.5],
        [-5.5, 0.44, 0.1, 0.66, 2.5],
      ],
      20,
    ),
    rib,
  );
  const hg = add(
    body4,
    new THREE.PlaneGeometry(0.3, 0.26),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fe0b0,
      transparent: true,
      opacity: 0.22,
      roughness: 0.02,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0,
    0.98,
    -5.72,
    -0.5,
  );
  glass4.add(hg); // hidden with the canopy in the cockpit view, where the display is drawn on the screen
  hg.castShadow = false;
  hg.renderOrder = 19;
  for (const q of [-1, 1]) {
    tube(glass4, V3(q * 0.15, 0.86, -5.75), V3(q * 0.15, 1.08, -5.66), 0.012, rib);
    add(body4, new THREE.BoxGeometry(0.16, 0.08, 1.3), rib, q * 0.44, 0.63, -4.95);
    tube(body4, V3(q * 0.12, 0.6, -4.42), V3(q * 0.12, 1.24, -4.2), 0.02, mSteel);
    // engine face deep in the intake: hub and blades catch the light
    const f = piv(q * 1.55, -0.03, -0.75);
    const hub = add(f, new THREE.ConeGeometry(0.13, 0.3, 16), mSteel, 0, 0, -0.12, -PI / 2);
    hub.castShadow = false;
    for (let k = 0; k < 18; k++) {
      const b = add(
        f,
        new THREE.BoxGeometry(0.05, 0.42, 0.015),
        mSteel,
        sin((k * PI) / 9) * 0.31,
        cos((k * PI) / 9) * 0.31,
        0,
        0,
        0,
        (-k * PI) / 9,
      );
      b.rotateY(0.6);
    }
    f.scale.setScalar(0.72);
    jet4.fan.push(f);
    // side weapon bay in the wall of the duct: two doors, hinged at the top and at the bottom
    const A = [
      [0, -1.9],
      [0.13, -2.02],
      [0.26, -1.9],
      [0.26, 1.35],
      [0.13, 1.47],
      [0, 1.35],
    ];
    for (const e of [0, 1]) {
      const d = piv(q * (e ? 1.9 : 2.045), e ? -0.41 : 0.12, 0);
      d.base = q * (e ? 1.31 : -1.83);
      const p = plate(
        d,
        A.map(([a, z]) => [q * a, z]),
        0.018,
        mSkin,
        0,
        0,
        0,
      );
      p.castShadow = false;
      d.rotation.z = d.base;
      jet4.side.push([d, q, e]);
    }
    // bleed grids behind the intake, above and below
    for (let k = 0; k < 9; k++)
      add(
        body4,
        new THREE.BoxGeometry(0.5, 0.014, 0.022),
        mDark,
        q * 1.42,
        0.79,
        -2.15 + k * 0.062,
        0,
        0,
        -q * 0.16,
      );
    const ax = piv(q * 1.18, 0.86, 0.35);
    plate(
      ax,
      [
        [0, 0],
        [q * 0.24, -0.06],
        [q * 0.48, 0],
        [q * 0.48, 0.5],
        [q * 0.24, 0.56],
        [0, 0.5],
      ],
      0.02,
      m,
      0,
      0,
      0,
      0,
      0,
      -q * 0.18,
    );
    jet4.aux.push([ax, q]);
    // formation-light strips
    for (const [x, y, z, w, ry, rz] of [
      [0.99, 0.02, -5.35, 1.0, q * (PI / 2 + 0.1), 0],
      [2.545, 2.15, 6.3, 0.55, q * (PI / 2), 0],
      [6.7, 0.17, 4.35, 0.5, q * (PI / 2), 0],
    ]) {
      const o = noMask(add(body4, new THREE.PlaneGeometry(w, 0.075), formation, q * x, y, z, 0, ry, rz));
      if (y > 2) o.rotateX(-0.49);
      o.position.x += q * 0.012;
    }
    // gear wells, hinges on the control surfaces, static wicks, vents, tie-down marks
    plate(
      body4,
      [
        [q * 1.33, 1.35],
        [q * 1.95, 1.35],
        [q * 1.95, 3.05],
        [q * 1.33, 3.05],
      ],
      0.004,
      mBlack,
      0,
      -0.765,
      0,
    ).castShadow = false;
    for (const [x, z] of [
      [2.7, 5.25],
      [3.6, 5.16],
      [5.0, 5.0],
      [6.1, 4.93],
    ])
      add(body4, new THREE.BoxGeometry(0.07, 0.075, 0.5), m, q * x, 0.2 - (x - 2) * 0.03, z);
    for (let k = 0; k < 4; k++)
      tube(body4, V3(q * (5.0 + k * 0.42), 0.14, 5.42), V3(q * (5.0 + k * 0.42), 0.13, 5.6), 0.005, mDark);
    for (let k = 0; k < 5; k++)
      add(body4, new THREE.BoxGeometry(0.3, 0.012, 0.03), mDark, q * 0.62, 0.99 - k * 0.012, 3.55 + k * 0.08);
    // missile warning windows
    const w = add(body4, new THREE.CircleGeometry(0.085, 6), mBlack, q * 0.83, 0.33, -5.9, 0, q * 1.2);
    w.position.x += q * 0.035;
    // red lines around the intakes, and nozzle saw teeth
    for (const [a, b] of [
      [
        [1.14, 0.66],
        [1.78, 0.6],
      ],
      [
        [1.78, 0.6],
        [2.02, 0.42],
      ],
      [
        [2.02, 0.42],
        [1.72, -0.72],
      ],
      [
        [1.72, -0.72],
        [1.06, -0.74],
      ],
    ]) {
      const r = ([x, y]) => V3(q * (x + 0.012), y + 0.008, -3.42 + (x - 1.1) * 0.85 + (0.6 - y) * 0.42);
      tube(body4, r(a), r(b), 0.013, red);
    }
  }
  // glowing flame-holder bars inside each nozzle
  for (const n of jet4.noz)
    for (let k = -2; k <= 2; k++)
      noMask(add(n.fl.parent, new THREE.BoxGeometry(0.02, 0.36, 0.03), mDark, k * 0.2, 0, -0.14));
  // refuelling door on the spine, landing light, antenna blades
  plate(
    body4,
    [
      [-0.13, 0.9],
      [0.13, 0.9],
      [0.2, 1.2],
      [0.13, 1.75],
      [-0.13, 1.75],
      [-0.2, 1.2],
    ],
    0.014,
    m,
    0,
    1.165,
    0,
    0.012,
  );
  for (const [y, z] of [
    [-0.86, -2.4],
    [-0.86, 3.0],
  ])
    plate(
      body4,
      [
        [-0.012, -0.14],
        [0.012, -0.14],
        [0.012, 0.16],
        [-0.012, 0.16],
      ],
      0.16,
      m,
      0,
      y,
      z,
    );
}
/* Project the paint onto every painted panel, in rest pose */
{
  body4.updateMatrixWorld(true);
  const inv = body4.matrixWorld.clone().invert(),
    M = new THREE.Matrix4();
  body4.traverse((o) => {
    if (!o.isMesh || o.material !== mSkin) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      P = g.attributes.position,
      uv = new Float32Array(P.count * 2),
      t = [V3(), V3(), V3()],
      n = V3(),
      e = V3();
    M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < P.count; i += 3) {
      for (let k = 0; k < 3; k++) t[k].fromBufferAttribute(P, i + k).applyMatrix4(M);
      n.copy(t[1]).sub(t[0]).cross(e.copy(t[2]).sub(t[0])).normalize();
      for (let k = 0; k < 3; k++) {
        const a = t[k],
          row = abs(n.y) < 0.6 ? 1024 + (3.6 - a.y) * PX : min(abs(a.x) * PX, 1020);
        uv[(i + k) * 2] = clamp(((a.z - Z0) * PX) / 3072);
        uv[(i + k) * 2 + 1] = 1 - row / 2048;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.geometry = g;
  });
}
