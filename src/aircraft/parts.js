/* Shared aircraft materials and shape helpers */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, floor, lerp, max, min, sin, sqrt } from '../core/util.js';
import { scene } from '../core/renderer.js';

export const craft = new THREE.Group();
scene.add(craft);
export const sunL = new THREE.DirectionalLight(0xffffff, 3);
sunL.castShadow = true;
sunL.shadow.mapSize.set(2048, 2048);
Object.assign(sunL.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 90 });
sunL.shadow.bias = -0.0006;
sunL.shadow.normalBias = 0.09;
scene.add(sunL, sunL.target);
export const mat = (c, r, m, o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
export const mDark = mat(0x2b2c2d, 0.48, 0.75),
  mSteel = mat(0x9a948a, 0.3, 0.95),
  mGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0c2a2c,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
    depthWrite: false,
  }),
  mHot = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.5, 0.5) });
export function loft(S, seg = 36) {
  // S: [z, halfWidth, halfHeight, y, squareness]
  const p = [],
    u = [],
    ix = [],
    n = S.length * 6 - 5;
  for (let i = 0; i < n; i++) {
    const f = i / 6,
      a = min(floor(f), S.length - 2),
      t = f - a,
      g = (q) => {
        const p0 = S[max(a - 1, 0)][q],
          p1 = S[a][q],
          p2 = S[a + 1][q],
          p3 = S[min(a + 2, S.length - 1)][q];
        return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
      };
    const w = max(g(1), 0.01),
      h = max(g(2), 0.01),
      e = 2 / g(4);
    for (let k = 0; k <= seg; k++) {
      const b = (k / seg) * 2 * PI,
        c = cos(b),
        s = sin(b);
      p.push(Math.sign(c) * abs(c) ** e * w, g(3) + Math.sign(s) * abs(s) ** e * h, g(0));
      u.push(i / (n - 1), k / seg);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < seg; k++) {
      const a = i * (seg + 1) + k,
        b = a + seg + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export const add = (par, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const b = new THREE.Mesh(g, m);
  b.position.set(x, y, z);
  b.rotation.set(rx, ry, rz);
  b.castShadow = b.receiveShadow = true;
  par.add(b);
  return b;
};
export const tube = (par, a, b, r, m) => {
  const d = b.clone().sub(a),
    g = new THREE.CylinderGeometry(r, r, d.length(), 10),
    k = add(par, g, m);
  k.position.copy(a).add(b).multiplyScalar(0.5);
  k.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
  return k;
};

/* Hard-chined hull. Section: [z, topY, shoulderX, shoulderY, chineX, chineY, lowerX, lowerY, bottomY]. The chine stays a crisp edge. */
export function hullGeo(S, flat = 0) {
  const p = [],
    u = [],
    ix = [],
    sub = flat ? 1 : 5,
    n = (S.length - 1) * sub + 1,
    K = flat ? 4 : 20,
    cr = (a, b, c, d, t) =>
      b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const sec = (f) => {
    const i = min(floor(f), S.length - 2),
      t = f - i;
    return S[0].map((_, k) =>
      flat || !k
        ? lerp(S[i][k], S[i + 1][k], t)
        : cr(S[max(i - 1, 0)][k], S[i][k], S[i + 1][k], S[min(i + 2, S.length - 1)][k], t),
    );
  };
  for (const lo of [0, 1]) {
    const base = p.length / 3;
    for (let i = 0; i < n; i++) {
      const q = sec(i / sub),
        c = lo
          ? [
              [q[4], q[5]],
              [q[6], q[7]],
              [0, q[8]],
              [-q[6], q[7]],
              [-q[4], q[5]],
            ]
          : [
              [-q[4], q[5]],
              [-q[2], q[3]],
              [0, q[1]],
              [q[2], q[3]],
              [q[4], q[5]],
            ];
      for (let k = 0; k <= K; k++) {
        const g = (k / K) * 4,
          a = min(floor(g), 3),
          t = g - a,
          P = (m) => c[clamp(m, 0, 4)];
        for (const d of [0, 1])
          p.push(
            flat ? lerp(c[a][d], c[a + 1][d], t) : cr(P(a - 1)[d], P(a)[d], P(a + 1)[d], P(a + 2)[d], t),
          );
        p.push(q[0]);
        u.push((q[0] - S[0][0]) / (S[S.length - 1][0] - S[0][0]), (k / K + lo) / 2);
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < K; k++) {
        const a = base + i * (K + 1) + k,
          b = a + K + 1;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}
export const plate = (par, pts, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const h = new THREE.Shape(pts.map((q) => new THREE.Vector2(...q))),
    g = new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: false });
  g.rotateX(PI / 2);
  return add(par, g, m, x, y, z, rx, ry, rz);
}; // drawn in x,z and laid flat
export const NAV = [],
  noMask = (o) => (o.layers.set(1), (o.castShadow = false), o);
export const lamp = (par, x, y, z, c, mode = 0, r = 0.055) => {
  const m = noMask(
    add(par, new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: 0 }), x, y, z),
  );
  NAV.push({ m, c: new THREE.Color(...c), mode });
};
const strip = (par, x, y, z, w, h, ry, rz = 0) => {
  const m = noMask(
    add(
      par,
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }),
      x,
      y,
      z,
      0,
      ry,
      rz,
    ),
  );
  NAV.push({ m, c: new THREE.Color(0.35, 0.75, 0.32), mode: 2 });
};
export const pilots = [],
  pilot = (par, x, y, z, suit, hel) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    par.add(g);
    pilots.push(g);
    const M = mat(suit, 0.85, 0.05),
      D = mat(0x15171a, 0.8, 0.1);
    add(g, new THREE.BoxGeometry(0.5, 0.95, 0.13), D, 0, 0.08, 0.28, -0.2);
    add(g, new THREE.BoxGeometry(0.3, 0.26, 0.1), D, 0, 0.62, 0.33, -0.2);
    add(g, new THREE.CapsuleGeometry(0.18, 0.3, 6, 14), M, 0, 0.08, 0.08, -0.12).scale.set(1.15, 1, 0.8);
    for (const q of [-1, 1]) {
      tube(g, V3(q * 0.24, 0.24, 0.06), V3(q * 0.27, -0.02, -0.16), 0.06, M);
      tube(g, V3(q * 0.27, -0.02, -0.16), V3(q * 0.12, -0.05, -0.4), 0.05, M);
      tube(g, V3(q * 0.1, 0.3, -0.06), V3(q * 0.13, -0.1, -0.08), 0.025, D);
    }
    add(g, new THREE.SphereGeometry(0.155, 22, 16), mat(hel, 0.35, 0.1), 0, 0.47, 0.02).scale.set(
      1,
      1.08,
      1.12,
    );
    add(
      g,
      new THREE.SphereGeometry(0.15, 20, 12, 0, 2 * PI, 0.9, 1.05),
      new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.05, metalness: 0.6, clearcoat: 1 }),
      0,
      0.46,
      -0.022,
      -0.45,
    ).scale.set(1, 1, 1.1);
    add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), D, 0, 0.38, -0.14, 1.2);
    add(g, new THREE.BoxGeometry(0.62, 0.1, 0.42), D, 0, 0.04, -0.82, 0.12);
    add(g, new THREE.BoxGeometry(0.5, 0.2, 0.04), D, 0, -0.05, -0.62, -0.3);
  };

/* Lay a light strip flush on a hull: cast a ray inward at (y, z), then match the surface. */
export const flush = (par, hull, q, y, z, w, h) => {
  hull.updateMatrixWorld(true);
  const hit = (yy, zz) =>
      new THREE.Raycaster(V3(q * 6, yy, zz), V3(-q, 0, 0)).intersectObject(hull, false)[0]?.point,
    a = hit(y, z - w / 2),
    b = hit(y, z + w / 2),
    c = hit(y + 0.05, z);
  if (!a || !b || !c) return;
  const m = a.clone().add(b).multiplyScalar(0.5),
    X = b.sub(a).normalize(),
    n = X.clone().cross(c.sub(m)).normalize();
  if (n.x * q < 0) n.negate();
  const Y = n.clone().cross(X);
  strip(par, 0, 0, 0, w, h, 0);
  const o = NAV[NAV.length - 1].m;
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n));
  o.position.copy(m).addScaledVector(n, 0.02);
};
export const canv = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const sawT = (g, x, y0, y1, a = 16, st = 32) => {
  g.beginPath();
  g.moveTo(x, y0);
  for (let y = y0, k = 0; y <= y1; y += st, k++) g.lineTo(x + (k % 2 ? a : 0), y);
  g.stroke();
};
const hazard = (g, x, y, w, h) => {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#d08a2e';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#17191c';
  for (let i = -h; i < w + h; i += 36) {
    g.beginPath();
    g.moveTo(x + i, y + h);
    g.lineTo(x + i + 18, y + h);
    g.lineTo(x + i + 18 + h, y);
    g.lineTo(x + i + h, y);
    g.fill();
  }
  g.restore();
};
export const body3 = new THREE.Group();
export function foil(a, ca, b, cb, th, m, par = body3) {
  // tapered wing panel; a, b = leading-edge points, ca, cb = chords
  const p = [],
    u = [],
    ix = [],
    A = 6,
    B = 20;
  for (let i = 0; i <= A; i++) {
    const t = i / A,
      x = lerp(a[0], b[0], t),
      y = lerp(a[1], b[1], t),
      z = lerp(a[2], b[2], t),
      c = lerp(ca, cb, t),
      h = th * c;
    for (let k = 0; k <= B; k++) {
      const g = (k / B) * 2 * PI,
        cc = (1 - cos(g)) / 2,
        s = sin(g),
        pf = h * 1.35 * (sqrt(cc) * 0.9 - cc * 0.25 - 0.65 * cc ** 3) * (s < 0 ? -1 : 1),
        V = abs(b[1] - a[1]) > 1;
      p.push(x + (V ? pf : 0), y + (V ? 0 : pf), z + cc * c);
      u.push(cc, 1 - t);
    }
  }
  for (let i = 0; i < A; i++)
    for (let k = 0; k < B; k++) {
      const q = i * (B + 1) + k,
        w = q + B + 1;
      ix.push(q, w, q + 1, q + 1, w, w + 1);
    }
  for (const i of [0, A])
    for (let k = 1; k < B - 1; k++) ix.push(i * (B + 1), i * (B + 1) + k, i * (B + 1) + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return add(par, g, m);
}
