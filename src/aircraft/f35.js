/* The F-35B: lift fan, turning nozzle and moving surfaces */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, floor, lerp, max, min, rnd, sin } from '../core/util.js';
import { U } from '../core/renderer.js';
import {
  add,
  body3,
  canv,
  craft,
  flush,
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
import { mGlassD } from './sirocco.js';

craft.add(body3);
const PM = 196,
  jetT = canv(3072, 3072, (g) => {
    const B = '#606367',
      L = '#797d81',
      D = '#3f4246',
      tz = (z) => (z + 7.8) * PM;
    g.fillStyle = B;
    g.fillRect(0, 0, 3072, 3072);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 3072,
        y = rnd() * 3072,
        q = 90 + rnd() * 260,
        a = g.createRadialGradient(x, y, 0, x, y, q);
      a.addColorStop(0, rnd() < 0.5 ? 'rgba(120,114,102,.10)' : 'rgba(24,23,21,.12)');
      a.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '170,164,150' : '20,20,18'},${rnd() * 0.06})`;
      g.fillRect(rnd() * 3072, rnd() * 3072, rnd() * 120, 1 + rnd() * 2);
    }
    const row = (f) => (z, v) => [tz(z), f(v)],
      top = row((x) => x * PM),
      bot = row((x) => 1083 + x * PM),
      side = row((y) => 2166 + (3 - y) * PM);
    const line = (P, pts, c, w, close) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineJoin = 'miter';
      g.beginPath();
      pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p)));
      close && g.closePath();
      g.stroke();
    };
    const fill = (P, pts, c) => {
      g.fillStyle = c;
      g.beginPath();
      pts.forEach((p) => g.lineTo(...P(...p)));
      g.fill();
    };
    const pan = (P, z0, v0, z1, v1, n = 4, d = 0.07, f = 0) => {
      const p = [];
      for (let k = 0; k <= n; k++) p.push([z0 + (k % 2 ? -d : 0), v0 + ((v1 - v0) * k) / n]);
      for (let k = n; k >= 0; k--) p.push([z1 + (k % 2 ? d : 0), v0 + ((v1 - v0) * k) / n]);
      if (f) fill(P, p, f);
      line(P, p, L, 10, 1);
      line(P, p, '#5f5f63', 2, 1);
    };
    const clip = (y, h, f) => {
      g.save();
      g.beginPath();
      g.rect(0, y, 3072, h);
      g.clip();
      f();
      g.restore();
    };
    for (const [P, y] of [
      [top, 0],
      [bot, 1083],
    ])
      clip(y, 1083, () => {
        // wings and tailplanes: light edge treatment, control-surface gaps, rivets
        line(
          P,
          [
            [-1.25, 1.7],
            [1.5, 5.45],
          ],
          L,
          46,
        );
        line(
          P,
          [
            [-0.72, 1.75],
            [1.9, 5.35],
          ],
          L,
          9,
        );
        line(
          P,
          [
            [1.2, 5.32],
            [3.4, 5.32],
          ],
          L,
          30,
        );
        line(
          P,
          [
            [4.05, 1.75],
            [3.12, 5.4],
          ],
          L,
          34,
        );
        line(
          P,
          [
            [3.0, 1.9],
            [2.68, 5.25],
          ],
          D,
          6,
        );
        line(
          P,
          [
            [2.86, 1.9],
            [2.54, 5.25],
          ],
          L,
          12,
        );
        pan(P, 1.75, 4.72, 2.35, 5.12, 2, 0.06);
        line(
          P,
          [
            [0.9, 2.2],
            [1.7, 4.6],
          ],
          D,
          2,
        );
        line(
          P,
          [
            [2.0, 2.2],
            [2.2, 4.8],
          ],
          D,
          2,
        );
        for (const x of [2.7, 3.5, 4.3])
          line(
            P,
            [
              [-0.7 + (x - 1.7) * 0.7, x],
              [3, x],
            ],
            D,
            2,
          );
        line(
          P,
          [
            [4.72, 1.5],
            [6.3, 3.45],
          ],
          L,
          30,
        );
        line(
          P,
          [
            [6.2, 3.36],
            [7.6, 3.36],
          ],
          L,
          22,
        );
        line(
          P,
          [
            [7.32, 1.5],
            [7.55, 3.4],
          ],
          L,
          26,
        );
      });
    // absorber strips with saw-tooth edges, in rows over the engine bay and shoulders
    const rib = (z, a, b, w = 0.13, c = '#74787c') => {
      const n = max(3, Math.round((b - a) / 0.1)),
        p = [];
      for (let k = 0; k <= n; k++) p.push([z - w / 2 - (k % 2 ? 0.035 : 0), a + ((b - a) * k) / n]);
      for (let k = n; k >= 0; k--) p.push([z + w / 2 + (k % 2 ? 0.035 : 0), a + ((b - a) * k) / n]);
      fill(top, p, c);
    };
    clip(0, 1083, () => {
      for (let k = 0; k < 11; k++) rib(1.35 + k * 0.34, 0.3, k % 4 == 3 ? 1.3 : 1.02);
      for (let k = 0; k < 7; k++) rib(-1.75 + k * 0.3, 1.0 + (k % 2) * 0.05, 1.62);
      for (let k = 0; k < 4; k++) rib(0.75 + k * 0.3, 1.18, 1.66);
      fill(
        top,
        [
          [-1.0, 1.12],
          [-0.45, 1.12],
          [-0.45, 1.3],
          [-0.3, 1.3],
          [-0.3, 1.48],
          [-0.85, 1.48],
          [-0.85, 1.3],
          [-1.0, 1.3],
        ],
        '#34373a',
      );
      line(
        top,
        [
          [1.2, 0.24],
          [5.1, 0.24],
        ],
        L,
        9,
      );
      pan(top, 4.95, 0.08, 5.4, 0.5, 4);
      line(
        top,
        [
          [-2.15, 0.74],
          [-0.32, 0.74],
        ],
        D,
        3,
      );
      line(
        top,
        [
          [-0.3, 0],
          [-0.3, 0.74],
        ],
        D,
        3,
      );
      line(
        top,
        [
          [-0.28, 0.05],
          [1.12, 0.05],
        ],
        D,
        4,
      );
      line(
        top,
        [
          [0.05, 0],
          [0.05, 0.6],
          [1.08, 0.6],
          [1.08, 0],
        ],
        L,
        8,
      );
      fill(
        top,
        [
          [2.0, 2.75],
          [2.35, 2.7],
          [2.35, 3.15],
          [2.0, 3.2],
        ],
        '#4a4d51',
      );
      line(
        top,
        [
          [-7.08, 0],
          [-7.08, 1],
        ],
        D,
        3,
      );
      line(
        top,
        [
          [-7.0, 0],
          [-7.0, 1],
        ],
        L,
        7,
      );
      line(
        top,
        [
          [-5.95, 0.0],
          [-5.6, 0.5],
          [-4.6, 0.74],
          [-3.6, 0.78],
          [-2.6, 0.45],
        ],
        L,
        9,
      );
    });
    clip(1083, 1083, () => {
      pan(bot, -2.3, 0.08, 1.7, 0.88, 8, 0.1);
      pan(bot, 0.6, 1.05, 2.2, 1.7, 5);
      pan(bot, -5.4, 0.0, -3.9, 0.26, 3);
      pan(bot, 2.3, 0.1, 4.3, 0.7, 6);
      line(
        bot,
        [
          [-7.04, 0],
          [-7.04, 1],
        ],
        L,
        7,
      );
      for (const z of [-6.2, -3.4, 2.0, 4.6])
        line(
          bot,
          [
            [z, 0],
            [z, 1.7],
          ],
          D,
          2,
        );
    });
    // side view: darker lower nose, outlined bays, inlet cheek, fins
    clip(2166, 906, () => {
      fill(
        side,
        [
          [-7.0, -0.12],
          [-3.2, 0.12],
          [-3.2, -1],
          [-7.0, -0.6],
        ],
        '#52555a',
      );
      line(
        side,
        [
          [-7.0, -0.12],
          [-3.2, 0.12],
        ],
        L,
        9,
      );
      line(
        side,
        [
          [-7.04, 0.4],
          [-7.04, -0.7],
        ],
        L,
        7,
      );
      pan(side, -6.5, -0.42, -5.9, -0.16, 2, 0.06);
      pan(side, -4.75, -0.55, -4.0, -0.1, 4, 0.06, '#45484c');
      pan(side, -2.75, -0.45, -2.0, 0.12, 4, 0.06);
      pan(side, -1.7, -0.45, -0.1, 0.1, 6, 0.08, '#54575b');
      pan(side, 0.3, -0.42, 1.5, 0.08, 4, 0.08);
      line(
        side,
        [
          [2.82, 0.4],
          [4.5, 3],
        ],
        L,
        34,
      );
      line(
        side,
        [
          [4.5, 2.93],
          [6.1, 2.93],
        ],
        L,
        26,
      );
      line(
        side,
        [
          [5.98, 0.5],
          [6.05, 3],
        ],
        L,
        26,
      );
      line(
        side,
        [
          [5.25, 0.5],
          [5.6, 2.95],
        ],
        D,
        6,
      );
      line(
        side,
        [
          [5.12, 0.5],
          [5.48, 2.95],
        ],
        L,
        11,
      );
      pan(side, 3.7, 0.85, 4.7, 1.15, 2, 0.05);
      for (const y of [1.3, 2, 2.5])
        line(
          side,
          [
            [3.3, y],
            [5.2, y],
          ],
          D,
          2,
        );
    });
    g.fillStyle = 'rgba(30,30,32,.42)';
    for (let z = -6.4; z < 5.4; z += 0.4)
      for (let v = 0.1; v < 1.7; v += 0.055) {
        g.fillRect(tz(z), v * PM, 1.8, 1.8);
        g.fillRect(tz(z), 1083 + v * PM, 1.8, 1.8);
        if (v < 1.2) g.fillRect(tz(z), 2166 + (2.2 + v) * PM, 1.8, 1.8);
      }
  });
jetT.anisotropy = 8;
const mJet = mat(0xffffff, 0.38, 0.55, { map: jetT, side: THREE.DoubleSide }),
  mJet2 = mJet,
  mJetE = mat(0x606367, 0.4, 0.55),
  mBlk = mat(0x060708, 1, 0, { side: THREE.DoubleSide }),
  mGold = new THREE.MeshPhysicalMaterial({
    color: 0x17120a,
    roughness: 0.03,
    metalness: 0.55,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1,
    depthWrite: false,
  });
const hullJ = add(
  body3,
  hullGeo([
    [-7.8, -0.1, 0.012, -0.115, 0.025, -0.13, 0.012, -0.145, -0.155],
    [-7.55, 0.05, 0.15, 0.02, 0.24, -0.13, 0.15, -0.3, -0.34],
    [-7.1, 0.19, 0.32, 0.1, 0.47, -0.12, 0.31, -0.44, -0.5],
    [-6.4, 0.35, 0.5, 0.23, 0.75, -0.09, 0.48, -0.57, -0.64],
    [-5.5, 0.5, 0.66, 0.36, 1.0, -0.03, 0.65, -0.66, -0.74],
    [-4.4, 0.68, 0.78, 0.5, 1.16, 0.05, 0.77, -0.74, -0.83],
    [-3.3, 1.0, 0.84, 0.72, 1.22, 0.13, 0.84, -0.81, -0.91],
    [-2.3, 1.28, 0.86, 0.96, 1.18, 0.18, 0.84, -0.82, -0.92],
    [-1.4, 1.25, 0.7, 0.9, 0.9, 0.2, 0.6, -0.6, -0.7],
  ]),
  mJet,
);

/* Blended centre body. Half section: top, shoulder, junction, outer top corner | outer bottom corner | inner bottom, keel. */
const BS = [
  [-3.3, 0.96, 0.8, 0.68, 1.12, 0.34, 1.74, 0.3, 1.66, -0.5, 1.05, -0.84, -0.88],
  [-2.2, 1.31, 0.9, 0.99, 1.28, 0.56, 1.84, 0.33, 1.74, -0.58, 1.1, -0.92, -0.98],
  [-0.8, 1.36, 0.92, 1.05, 1.38, 0.66, 1.9, 0.31, 1.78, -0.6, 1.1, -0.95, -1.03],
  [0.8, 1.25, 0.9, 0.99, 1.38, 0.65, 1.92, 0.26, 1.76, -0.52, 1.08, -0.9, -1],
  [2.6, 1.04, 0.78, 0.84, 1.3, 0.57, 1.86, 0.22, 1.6, -0.36, 1, -0.74, -0.84],
  [4.4, 0.86, 0.64, 0.7, 1.12, 0.48, 1.74, 0.2, 1.42, -0.14, 0.8, -0.5, -0.64],
  [5.7, 0.68, 0.5, 0.55, 0.88, 0.38, 1.6, 0.18, 1.2, 0.0, 0.55, -0.36, -0.5],
];
{
  const p = [],
    ix = [],
    sub = 6,
    n = (BS.length - 1) * sub + 1,
    cr = (a, b, c, d, t) =>
      b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const run = (f, K) => {
    const o = p.length / 3;
    for (let i = 0; i < n; i++) {
      const a = min(floor(i / sub), BS.length - 2),
        t = i / sub - a,
        v = BS[0].map((_, k) =>
          k
            ? cr(BS[max(a - 1, 0)][k], BS[a][k], BS[a + 1][k], BS[min(a + 2, BS.length - 1)][k], t)
            : lerp(BS[a][0], BS[a + 1][0], t),
        ),
        c = f(v),
        m = c.length - 1;
      for (let k = 0; k <= K; k++) {
        const g = (k / K) * m,
          j = min(floor(g), m - 1),
          e = g - j,
          P = (q) => c[clamp(q, 0, m)],
          X = [0, 1].map((d) =>
            m < 2 ? lerp(c[0][d], c[1][d], e) : cr(P(j - 1)[d], P(j)[d], P(j + 1)[d], P(j + 2)[d], e),
          );
        p.push(X[0], X[1], v[0] - max(0, abs(X[0]) - 1.1) * 0.85 * clamp((-1.4 - v[0]) / 1.9));
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < K; k++) {
        const a = o + i * (K + 1) + k,
          b = a + K + 1;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  run(
    (v) => [
      [-v[6], v[7]],
      [-v[4], v[5]],
      [-v[2], v[3]],
      [0, v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
      [v[6], v[7]],
    ],
    42,
  );
  run(
    (v) => [
      [v[6], v[7]],
      [v[8], v[9]],
    ],
    6,
  );
  run(
    (v) => [
      [-v[8], v[9]],
      [-v[6], v[7]],
    ],
    6,
  );
  run(
    (v) => [
      [v[8], v[9]],
      [v[10], v[11]],
      [0, v[12]],
      [-v[10], v[11]],
      [-v[8], v[9]],
    ],
    28,
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  add(body3, g, mJet);
}
export const glass3 = add(
  body3,
  loft(
    [
      [-6.05, 0.06, 0.03, 0.36, 2],
      [-5.5, 0.42, 0.34, 0.4, 2],
      [-4.7, 0.64, 0.64, 0.5, 2.1],
      [-3.9, 0.68, 0.72, 0.62, 2.1],
      [-3.2, 0.58, 0.45, 0.86, 2],
      [-2.6, 0.36, 0.18, 1.07, 2],
    ],
    40,
  ),
  mGold,
);
glass3.castShadow = false;
glass3.renderOrder = 20;
{
  const c = [];
  for (let k = 0; k <= 24; k++)
    c.push(V3(cos((k * PI) / 24) * 0.675, 0.59 + sin((k * PI) / 24) * 0.725, -4.12));
  add(body3, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 30, 0.018, 6), mDark);
} // canopy bow
pilot(body3, 0, 0.55, -3.65, 0x4c5344, 0x24272a);

// nacelles with real, open, forward-swept inlets and boundary-layer bumps
function nacelle(q) {
  // dark duct behind the angular lip, and the diverterless bump
  const D = [
      [-3.3, 1.1, 0.28, 1.7, 0.265, 1.62, -0.47, 1.07, -0.8],
      [-2.2, 1.0, 0.3, 1.62, 0.2, 1.54, -0.44, 0.95, -0.7],
      [-0.9, 0.7, 0.3, 1.2, 0.2, 1.15, -0.4, 0.7, -0.6],
    ],
    p = [],
    ix = [];
  for (const v of D)
    for (let k = 0; k < 5; k++) {
      const c = k % 4,
        x = v[1 + c * 2];
      p.push(q * x, v[2 + c * 2], v[0] - (v[0] < -3 ? max(0, x - 1.1) * 0.85 : 0) + 0.01);
    }
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 4; k++) {
      const a = i * 5 + k,
        b = a + 5;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  ix.push(10, 11, 12, 10, 12, 13);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  add(body3, g, mat(0x1b1b1a, 0.8, 0.1, { side: THREE.DoubleSide }));
  const b = add(body3, new THREE.SphereGeometry(1, 28, 20), mJetE, q * 0.92, -0.16, -3.15);
  b.scale.set(0.4, 0.42, 1.15);
  const t = add(
    body3,
    hullGeo([
      [4.6, 0.2, 0.12, 0.18, 0.3, 0.1, 0.1, 0.0, -0.02],
      [5.8, 0.2, 0.14, 0.18, 0.32, 0.12, 0.12, 0.02, 0],
      [7.1, 0.15, 0.05, 0.14, 0.1, 0.12, 0.05, 0.1, 0.09],
    ]),
    mJet,
    q * 1.36,
    0.03,
    0,
  );
}
const piv = (x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  body3.add(g);
  return g;
};
const hinged = (a, ca, b, cb, th, m = mJet2) => {
  const g = piv(...a),
    d = b.map((v, i) => v - a[i]);
  foil([0, 0, 0], ca, d, cb, th, m, g);
  g.ax = V3(...d).normalize();
  if (g.ax.x < 0 && abs(d[1]) < 1) g.ax.negate();
  return g;
}; // turns about its true, swept hinge line
export const jet = {
  flap: [],
  slat: [],
  stab: [],
  rud: [],
  door: [],
  vap: [],
  gd: [],
  aux: [],
  post: [],
  bay: [],
};
for (const q of [-1, 1]) {
  nacelle(q);
  foil([q * 1.62, 0.3, -2.75], 2.8, [q * 2.0, 0.21, -0.82], 0.85, 0.022, mJet2); // chine running back into the wing
  foil([q * 1.6, 0.2, -1.05], 4.12, [q * 5.35, 0.08, 1.5], 1.16, 0.046, mJet2);
  const sl = hinged([q * 1.95, 0.19, -0.86], 0.42, [q * 5.33, 0.08, 1.45], 0.24, 0.12);
  sl.children[0].position.z = -0.16;
  jet.slat.push(sl);
  jet.flap.push([hinged([q * 1.98, 0.19, 3.0], 1.0, [q * 5.2, 0.085, 2.64], 0.5, 0.06), q]);
  const st = piv(q * 1.5, 0.12, 6.1);
  foil([0, 0, -1.4], 2.6, [q * 1.9, -0.02, 0.2], 1.22, 0.04, mJet2, st);
  jet.stab.push([st, q]);
  foil([q * 1.22, 0.42, 2.85], 2.42, [q * 2.2, 2.95, 4.52], 1.06, 0.045, mJet2);
  const ru = hinged([q * 1.24, 0.46, 5.28], 0.74, [q * 2.19, 2.92, 5.59], 0.44, 0.05);
  jet.rud.push(ru);
  for (const t of [0, 1]) {
    const d = piv(q * (t ? 0.4 : 0.56), t ? -0.58 : -0.97, t ? 5.0 : -1.3);
    plate(
      d,
      t
        ? [
            [-q * 0.36, -0.7],
            [0, -0.62],
            [0, 0.62],
            [-q * 0.36, 0.7],
          ]
        : [
            [-q * 0.5, -0.8],
            [-q * 0.25, -0.68],
            [0, -0.8],
            [0, 0.72],
            [-q * 0.25, 0.84],
            [-q * 0.5, 0.72],
          ],
      0.035,
      mJetE,
      0,
      0,
      0,
    );
    jet.door.push([d, q]);
  }
  const ax = piv(q * 0.6, 1.13, 0.55);
  plate(
    ax,
    [
      [-q * 0.54, -0.55],
      [0, -0.5],
      [0, 0.5],
      [-q * 0.54, 0.55],
    ],
    0.03,
    mJetE,
    0,
    0.03,
    0,
  );
  jet.aux.push([ax, q]); // auxiliary inlet doors
  const rp = add(body3, new THREE.CylinderGeometry(0.17, 0.14, 0.12, 18), mBlk, q * 2.9, -0.02, 1.75);
  const rg = noMask(
    add(
      body3,
      new THREE.CircleGeometry(0.13, 16),
      new THREE.MeshBasicMaterial({ color: 0 }),
      q * 2.9,
      -0.085,
      1.75,
      PI / 2,
    ),
  );
  jet.post.push(rg);
  // main-gear doors
  const gd = piv(q * 1.74, -0.55, 1.35);
  plate(
    gd,
    [
      [-q * 0.62, -0.75],
      [-q * 0.3, -0.66],
      [0, -0.78],
      [0, 0.7],
      [-q * 0.3, 0.82],
      [-q * 0.62, 0.7],
    ],
    0.03,
    mJetE,
    0,
    -0.03,
    0,
  );
  jet.gd.push([gd, q]);
  const nd = piv(q * 0.24, -0.76, -4.6);
  plate(
    nd,
    [
      [-q * 0.23, -0.7],
      [0, -0.62],
      [0, 0.62],
      [-q * 0.23, 0.7],
    ],
    0.025,
    mJetE,
    0,
    0.02,
    0,
  );
  jet.gd.push([nd, q]);
  // distributed-aperture windows, lights, static wicks
  for (const [x, y, z, ry] of [
    [0.78, 0.12, -5.55, q * 1.05],
    [1.1, -0.42, -4.35, q * 1.3],
  ]) {
    const w = add(body3, new THREE.CircleGeometry(0.1, 6), mGlassD, q * x, y, z, 0, ry);
    w.position.x += q * 0.02;
    add(body3, new THREE.RingGeometry(0.1, 0.135, 6), mJetE, q * x + q * 0.021, y, z, 0, ry);
  }
  lamp(body3, q * 5.36, 0.06, 2.2, q < 0 ? [6, 0.3, 0.2] : [0.2, 5, 1]);
  lamp(body3, q * 2.21, 2.97, 5.2, [4, 3.6, 3.2], 1, 0.04);
  flush(body3, hullJ, q, 0.0, -6.35, 0.55, 0.05);
  for (let k = 0; k < 3; k++)
    tube(
      body3,
      V3(q * (4.1 + k * 0.45), 0.08, 3.4 - k * 0.03),
      V3(q * (4.1 + k * 0.45), 0.07, 3.62 - k * 0.03),
      0.006,
      mDark,
    );
  const vp = noMask(
    add(
      body3,
      new THREE.PlaneGeometry(3.4, 2.6),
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
      q * 2.9,
      0.42,
      1.0,
      -PI / 2,
    ),
  );
  vp.renderOrder = 18;
  jet.vap.push(vp);
}
{
  const g = new THREE.CylinderGeometry(0.21, 0.09, 0.24, 6);
  g.scale(1, 1, 1.7);
  add(
    body3,
    g,
    new THREE.MeshPhysicalMaterial({
      color: 0x1a1030,
      roughness: 0.04,
      metalness: 0.75,
      clearcoat: 1,
      flatShading: true,
    }),
    0,
    -0.7,
    -5.95,
    0.1,
  );
  const k = new THREE.CylinderGeometry(0.235, 0.22, 0.05, 6);
  k.scale(1, 1, 1.7);
  add(body3, k, mJetE, 0, -0.59, -5.95, 0.1);
} // faceted targeting window
for (const [x, y, z] of [
  [0, 1.24, 0.95],
  [0, -1.0, -2.6],
])
  plate(
    body3,
    [
      [-0.015, -0.16],
      [0.015, -0.16],
      [0.015, 0.16],
      [-0.015, 0.16],
    ],
    0.2,
    mJetE,
    x,
    y > 0 ? y + 0.12 : y,
    z,
  );
export const fanDoor = piv(0, 1.36, -0.3);
{
  const p = [],
    ix = [],
    A = 24,
    B = 10;
  for (let i = 0; i <= B; i++)
    for (let k = 0; k <= A; k++) {
      const v = i / B,
        u = (k / A) * 2 - 1,
        x = u * (0.6 + 0.13 * sin(v * PI)),
        zz = abs(((abs(u) * 2) % 1) - 0.5) * 0.26;
      p.push(x, 0.02 - 0.36 * x * x, -v * (1.68 + zz) + (1 - v) * zz * 0.5);
    }
  for (let i = 0; i < B; i++)
    for (let k = 0; k < A; k++) {
      const a = i * (A + 1) + k,
        b = a + A + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  add(fanDoor, g, mJet);
}
for (const x of [-0.35, 0.35]) tube(fanDoor, V3(x, -0.08, -1.5), V3(x, -0.08, -0.1), 0.03, mDark);
export const fan = piv(0, 1.35, -1.2);
add(fan, new THREE.CylinderGeometry(0.62, 0.6, 0.05, 36), mBlk);
add(fan, new THREE.TorusGeometry(0.62, 0.035, 8, 40), mSteel, 0, 0.03, 0, PI / 2);
add(fan, new THREE.SphereGeometry(0.15, 18, 10), mSteel, 0, 0.05, 0).scale.y = 0.7;
export const fanB = new THREE.Group();
fan.add(fanB);
for (let k = 0; k < 24; k++) {
  const b = add(
    fanB,
    new THREE.BoxGeometry(0.46, 0.012, 0.1),
    mSteel,
    cos((k * PI) / 12) * 0.37,
    0.05,
    -sin((k * PI) / 12) * 0.37,
  );
  b.rotation.set(0, (k * PI) / 12, 0);
  b.rotateX(0.65);
}

// three-bearing swivel nozzle: each ring turns a share of the 95 degrees
export const nm = mat(0x5c564f, 0.4, 0.85, { side: THREE.DoubleSide }),
  noz = piv(0, 0.06, 5.45);
noz.seg = [];
{
  let par = noz;
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.position.z = k ? 0.36 : 0;
    par.add(g);
    const c = new THREE.CylinderGeometry(0.56 - 0.02 * k, 0.58 - 0.02 * k, 0.44, 30, 1, true);
    c.rotateX(PI / 2);
    c.translate(0, 0, 0.16);
    add(g, c, k % 2 ? mat(0x47433e, 0.45, 0.8, { side: THREE.DoubleSide }) : nm);
    add(g, new THREE.TorusGeometry(0.57 - 0.02 * k, 0.022, 8, 36), mSteel);
    add(g, new THREE.SphereGeometry(0.53, 20, 14), mDark).scale.z = 0.5;
    noz.seg.push(g);
    par = g;
  }
  const tip = new THREE.Group();
  tip.position.z = 0.36;
  par.add(tip);
  noz.tip = tip;
  for (let k = 0; k < 15; k++) {
    const a = (k * 2 * PI) / 15,
      h = new THREE.Shape();
    h.moveTo(-0.125, 0);
    h.lineTo(0.125, 0);
    h.lineTo(0.1, 0.62);
    h.lineTo(0, 0.8);
    h.lineTo(-0.1, 0.62);
    const g = new THREE.ExtrudeGeometry(h, { depth: 0.025, bevelEnabled: false });
    g.rotateX(PI / 2);
    const pt = new THREE.Group();
    pt.rotation.z = a;
    tip.add(pt);
    const b = add(pt, g, k % 2 ? nm : mat(0x6b645b, 0.42, 0.8, { side: THREE.DoubleSide }), 0, 0.54, 0, 0.13);
    b.petal = 1;
  }
}
export const hotM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.25) });
noMask(add(noz.tip, new THREE.CircleGeometry(0.46, 24), hotM, 0, 0, 0.12));
for (let k = 0; k < 12; k++)
  add(
    noz.tip,
    new THREE.BoxGeometry(0.03, 0.4, 0.05),
    mDark,
    cos((k * PI) / 6) * 0.24,
    sin((k * PI) / 6) * 0.24,
    0.15,
    0,
    0,
    (k * PI) / 6 + PI / 2,
  );
const abG = new THREE.CylinderGeometry(0.03, 0.4, 4.6, 20, 8, true);
abG.rotateX(PI / 2);
abG.translate(0, 0, 2.9);
export const abM = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  uniforms: { a: { value: 0 }, t: U.uTime },
  vertexShader:
    'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'uniform float a,t;varying float z;void main(){float u=(z-.6)/4.6;float d=.55+.45*sin(u*34.-t*3.);gl_FragColor=vec4(mix(vec3(1.2,1.6,4.),vec3(5.,1.7,.5),smoothstep(0.,.7,u))*d,a*(1.-u)*.75);}',
});
export const flame = noMask(add(noz.tip, abG, abM));
flame.renderOrder = 17;

// GPU-9/A style centreline gun pod, and two weapon bays with doors
add(
  body3,
  hullGeo(
    [
      [-0.15, -1.16, 0.06, -1.17, 0.09, -1.2, 0.06, -1.24, -1.25],
      [0.35, -1.0, 0.2, -1.02, 0.32, -1.2, 0.2, -1.37, -1.4],
      [1.5, -0.9, 0.26, -0.98, 0.4, -1.18, 0.25, -1.42, -1.46],
      [2.8, -0.8, 0.22, -0.9, 0.34, -1.12, 0.2, -1.32, -1.35],
      [3.7, -0.86, 0.05, -0.92, 0.1, -0.98, 0.05, -1.04, -1.05],
    ],
    1,
  ),
  mJetE,
);
{
  const b = new THREE.CylinderGeometry(0.075, 0.075, 0.5, 16);
  b.rotateX(PI / 2);
  add(body3, b, mDark, 0, -1.21, 0.02);
  for (let k = 0; k < 4; k++) {
    const c = new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8);
    c.rotateX(PI / 2);
    add(body3, c, mSteel, cos((k * PI) / 2) * 0.042, -1.21 + sin((k * PI) / 2) * 0.042, -0.02);
  }
}
for (const q of [-1, 1]) {
  const a = [
      [0, -0.4],
      [-q * 0.58, -0.4],
      [-q * 0.58, 1.9],
      [0, 1.9],
    ],
    w = plate(body3, a, 0.004, mBlk, q * 0.96, -0.945, 0, -0.045, 0, q * 0.1);
  w.castShadow = false;
  const d = piv(q * 0.96, -0.965, 0);
  d.rotation.set(-0.045, 0, q * 0.1);
  plate(d, a, 0.02, mJet, 0, 0, 0);
  jet.bay.push([d, q]);
}
const mTyre = mat(0x17181a, 0.92, 0.03),
  wheel = (g, x, y, z, r, w) => {
    const c = new THREE.TorusGeometry(r - w * 0.42, w * 0.45, 12, 30);
    c.rotateY(PI / 2);
    add(g, c, mTyre, x, y, z);
    const h = new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.7, 22);
    h.rotateZ(PI / 2);
    add(g, h, mSteel, x, y, z);
    for (let k = 0; k < 6; k++) {
      const b = new THREE.CylinderGeometry(0.03, 0.03, w * 0.78, 8);
      b.rotateZ(PI / 2);
      add(g, b, mDark, x, y + cos((k * PI) / 3) * r * 0.38, z + sin((k * PI) / 3) * r * 0.38);
    }
  };
export const mLeg = mat(0xd9dcdc, 0.4, 0.3),
  legs3 = [
    [-1.75, 1.5],
    [1.75, 1.5],
    [0, -4.6],
  ].map(([x, z], i) => {
    const g = piv(x, -0.45, z),
      o = Math.sign(x),
      nose = i == 2;
    tube(g, V3(), V3(o * 0.1, -0.82, 0), 0.1, mLeg);
    tube(g, V3(o * 0.1, -0.8, 0), V3(o * 0.12, -1.34, 0), 0.06, mSteel);
    tube(g, V3(0, -0.05, nose ? 0.95 : -0.95), V3(o * 0.08, -0.72, 0), 0.05, mLeg);
    tube(g, V3(o * 0.1, -0.72, 0.1), V3(o * 0.1, -1.0, 0.26), 0.028, mLeg);
    tube(g, V3(o * 0.1, -1.0, 0.26), V3(o * 0.12, -1.28, 0.08), 0.028, mLeg);
    tube(g, V3(o * 0.1 + 0.1, -0.1, 0.05), V3(o * 0.12 + 0.08, -1.2, 0.05), 0.012, mDark);
    if (nose) {
      for (const q of [-1, 1]) wheel(g, q * 0.17, -1.44, 0, 0.31, 0.19);
      noMask(
        add(
          g,
          new THREE.SphereGeometry(0.075, 12, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.3) }),
          0.0,
          -0.72,
          -0.13,
        ),
      );
      add(g, new THREE.CylinderGeometry(0.1, 0.08, 0.1, 14), mDark, 0, -0.72, -0.08, PI / 2);
    } else {
      wheel(g, o * 0.3, -1.33, 0, 0.42, 0.27);
      add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 18), mDark, o * 0.14, -1.33, 0, 0, 0, PI / 2);
    }
    return g;
  });

/* Project the paint onto every painted part, in rest pose, then lay the markings on the skin. */
{
  body3.updateMatrixWorld(true);
  const inv = body3.matrixWorld.clone().invert(),
    M = new THREE.Matrix4(),
    v = V3(),
    skin = [];
  body3.traverse((o) => {
    if (!o.isMesh || o.material !== mJet) return;
    skin.push(o);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      P = g.attributes.position,
      uv = new Float32Array(P.count * 2);
    M.multiplyMatrices(inv, o.matrixWorld);
    const t = [V3(), V3(), V3()],
      n = V3(),
      e = V3();
    for (let i = 0; i < P.count; i += 3) {
      for (let k = 0; k < 3; k++) t[k].fromBufferAttribute(P, i + k).applyMatrix4(M);
      n.copy(t[1]).sub(t[0]).cross(e.copy(t[2]).sub(t[0])).normalize();
      const m = (t[0].y + t[1].y + t[2].y) / 3;
      let up = n.y;
      if (o.parent !== body3 || abs(up) > 0.97) up = n.y;
      for (let k = 0; k < 3; k++) {
        const a = t[k],
          row = abs(n.y) < 0.5 ? 2166 + (3 - a.y) * PM : up > 0 ? abs(a.x) * PM : 1083 + abs(a.x) * PM;
        uv[(i + k) * 2] = ((a.z + 7.8) * PM) / 3072;
        uv[(i + k) * 2 + 1] = 1 - row / 3072;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.geometry = g;
  });
  const decal = (o, d, up, w, h, tex) => {
    const c = new THREE.Raycaster(V3(...o), V3(...d)).intersectObjects(skin, false)[0];
    if (!c) return;
    const n = c.face.normal.clone().transformDirection(c.object.matrixWorld);
    if (n.dot(V3(...d)) > 0) n.negate();
    const X = V3(...up)
        .cross(n)
        .normalize(),
      Y = n.clone().cross(X);
    const m = add(
      body3,
      new THREE.PlaneGeometry(w, h),
      mat(0xffffff, 0.5, 0.3, {
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n));
    m.position.copy(c.point).addScaledVector(n, 0.012);
    m.castShadow = false;
    m.renderOrder = 2;
  };
  const word = (t, c = '#a9a498') =>
    canv(512, 256, (g) => {
      g.clearRect(0, 0, 512, 256);
      g.fillStyle = c;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 210px "Saira Condensed",sans-serif';
      g.fillText(t, 256, 136);
    });
  const ring = canv(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = '#a9adb0';
    g.lineWidth = 38;
    g.beginPath();
    g.arc(128, 128, 96, 0, 7);
    g.stroke();
  });
  const probe = canv(512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    g.strokeStyle = '#8a8e92';
    g.lineWidth = 8;
    g.beginPath();
    for (let k = 0; k <= 8; k++) g.lineTo(20 + k * 59, k % 2 ? 34 : 16);
    for (let k = 8; k >= 0; k--) g.lineTo(20 + k * 59, k % 2 ? 222 : 240);
    g.closePath();
    g.stroke();
    g.strokeStyle = '#3f4246';
    g.lineWidth = 3;
    g.stroke();
  });
  const warn = canv(512, 128, (g) => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = '#b4b8ba';
    g.textAlign = 'center';
    g.font = '600 34px "Saira Condensed",sans-serif';
    g.fillText('WARNING: EJECTION SEAT', 256, 50);
    g.fillText('AND CANOPY JETTISON', 256, 92);
  });
  const n07 = word('07'),
    code = word('SW');
  decal([-4.1, 3, 1.9], [0, -1, 0], [0, 0, -1], 0.62, 0.62, ring);
  decal([4.1, -3, 1.9], [0, 1, 0], [0, 0, -1], 0.62, 0.62, ring);
  decal([6, 0.3, -4.9], [-1, 0, 0], [0, 1, 0], 1.5, 0.42, probe);
  for (const q of [-1, 1]) {
    decal([q * 6, -0.28, -5.45], [-q, 0, 0], [0, 1, 0], 0.52, 0.26, n07);
    decal([q * 6, 2.1, 4.75], [-q, 0, 0], [0, 1, 0], 0.95, 0.475, code);
    decal([q * 6, 0.2, -5.35], [-q, 0, 0], [0, 1, 0], 0.62, 0.155, warn);
    const f = body3.children.length;
    decal([q * 6, 2.62, 5.0], [-q, 0, 0], [0, 1, 0], 0.42, 0.21, n07);
  }
}
