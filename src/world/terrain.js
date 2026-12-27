/* Height field: one 32 km tile that repeats without a seam.
   Geography, from the capital outwards: bedrock basin, mountain ring and range, gravel fans, small dunes, sand seas */
import { PI, abs, clamp, cos, floor, hypot, lerp, max, rnd, sin, sqrt, ss } from '../core/util.js';
import { WIND } from '../core/state.js';

export const N = 2048,
  CELL = 16,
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
export const wrap = (d) => d - P * Math.round(d / P);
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
const BG = 64,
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
/* The capital's basin. x is downwind (east), z is across. Everything else in the world is laid out around it */
export const city = { x: 12288, z: 16384, y: 100, name: 'Meridane' };
const geo = { env: 0, fan: 0, bowl: 0, cut: 1, low: 0 };
/* env: how much mountain, fan: gravel slopes at its foot, bowl: basin floor, cut: 0 in a pass */
export function geography(u, v) {
  const dx = wrap(u * P - city.x),
    dz = wrap(v * P - city.z),
    b1 = pn(u, v, 16, 80),
    b2 = pn(u, v, 64, 81),
    R = hypot(dx, dz * 0.94) + b1 * 620 + b2 * 150,
    D = abs(dx + 5300 + 1900 * pn(0.31, v, 4, 82) + 500 * pn(0.57, v, 16, 83) + b2 * 160);
  const ring = ss(2380, 3500, R) * ss(8300, 5200, R),
    range = ss(3300, 1100, D) * (0.42 + 0.58 * ss(12500, 6000, abs(dz))) * ss(2380, 3500, R);
  // the mouth of the basin faces away from the wind; two canyons lead north and south
  const mouth = dx > 0 ? ss(520, 1750, abs(dz + 260 * sin(dx / 1500) + b2 * 90) - dx * 0.04) : 1,
    e = dx - 330 - 420 * sin((abs(dz) - 1900) / 820) - 150 * sin(dz / 310),
    can = abs(dz) > 1200 && abs(dz) < 9000 ? ss(105, 330, abs(e) + b2 * 30) : 1;
  geo.env = max(ring, range) * mouth;
  geo.fan = max(ss(12800, 7600, R), ss(6300, 2500, D) * (0.55 + 0.45 * ss(12500, 6000, abs(dz))));
  geo.bowl = ss(3300, 2380, R);
  geo.cut = can;
  geo.low = 94 + 34 * ss(300, -1700, dx) - 50 * ss(1900, 7500, hypot(dx, dz)) + pn(u, v, 64, 84) * 5;
  return geo;
}
/* Connected ridges: each finer layer grows on the crests of the one before */
function ridges(u, v) {
  let s = 0,
    w = 1,
    a = 0.52;
  const x = u + pn(u, v, 32, 90) * 0.007,
    y = v + pn(u, v, 32, 91) * 0.007;
  for (let f = 16, k = 0; f <= 512; f *= 2, k++) {
    const q = pn(x, y, f, 92 + k),
      r = 0.07 + 0.05 * k; // rounded crests, not blades
    let n = max(0, 1 - (sqrt(q * q + r * r) - r) * 1.7);
    n *= (0.35 + 0.65 * n) * w;
    s += n * a;
    w = clamp(n * 1.35 + 0.1);
    a *= 0.5;
  }
  return s;
}
/* out: height, rock, hard ground, basalt */
export function height(u, v, out) {
  const g = geography(u, v),
    wild = 1 - ss(0.25, 0.8, g.fan);
  out[3] = ss(0.08, 0.24, pn(u, v, 4, 60) + 0.2 * pn(u, v, 32, 61));
  let h = 0,
    m = 0,
    pan = 0,
    lake = 0;
  if (g.bowl < 1 && g.env < 0.995) {
    const rn =
      (pn(u, v, 4, 1) * 0.75 + pn(u, v, 16, 2) * 0.45) * wild - (1 - wild) * 0.4 + pn(u, v, 64, 3) * 0.07;
    const ln = pn(u, v, 8, 4) * 0.8 + pn(u, v, 16, 5) * 0.4 - max(rn, 0) * 1.5;
    lake = ss(0.33, 0.47, ln) * wild;
    const mac = pn(u, v, 8, 6);
    const w1 = pn(u, v, 16, 7) * 1.7 + pn(u, v, 32, 8) * 0.6 + pn(u, v, 64, 9) * 0.16;
    const A = 138 + 80 * clamp(pn(u, v, 16, 10) * 1.3, -0.8, 1);
    const d1 = A * saw(36 * u + 14 * v + w1 * 0.8) * (0.75 + 0.5 * pn(u, v, 32, 11));
    const d2 =
      A *
      0.85 *
      saw(18 * u - 30 * v + pn(u, v, 16, 12) * 1.5 + pn(u, v, 32, 13) * 0.5) *
      ss(-0.15, 0.4, pn(u, v, 16, 14));
    const k = clamp(0.5 + (d1 - d2) / 28);
    let big = lerp(d2, d1, k) + 14 * k * (1 - k) * 0.5;
    // megadunes: a separate, much longer wave in the deep sand sea
    const mega = ss(0.02, 0.24, pn(u, v, 4, 62)) * wild;
    if (mega > 0) {
      const p = 19 * u + 8 * v + pn(u, v, 8, 63) * 1.1 + pn(u, v, 32, 64) * 0.16;
      big = lerp(
        big,
        (235 + 90 * pn(u, v, 8, 65)) * saw(p) * (0.8 + 0.5 * pn(u, v, 16, 66)) + big * 0.22,
        mega,
      );
    }
    const med =
      9 * saw(166 * u + 82 * v + pn(u, v, 64, 15) * 1.1 + w1 * 2) * clamp(0.45 + pn(u, v, 32, 16) * 1.4);
    // each region has its own kind of dune, as in real sand seas
    const reg = pn(u, v, 8, 50) + 0.25 * pn(u, v, 32, 51),
      lin = ss(0.1, 0.26, reg) * (1 - lake) * (1 - mega);
    pan = max(
      ss(-0.12, -0.27, reg) * (1 - lake) * (1 - mega),
      ss(0.35, 0.75, g.fan + pn(u, v, 32, 67) * 0.3),
    );
    let bg = big;
    if (lin > 0) {
      // long parallel ridges that follow the wind for kilometres
      const p = -28 * u + 72 * v + pn(u, v, 8, 52) * 1.6 + pn(u, v, 32, 53) * 0.35,
        f = p - floor(p),
        r = 1 - abs(2 * f - 1);
      bg = lerp(bg, (62 + 46 * pn(u, v, 16, 54)) * r ** 1.35 * (0.86 + 0.3 * pn(u, v, 64, 55)), lin);
    }
    // the dunes are small near the mountains and grow with the distance
    h = 38 + mac * 62 * wild + bg * (0.14 + 0.86 * wild) + med * (1 - 0.6 * lin);
    if (pan > 0) {
      const f0 = 30 + mac * 46 * wild + pn(u, v, 32, 56) * 9 + pn(u, v, 256, 57) * 0.5,
        c = abs(pn(u, v, 16, 58) + 0.3 * pn(u, v, 64, 59)); // an ancient river cut this ground
      h = lerp(
        h,
        f0 - 9 * ss(0.045, 0.014, c) + 2.5 * ss(0.075, 0.045, c) * ss(0.03, 0.05, c) + crescents(u, v) * wild,
        pan,
      );
    }
    const sa = ss(0.02, 0.4, pn(u, v, 8, 31) - max(rn, 0) * 0.6) * (1 - pan) * (1 - lin) * (1 - mega);
    if (sa > 0) {
      const q = max(0, 1 - abs(pn(u, v, 16, 32) + 0.32 * pn(u, v, 32, 33) + 0.05 * pn(u, v, 128, 34)) * 3.1);
      h += sa * 170 * q * sqrt(q);
    } // star dunes: long, winding arms
    h = lerp(h, 3.4 + pn(u, v, 64, 18) * 1.6, lake);
    m = ss(0.23, 0.32, rn);
    if (m > 0) {
      const c = abs(pn(u, v, 16, 19) + 0.3 * pn(u, v, 32, 20) + 0.06 * pn(u, v, 128, 21));
      m *= ss(0.035, 0.1, c);
      const st = m * 4,
        si = floor(st),
        t = lerp(m, (si + ss(0.25, 0.75, st - si)) / 4, 0.85);
      const er = pn(u, v, 128, 22),
        e2 = pn(u, v, 256, 23);
      const top = 370 + 210 * pn(u, v, 8, 24) + 38 * er + 18 * e2;
      h = lerp(h * (1 - 0.55 * m), top, t) + (1 - abs(er) * 2) * 22 * m * (1 - m) * 2;
    }
    if (m < 0.02 && lake < 0.01 && wild > 0.5) {
      const b = pn(u, v, 64, 35) * 0.85 + pn(u, v, 128, 36) * 0.28,
        f = ss(0.47, 0.54, b) * ss(-0.12, 0.1, rn);
      if (f > 0) {
        const st = f * 3,
          si = floor(st);
        h = lerp(
          h,
          h * 0.4 + 120 + 110 * pn(u, v, 32, 37) + 20 * pn(u, v, 256, 23),
          (si + ss(0.2, 0.7, st - si)) / 3,
        );
        m = max(m, f);
      }
    } // lone buttes
    h = max(h, 1.5);
  }
  // the ground climbs in a long gravel slope to the foot of the mountains
  const fl = max(ss(0.5, 1, g.fan), g.bowl);
  h = lerp(h, g.low, fl);
  pan = max(pan, g.bowl);
  if (g.env > 0) {
    const r = ridges(u, v),
      e = g.env,
      y = e * (40 + 1900 * r * r * (0.35 + 0.65 * e) + 420 * e * r),
      st = 74, // hard and soft beds: cliffs and ledges
      q = (y + pn(u, v, 32, 98) * 60) / st,
      t = (floor(q) + ss(0.3, 0.85, q - floor(q))) * st - pn(u, v, 32, 98) * 60;
    h += lerp(y, t, 0.3 * ss(0.05, 0.3, e)) * lerp(0.0, 1, g.cut);
    m = max(m, ss(0.05, 0.16, e) * ss(0.02, 0.2, g.cut));
    lake *= 1 - ss(0, 0.05, e);
  }
  out[0] = h;
  out[1] = m;
  out[2] = max(pan, lake * 0.5) * (1 - m);
}
/* Fractured rock, finer than the height field: a 1 km tile with 4 m cells, added where the ground is stone */
export const HD = 256,
  HDA = 11,
  RD = new Float32Array(HD * HD * 4);
for (let j = 0; j < HD; j++)
  for (let i = 0; i < HD; i++) {
    const u = i / HD,
      v = j / HD;
    let s = 0;
    for (let f = 16, a = 0.55, k = 0; k < 4; k++, f *= 2, a *= 0.5)
      s += (0.5 - abs(pn(u, v, f, 110 + k)) * 1.6) * a;
    const q = s * 5;
    RD[(j * HD + i) * 4] = lerp(s, (floor(q) + ss(0.25, 0.75, q - floor(q))) / 5, 0.6);
  }
for (let j = 0; j < HD; j++)
  for (let i = 0; i < HD; i++) {
    const d = (a, b) => RD[(((j + b) & (HD - 1)) * HD + ((i + a) & (HD - 1))) * 4],
      k = (j * HD + i) * 4;
    RD[k + 1] = (d(1, 0) - d(-1, 0)) / 8;
    RD[k + 2] = (d(0, 1) - d(0, -1)) / 8;
  }
const bil = (f, x, z) => {
  const i = floor(x),
    j = floor(z),
    a = x - i,
    b = z - j;
  return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
};
const rockF = (i, j) => at(ROCK, i, j),
  detF = (i, j) => RD[((j & (HD - 1)) * HD + (i & (HD - 1))) * 4];
const fracture = (x, z) => {
  const r = bil(rockF, x / CELL, z / CELL);
  return r > 0 ? r * HDA * bil(detF, x / 4, z / 4) : 0;
};
export const at = (A, i, j) => A[(j & (N - 1)) * N + (i & (N - 1))];
/* Set to the sea's height function while the ocean world is active */
export const alt = { h: null };
/* Ground that a harrow moves, added to the terrain. Set by harrow/shift.js */
export const dyn = { h: null };
export const hAt = (x, z) => (alt.h ? alt.h(x, z) : hBase(x, z) + (dyn.h ? dyn.h(x, z) : 0));
/* The terrain alone */
export function hBase(x, z) {
  // Catmull-Rom plus the fine rock, the same as the vertex shader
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
  return s + fracture(x, z);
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
export const tick = () => new Promise((r) => setTimeout(r));
export const arches = [],
  masts = [],
  groves = [],
  solids = [],
  fields = [],
  station = { x: 0, z: 0, y: 0 };
