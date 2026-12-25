/* The Sirocco: smooth hull and two sail wings */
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
const wingT = canv(1024, 512, (g) => {
  const q = g.createLinearGradient(0, 0, 1024, 0);
  q.addColorStop(0, '#2b3036');
  q.addColorStop(0.6, '#474e56');
  q.addColorStop(1, '#6a727b');
  g.fillStyle = q;
  g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 8)
    for (let x = ((y / 8) % 2) * 8; x < 1024; x += 16) {
      g.fillStyle = 'rgba(255,255,255,.035)';
      g.fillRect(x, y, 8, 8);
    }
  g.strokeStyle = '#15181c';
  g.lineWidth = 2;
  for (const y of [120, 205, 290, 375, 450]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(1024, y + 18);
    g.stroke();
  }
  for (let k = 1; k < 10; k++) {
    const c = (w, s) => {
      g.lineWidth = w;
      g.strokeStyle = s;
      g.beginPath();
      g.moveTo(k * 72 - 30, 46);
      g.quadraticCurveTo(k * 88, 230, k * 104 + 6, 512);
      g.stroke();
    };
    c(12 - k * 0.5, '#14171b');
    c(5 - k * 0.25, '#b9683a');
  }
  g.fillStyle = '#b9683a';
  g.fillRect(0, 498, 1024, 14);
  g.fillStyle = '#aeb4ba';
  g.fillRect(930, 60, 26, 430);
  g.fillStyle = '#c9ced3';
  g.fillRect(0, 0, 1024, 44);
  g.fillStyle = '#d5dade';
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
export const rams = [],
  fins = [-1, 1].map((q) => {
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

/* One sail: every point is placed from the stroke cycle, so the tip lags, the sail twists and it flips at each stroke end. */
export const GH = 12,
  NS = 20,
  NC = 7,
  HS = 12,
  HC = 5,
  NR = 6,
  CT = (NS + 1) * (NC + 1) + (HS + 1) * (HC + 1) + (NS + 1) * (NR + 1);
function sailGeo() {
  const g = new THREE.BufferGeometry(),
    uv = [],
    ix = [];
  let o = 0;
  const grid = (a, b, f) => {
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) uv.push(i / a, f(j / b));
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const p = o + i * (b + 1) + j,
          q = p + b + 1;
        ix.push(p, q, p + 1, p + 1, q, q + 1);
      }
    o += (a + 1) * (b + 1);
  };
  grid(NS, NC, (c) => 0.9 * (1 - c));
  grid(HS, HC, (c) => 0.9 * (1 - c));
  grid(NS, NR, () => 0.97);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CT * 3), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}
export function sail(g, side, ph, A, hov, mean, fold, load) {
  // A stroke half-angle, hov 1 = level hovering stroke, 0 = up-and-down cruise stroke
  const P0 = g.attributes.position.array,
    tl = hov * 1.12,
    az = cos(tl),
    ay = sin(tl);
  let n = 0;
  const place = (R0, x, ph1, th, c, ch, zl, sw, rx, ry) => {
    // chord point -> twist -> fold -> stroke rotation
    const cb = ch * 0.34 * c * (1 - c) * (hov * cos(ph1) + (1 - hov) * (0.55 + load)),
      y0 = -sin(th) * c * ch + cos(th) * cb + (ry || 0),
      z0 = zl + cos(th) * c * ch + sin(th) * cb + (rx || 0),
      cs = cos(sw),
      sn = sin(sw),
      X = x * cs - z0 * sn * 0.35,
      Z = z0 * (cs + (1 - cs) * 0.35) + x * sn;
    const f = A * sin(ph1) + mean + (1 - hov) * (0.1 + load * 0.5 * (x / R0)),
      co = cos(f),
      si = sin(f),
      d = (y0 * ay + Z * az) * (1 - co);
    P0[n++] = side * (X * co + (ay * Z - az * y0) * si);
    P0[n++] = y0 * co + az * X * si + ay * d;
    P0[n++] = Z * co - ay * X * si + az * d;
  };
  const twist = (q, k) =>
    lerp(
      0.07 + 0.05 * k - load * 0.12 + min(A, 1) * 0.62 * (0.3 + k) * cos(q + 0.25),
      PI / 2 - 0.9 * Math.tanh(2.4 * cos(q + 0.38)),
      hov * (0.55 + 0.45 * k),
    ) *
      (1 - fold) +
    0.05 * fold;
  const LE = (t) => -1.25 * sin(t * PI * 0.8) + 2.5 * t * t * t,
    CH = (t) =>
      3.3 *
      sqrt(max(0, 1 - t ** 2.8)) *
      (0.62 + 0.5 * sin(PI * min(1, t * 0.9 + 0.12))) *
      (1 - 0.05 * abs(sin(t * PI * 5))) *
      (1 - 0.45 * fold);
  for (let i = 0; i <= NS; i++) {
    const t = i / NS,
      q = ph - t * 0.6 * (A > 0.02 ? 1 : 0),
      th = twist(q, t),
      ch = CH(t);
    for (let j = 0; j <= NC; j++) place(10.4, t * 10.4, q, th, j / NC, ch, LE(t), fold * 1.32);
  }
  for (let i = 0; i <= HS; i++) {
    const t = i / HS,
      q = ph - 0.35 - t * 0.55 * (A > 0.02 ? 1 : 0),
      th = twist(q, t * 0.8),
      ch = 2.5 * sqrt(max(0, 1 - t ** 2.4)) * (0.75 + 0.35 * sin(PI * t)) * (1 - 0.4 * fold);
    for (let j = 0; j <= HC; j++) place(6, t * 5.9, q, th, j / HC, ch, 1.55 + t * 2.1, fold * 1.0);
  }
  for (let i = 0; i <= NS; i++) {
    const t = i / NS,
      q = ph - t * 0.6 * (A > 0.02 ? 1 : 0),
      w = 0.17 * (1 - 0.86 * t);
    for (let j = 0; j <= NR; j++) {
      const a = (j / NR) * 2 * PI;
      place(10.4, t * 10.4, q, 0, 0, 1, LE(t), fold * 1.32, cos(a) * w * 1.3, sin(a) * w);
    }
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
}
export const sails = [-1, 1].map((side) =>
  [...Array(GH)].map((_, i) => {
    const m = add(
      body2,
      sailGeo(),
      new THREE.MeshStandardMaterial({
        map: wingT,
        roughness: 0.38,
        metalness: 0.55,
        side: THREE.DoubleSide,
      }),
      side * 1.75,
      0.52,
      -0.5,
    );
    m.frustumCulled = false;
    m.renderOrder = 5 + i;
    m.castShadow = i % 4 == 0;
    return m;
  }),
);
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
