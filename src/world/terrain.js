/* Height field: one 16 km tile that repeats without a seam */
import { PI, abs, clamp, cos, floor, lerp, max, rnd, sin, sqrt, ss } from '../core/util.js';

export const N = 2048,
  CELL = 8,
  P = N * CELL;
export const H = new Float32Array(N * N),
  ROCK = new Float32Array(N * N),
  CAST = new Float32Array(N * N),
  SH = new Float32Array(N * N);
const perm = new Uint8Array(65536);
for (let i = 0; i < 65536; i++) perm[i] = rnd() * 256;
const gx = new Float32Array(256),
  gy = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  gx[i] = cos((i / 256) * 2 * PI) * 1.42;
  gy[i] = sin((i / 256) * 2 * PI) * 1.42;
}
export function pn(u, v, f, s) {
  // periodic gradient noise, f = power of two cells per tile
  const x = u * f,
    y = v * f,
    xi = floor(x),
    yi = floor(y),
    fx = x - xi,
    fy = y - yi,
    m = f - 1;
  const h = (a, b) => perm[((a & m) * 73 + (b & m) * 1181 + s * 5077) & 65535];
  const wx = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
    wy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = h(xi, yi),
    b = h(xi + 1, yi),
    c = h(xi, yi + 1),
    d = h(xi + 1, yi + 1);
  const n0 = gx[a] * fx + gy[a] * fy,
    n1 = gx[b] * (fx - 1) + gy[b] * fy,
    n2 = gx[c] * fx + gy[c] * (fy - 1),
    n3 = gx[d] * (fx - 1) + gy[d] * (fy - 1);
  const p = n0 + (n1 - n0) * wx,
    q = n2 + (n3 - n2) * wx;
  return p + (q - p) * wy;
}
const saw = (p) => {
  const t = p - floor(p);
  if (t < 0.74) {
    const s = t / 0.74;
    return s * s * (1.75 - 0.75 * s);
  }
  const s = (1 - t) / 0.26;
  return s * (0.82 + 0.18 * s);
};
export function height(u, v, out) {
  const rn = pn(u, v, 4, 1) * 0.75 + pn(u, v, 8, 2) * 0.45 + pn(u, v, 32, 3) * 0.07;
  const ln = pn(u, v, 4, 4) * 0.8 + pn(u, v, 8, 5) * 0.4 - max(rn, 0) * 1.5;
  const lake = ss(0.33, 0.47, ln),
    mac = pn(u, v, 4, 6);
  const w1 = pn(u, v, 8, 7) * 1.7 + pn(u, v, 16, 8) * 0.6 + pn(u, v, 32, 9) * 0.16;
  const A = 138 + 80 * clamp(pn(u, v, 8, 10) * 1.3, -0.8, 1);
  const d1 = A * saw(18 * u + 7 * v + w1 * 0.8) * (0.75 + 0.5 * pn(u, v, 16, 11));
  const d2 =
    A *
    0.85 *
    saw(9 * u - 15 * v + pn(u, v, 8, 12) * 1.5 + pn(u, v, 16, 13) * 0.5) *
    ss(-0.15, 0.4, pn(u, v, 8, 14));
  const k = clamp(0.5 + (d1 - d2) / 28),
    big = lerp(d2, d1, k) + 14 * k * (1 - k) * 0.5;
  const med =
    9 * saw(83 * u + 41 * v + pn(u, v, 32, 15) * 1.1 + w1 * 2) * clamp(0.45 + pn(u, v, 16, 16) * 1.4);
  const sm = 1.7 * saw(240 * u + 96 * v + pn(u, v, 64, 17) * 1.2 + w1 * 5);
  let h = 38 + mac * 62 + big + med + sm;
  const sa = ss(0.02, 0.4, pn(u, v, 4, 31) - max(rn, 0) * 0.6);
  if (sa > 0) {
    const q = max(0, 1 - abs(pn(u, v, 8, 32) + 0.32 * pn(u, v, 16, 33) + 0.05 * pn(u, v, 64, 34)) * 3.1);
    h += sa * 150 * q * sqrt(q);
  } // star dunes: long, winding arms
  h = lerp(h, 3.4 + pn(u, v, 32, 18) * 1.6, lake);
  let m = ss(0.25, 0.34, rn);
  if (m > 0) {
    const c = abs(pn(u, v, 8, 19) + 0.3 * pn(u, v, 16, 20) + 0.06 * pn(u, v, 64, 21));
    m *= ss(0.035, 0.1, c);
    const st = m * 4,
      si = floor(st),
      t = lerp(m, (si + ss(0.25, 0.75, st - si)) / 4, 0.75);
    const er = pn(u, v, 64, 22),
      e2 = pn(u, v, 128, 23);
    const top = 300 + 170 * pn(u, v, 8, 24) + 38 * er + 18 * e2;
    h = lerp(h * (1 - 0.55 * m), top, t) + (1 - abs(er) * 2) * 22 * m * (1 - m) * 2;
  }
  if (m < 0.02 && lake < 0.01) {
    const b = pn(u, v, 32, 35) * 0.85 + pn(u, v, 64, 36) * 0.28,
      f = ss(0.47, 0.54, b) * ss(-0.12, 0.1, rn);
    if (f > 0) {
      const st = f * 3,
        si = floor(st);
      h = lerp(
        h,
        h * 0.4 + 120 + 110 * pn(u, v, 16, 37) + 20 * pn(u, v, 128, 23),
        (si + ss(0.2, 0.7, st - si)) / 3,
      );
      m = max(m, f);
    }
  } // lone buttes
  out[0] = max(h, 1.5);
  out[1] = m;
}
export const at = (A, i, j) => A[(j & (N - 1)) * N + (i & (N - 1))];
/* Set to the sea's height function while the ocean world is active */
export const alt = { h: null };
export function hAt(x, z) {
  if (alt.h) return alt.h(x, z);
  // Catmull-Rom, the same as the vertex shader
  const u = x / CELL,
    v = z / CELL,
    i = floor(u),
    j = floor(v),
    w = (f) => [
      (((2 - f) * f - 1) * f) / 2,
      ((3 * f - 5) * f * f + 2) / 2,
      (((4 - 3 * f) * f + 1) * f) / 2,
      ((f - 1) * f * f) / 2,
    ],
    a = w(u - i),
    b = w(v - j);
  let s = 0;
  for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) s += a[p] * b[q] * at(H, i + p - 1, j + q - 1);
  return s;
}
export const gAt = (x, z, dt = 0) => (alt.h ? alt.h(x, z, dt) : max(hAt(x, z), 0));
export const wet = (x, z) => !!alt.h || hAt(x, z) < 0;
export const slope = (x, z, e = 6) =>
  alt.h ? [0, 0] : [(hAt(x + e, z) - hAt(x - e, z)) / (2 * e), (hAt(x, z + e) - hAt(x, z - e)) / (2 * e)];
export const wrap = (d) => d - P * Math.round(d / P);
export const tick = () => new Promise((r) => setTimeout(r));
export const arches = [],
  masts = [],
  towns = [],
  groves = [],
  solids = [],
  fields = [],
  city = { x: 0, z: 0, y: 0, name: 'Meridane' },
  plan = [],
  station = { x: 0, z: 0, y: 0 };
