/* Height field: one 16 km tile that repeats without a seam */
import { PI, abs, clamp, cos, floor, hypot, lerp, max, rnd, sin, sqrt, ss } from '../core/util.js';
import { WIND } from '../core/state.js';

export const N = 2048,
  CELL = 8,
  P = N * CELL;
export const H = new Float32Array(N * N),
  ROCK = new Float32Array(N * N),
  CAST = new Float32Array(N * N),
  SH = new Float32Array(N * N);
/* 1024 x 1024: fulgur in the sand, hard ground, basalt, shelter from the wind */
export const GN = 1024,
  GD = new Uint8Array(GN * GN * 4);
const gd = (x, z, c) =>
  GD[((floor((z / P) * GN) & (GN - 1)) * GN + (floor((x / P) * GN) & (GN - 1))) * 4 + c] / 255;
export const oreAt = (x, z) => gd(x, z, 0),
  shelterAt = (x, z) => gd(x, z, 3);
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
/* Crescent dunes stand alone on hard ground: long back to the wind, steep hollow front, two horns downwind */
const BG = 32,
  WL = hypot(WIND.x, WIND.z),
  wx0 = WIND.x / WL,
  wz0 = WIND.z / WL;
function crescents(u, v) {
  const x = u * BG,
    y = v * BG,
    ci = floor(x),
    cj = floor(y),
    c = P / BG;
  let top = 0;
  for (let j = cj - 1; j <= cj + 1; j++)
    for (let i = ci - 1; i <= ci + 1; i++) {
      const k = perm[((i & (BG - 1)) * 97 + (j & (BG - 1)) * 1553 + 71) & 65535],
        k2 = perm[(k * 211 + (i & (BG - 1)) * 31 + (j & (BG - 1)) * 7 + 9000) & 65535],
        k3 = perm[(k2 * 173 + k + 21000) & 65535];
      if (k < 70) continue;
      const Hc = 9 + 30 * (k3 / 255) ** 2,
        dx = (x - i - 0.2 - (0.6 * k) / 255) * c,
        dz = (y - j - 0.2 - (0.6 * k2) / 255) * c,
        a = dx * wx0 + dz * wz0,
        b = (-dx * wz0 + dz * wx0) / (Hc * (4.6 + k2 / 200)),
        e = 1 - b * b;
      if (e <= 0) continue;
      const hc = Hc * e * (0.75 + 0.25 * e),
        brink = Hc * 5.2 * b * b * (1 + 0.25 * b * (k3 / 128 - 1)),
        back = Hc * (4 + 6.5 * e);
      const t = 1 - (brink - a) / back;
      const h = a < brink ? (t > 0 ? hc * t * t * (2.1 - 1.1 * t) : 0) : hc - (a - brink) * 0.64;
      if (h > top) top = h;
    }
  return top;
}
/* out: height, rock, hard ground, basalt */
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
  // each region has its own kind of dune, as in real sand seas
  const reg = pn(u, v, 4, 50) + 0.25 * pn(u, v, 16, 51),
    lin = ss(0.1, 0.26, reg) * (1 - lake),
    pan = ss(-0.12, -0.27, reg) * (1 - lake);
  let bg = big;
  if (lin > 0) {
    // long parallel ridges that follow the wind for kilometres
    const p = -14 * u + 36 * v + pn(u, v, 4, 52) * 1.6 + pn(u, v, 16, 53) * 0.35,
      f = p - floor(p),
      r = 1 - abs(2 * f - 1);
    bg = lerp(bg, (62 + 46 * pn(u, v, 8, 54)) * r ** 1.35 * (0.86 + 0.3 * pn(u, v, 32, 55)), lin);
  }
  let h = 38 + mac * 62 + bg + med * (1 - 0.6 * lin) + sm;
  if (pan > 0) {
    const f0 = 30 + mac * 46 + pn(u, v, 16, 56) * 9 + pn(u, v, 128, 57) * 0.5,
      c = abs(pn(u, v, 8, 58) + 0.3 * pn(u, v, 32, 59)); // an ancient river cut this ground
    h = lerp(
      h,
      f0 - 9 * ss(0.045, 0.014, c) + 2.5 * ss(0.075, 0.045, c) * ss(0.03, 0.05, c) + crescents(u, v),
      pan,
    );
  }
  const sa = ss(0.02, 0.4, pn(u, v, 4, 31) - max(rn, 0) * 0.6) * (1 - pan) * (1 - lin);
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
      t = lerp(m, (si + ss(0.25, 0.75, st - si)) / 4, 0.85);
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
  out[2] = max(pan, lake * 0.5) * (1 - m);
  out[3] = ss(0.08, 0.24, pn(u, v, 4, 60) + 0.2 * pn(u, v, 16, 61));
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
/* Wind near the ground: faster over a crest, slow behind rock */
export function windAt(x, z, agl) {
  if (alt.h) return 1;
  const h = hAt(x, z),
    m = (hAt(x + 170, z) + hAt(x - 170, z) + hAt(x, z + 170) + hAt(x, z - 170)) / 4;
  return lerp(1, (1 - 0.7 * shelterAt(x, z)) * (1 + clamp((h - m) / 70, -0.35, 0.8)), Math.exp(-agl / 130));
}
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
