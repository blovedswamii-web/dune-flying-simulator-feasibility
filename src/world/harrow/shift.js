/* Ground that moves: a layer of 4 m cells, 4 km wide, on top of the terrain around one harrow.
   live = the ridge above the animal now, rest = the wake that stays behind, churn = how disturbed the sand is.
   Drawing, collisions and the dredges all read the same heights. No gameplay decisions here */
import * as THREE from 'three';
import { abs, clamp, exp, floor, hypot, lerp, max, min, sin, ss } from '../../core/util.js';
import { ROCK, CELL, at, dyn, hBase, wrap } from '../terrain.js';
import { R, U } from '../../core/renderer.js';
import { shape, upload } from '../dredge/marks.js';
import { CFG } from './config.js';

const N = 1024,
  C = 4,
  M = N - 1,
  HALF = (N * C) / 2;
const live = new Float32Array(N * N),
  rest = new Float32Array(N * N),
  churn = new Float32Array(N * N),
  base = new Float32Array(N * N).fill(NaN), // terrain heights, filled when needed
  gr = new Float32Array(N * N).fill(NaN), // lumps in the sand, also kept
  bd = new Float32Array(N * N),
  bu = new Float32Array(N * N),
  px = new Uint16Array(N * N * 2),
  used = new Uint8Array(N);
export const win = { x: 0, z: 0, on: false, n: 0, ms: 0 };
export const pits = [];
const tex = new THREE.DataTexture(px, N, N, THREE.RGFormat, THREE.HalfFloatType);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
tex.magFilter = tex.minFilter = THREE.LinearFilter;
tex.needsUpdate = true;
U.uDf.value = tex;

const edge = (q) => 1 - ss(1850, 2030, q);
export function shiftAt(x, z) {
  if (!win.on) return 0;
  const m = max(abs(wrap(x - win.x)), abs(wrap(z - win.z)));
  if (m > 2030) return 0;
  const u = x / C,
    v = z / C,
    i = floor(u),
    j = floor(v),
    a = u - i,
    b = v - j,
    f = (p, q) => {
      const k = (q & M) * N + (p & M);
      return live[k] + rest[k];
    };
  return (
    ((f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b) *
    edge(m)
  );
}
dyn.h = shiftAt;
export const churnAt = (x, z) =>
  win.on && max(abs(wrap(x - win.x)), abs(wrap(z - win.z))) < 2000
    ? churn[(Math.round(z / C) & M) * N + (Math.round(x / C) & M)]
    : 0;

let box = null, // cells of the last live ridge
  row = 0,
  acc = 0,
  flip = 0,
  all = true;
export function clearShift() {
  for (const a of [live, rest, churn, px]) a.fill(0);
  base.fill(NaN);
  gr.fill(NaN);
  used.fill(0);
  box = null;
  all = true;
}
/* Moves the window. Cells that enter it start flat */
function centre(x, z) {
  const ox = Math.round(wrap(x - win.x) / C),
    oz = Math.round(wrap(z - win.z) / C);
  if (!win.on || max(abs(ox), abs(oz)) > N / 2) {
    clearShift();
    Object.assign(win, { x: Math.round(x / C) * C, z: Math.round(z / C) * C, on: true });
  } else if (max(abs(ox), abs(oz)) > 110) {
    const wipe = (k) => {
      live[k] = rest[k] = churn[k] = px[k * 2] = px[k * 2 + 1] = 0;
      base[k] = gr[k] = NaN;
    };
    const cx = Math.round(win.x / C),
      cz = Math.round(win.z / C);
    for (let n = 0; n < abs(ox); n++) {
      const i = (ox > 0 ? cx + N / 2 + n : cx - N / 2 - 1 - n) & M;
      for (let j = 0; j < N; j++) wipe(j * N + i);
    }
    for (let n = 0; n < abs(oz); n++) {
      const j = (oz > 0 ? cz + N / 2 + n : cz - N / 2 - 1 - n) & M;
      for (let i = 0; i < N; i++) wipe(j * N + i);
      used[j] = 0;
    }
    win.x += ox * C;
    win.z += oz * C;
    all = true;
  }
  U.uDfC.value.set(win.x, win.z, 1, 0);
}
const grain = (x, z) => sin(x * 0.071 + 1.7 * sin(z * 0.053)) * sin(z * 0.083 + 1.3 * sin(x * 0.047)); // slow, no repeat in one wake
/* The shape across the path: a pushed-up middle and two shoulders */
const G = (d, w) => exp(-(d * d) / (2 * w * w));

/* herd: animals, each with ridge = [{x, z, a: height, o: 0-1 broken open, w: half width, s: distance}] from nose to tail */
export function shiftTick(dt, focus, herd, wind) {
  acc += dt;
  const T = focus.far ? 0.13 : 0.05;
  if (acc < T) return;
  const h = min(acc, 0.25),
    t0 = performance.now();
  acc = 0;
  centre(focus.x, focus.z);
  // cells of this step, counted from the middle of the window
  const cx = Math.round(win.x / C),
    cz = Math.round(win.z / C),
    b = [1e9, 1e9, -1e9, -1e9],
    grow = (x, z, r) => {
      b[0] = min(b[0], floor((x - r) / C));
      b[1] = min(b[1], floor((z - r) / C));
      b[2] = max(b[2], floor((x + r) / C) + 1);
      b[3] = max(b[3], floor((z + r) / C) + 1);
    },
    L = [];
  for (const a of herd) {
    const p = a.ridge;
    if (!p || p.every((q) => q.a < 0.05)) continue;
    const l = p.map((q) => ({ ...q, x: wrap(q.x - win.x), z: wrap(q.z - win.z) }));
    if (l.some((q) => max(abs(q.x), abs(q.z)) > 1900)) continue;
    l.forEach((q) => grow(q.x, q.z, q.w * 2.5));
    l.k = a.k;
    l.dist = a.dist;
    l.seed = a.seed;
    L.push(l);
  }
  const pl = pits
    .map((p) => ({ ...p, x: wrap(p.x - win.x), z: wrap(p.z - win.z) }))
    .filter((p) => max(abs(p.x), abs(p.z)) < 1800);
  pl.forEach((p) => grow(p.x, p.z, p.r * 1.7));
  const lim = N / 2 - 2;
  for (const i of [0, 1]) b[i] = max(b[i], -lim);
  for (const i of [2, 3]) b[i] = min(b[i], lim);
  const K = (i, j) => ((cz + j) & M) * N + ((cx + i) & M);
  const old = box;
  if (old)
    for (let j = old[1]; j <= old[3]; j++)
      for (let i = old[0]; i <= old[2]; i++) live[(j & M) * N + (i & M)] = 0;
  const some = b[2] > b[0];
  if (some) {
    for (const l of L) ridge(l, b, K, h);
    for (const p of pl) bowl(p, K);
    flip ^= 1;
    if (flip || focus.far) settle(b, K, cx, cz);
  }
  box = some ? [cx + b[0], cz + b[1], cx + b[2], cz + b[3]] : null;
  // the wind and gravity smooth the wake, some rows at a time
  const n = 26,
    pass = (N / n) * T,
    kr = exp((-pass * wind) / 150),
    kc = exp((-pass * wind) / 130),
    touched = new Set();
  for (let q = 0; q < n; q++) {
    row = (row + 1) & M;
    if (!used[row]) continue;
    let any = 0;
    for (let k = row * N, e = k + N; k < e; k++)
      if (rest[k] || churn[k]) {
        rest[k] = abs(rest[k]) < 0.03 ? 0 : rest[k] * kr;
        churn[k] = churn[k] < 0.02 ? 0 : churn[k] * kc;
        any = 1;
      }
    if (!any) used[row] = 0;
    touched.add(row);
  }
  pack(old, box, touched);
  win.ms = lerp(win.ms, performance.now() - t0, 0.1);
  win.n++;
}
function ridge(l, b, K, dt) {
  const lo = [1e9, 1e9, -1e9, -1e9];
  for (const q of l) {
    const r = q.w * 2.5;
    lo[0] = max(b[0], min(lo[0], floor((q.x - r) / C)));
    lo[1] = max(b[1], min(lo[1], floor((q.z - r) / C)));
    lo[2] = min(b[2], max(lo[2], floor((q.x + r) / C) + 1));
    lo[3] = min(b[3], max(lo[3], floor((q.z + r) / C) + 1));
  }
  for (let j = lo[1]; j <= lo[3]; j++) for (let i = lo[0]; i <= lo[2]; i++) bd[K(i, j)] = 1e9;
  // nearest point of the path for each cell
  for (let n = 0; n < l.length - 1; n++) {
    const p = l[n],
      q = l[n + 1],
      ex = q.x - p.x,
      ez = q.z - p.z,
      e2 = max(ex * ex + ez * ez, 1e-3),
      r = max(p.w, q.w) * 2.5,
      i0 = max(lo[0], floor((min(p.x, q.x) - r) / C)),
      i1 = min(lo[2], floor((max(p.x, q.x) + r) / C) + 1),
      j0 = max(lo[1], floor((min(p.z, q.z) - r) / C)),
      j1 = min(lo[3], floor((max(p.z, q.z) + r) / C) + 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const X = i * C - p.x,
          Z = j * C - p.z,
          t = min(1, max(0, (X * ex + Z * ez) / e2)),
          dx = X - ex * t,
          dz = Z - ez * t,
          d = dx * dx + dz * dz,
          k = K(i, j);
        if (d < bd[k]) {
          bd[k] = d;
          bu[k] = (ex * Z - ez * X > 0 ? 1 : -1) * (n + t + 1e-3);
        }
      }
  }
  for (let j = lo[1]; j <= lo[3]; j++)
    for (let i = lo[0]; i <= lo[2]; i++) {
      const k = K(i, j);
      if (bd[k] > 1e8) continue;
      const u = abs(bu[k]),
        side = bu[k] > 0 ? 1 : -1,
        n = min(floor(u), l.length - 2),
        f = min(u - n, 1),
        p = l[n],
        q = l[n + 1],
        w = lerp(p.w, q.w, f),
        d = Math.sqrt(bd[k]),
        a = lerp(p.a, q.a, f);
      if (d > w * 2.5 || a < 0.02) continue;
      const wx = i * C + win.x,
        wz = j * C + win.z,
        o = lerp(p.o, q.o, f),
        s = l.dist - lerp(p.s, q.s, f), // distance along the path: fixed in the world
        g = gr[k] === gr[k] ? gr[k] : (gr[k] = grain(wx, wz)),
        c = G(d, w * 0.65),
        sh = G(d - w * 1.15, w * 0.4) * (1 + 0.28 * side * sin(s * 0.012 + l.seed) + 0.22 * g),
        roll = 0.13 * sin(s * 0.13 + d * 0.05) * c + 0.1 * g * (c + sh),
        out = ss(2.5, 1.9, d / w);
      live[k] += (lerp(0.65 * a, -7 * l.k, o) * c + 0.55 * a * sh + a * roll * (1 - o)) * out;
      churn[k] = max(churn[k], clamp(a / 3.5) * out * (0.75 + 0.25 * g));
      // behind the middle of the body the sand falls back and the wake takes its last shape
      const tail = ss(0.45, 0.95, u / (l.length - 1));
      if (tail > 0) {
        const m = lerp(p.m, q.m, f),
          goal =
            (-0.5 * m * G(d, w * 0.55) + 0.42 * m * sh + 0.05 * m * sin(s * 0.42 + g * 2) * (c + sh)) * out,
          r = 1 - exp(-dt * 1.1 * tail);
        rest[k] += (goal - rest[k]) * r * min(1, c + sh);
      }
      used[((k / N) | 0) & M] = 1;
    }
}
/* A pit with a raised rim, where the ground lets a machine sink */
export const pitAt = (p, x, z) => {
  const d = hypot(x, z) / p.r;
  return d > 1.7 ? 0 : -p.d * (1 - ss(0.12, 1.02, d)) + p.d * 0.16 * G(d - 1.14, 0.15);
};
function bowl(p, K) {
  const r = floor((p.r * 1.7) / C) + 1,
    ci = Math.round(p.x / C),
    cj = Math.round(p.z / C);
  for (let j = max(-510, cj - r); j <= min(510, cj + r); j++)
    for (let i = max(-510, ci - r); i <= min(510, ci + r); i++) {
      const v = pitAt(p, i * C - p.x, j * C - p.z);
      if (!v) continue;
      const k = K(i, j);
      live[k] += v * (1 + 0.1 * grain(i * C + win.x, j * C + win.z));
      churn[k] = max(churn[k], clamp(abs(v) / 4));
      used[(k / N) | 0] = 1;
    }
}
/* Slopes steeper than 34 degrees slide. What leaves one cell arrives in the next */
const STEEP = 0.67 * C;
export const slides = { n: 0, L: [] };
function settle(b, K, cx, cz) {
  let budget = 9000;
  slides.L.length = 0;
  let moved = 0;
  const h = (k, i, j) => {
    if (base[k] !== base[k]) {
      if (budget-- <= 0) return NaN;
      base[k] = hBase((cx + i) * C, (cz + j) * C);
    }
    return base[k] + live[k] + rest[k];
  };
  for (let j = b[1]; j < b[3]; j++)
    for (let i = b[0]; i < b[2]; i++) {
      const k = K(i, j);
      if (churn[k] < 0.06) continue;
      const a = h(k, i, j);
      for (let q = 0; q < 2; q++) {
        const n = q ? K(i, j + 1) : K(i + 1, j),
          e = a - h(n, i + 1 - q, j + q);
        if (!(abs(e) > STEEP)) continue;
        const m = (e - Math.sign(e) * STEEP) * 0.23;
        rest[k] -= m;
        rest[n] += m;
        moved += abs(m);
        if (abs(m) > 0.22 && slides.L.length < 60 && Math.random() < 0.05)
          slides.L.push([win.x + i * C, a, win.z + j * C, abs(m)]);
      }
    }
  slides.n = lerp(slides.n, moved, 0.3);
}
/* When a pit is finished it becomes real terrain, so it stays there after the layer moves away */
export function keepPit(p) {
  upload(1);
  const r = Math.ceil((p.r * 1.7) / CELL);
  const X = Math.round(p.x / CELL),
    Z = Math.round(p.z / CELL);
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const x = (X + i) * CELL,
        z = (Z + j) * CELL,
        v = pitAt(p, x - p.x, z - p.z);
      if (v && at(ROCK, X + i, Z + j) < 0.02) shape(x, z, (h) => max(h + v, 2));
    }
  upload(1);
  base.fill(NaN);
}
const hf = THREE.DataUtils.toHalfFloat;
function pack(old, box, rows) {
  const put = (k) => {
    px[k * 2] = hf(live[k] + rest[k]);
    px[k * 2 + 1] = hf(churn[k]);
  };
  let j0 = 1e9,
    j1 = -1e9;
  for (const q of [old, box])
    if (q) {
      for (let j = q[1]; j <= q[3]; j++) for (let i = q[0]; i <= q[2]; i++) put((j & M) * N + (i & M));
      j0 = min(j0, q[1]);
      j1 = max(j1, q[3]);
    }
  for (const r of rows) for (let k = r * N; k < r * N + N; k++) put(k);
  const gl = R.getContext(),
    t = R.properties.get(tex).__webglTexture;
  if (!t) {
    tex.needsUpdate = true;
    return;
  }
  R.state.activeTexture(gl.TEXTURE0);
  R.state.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const send = (a, n) =>
    n > 0 && gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, N, n, gl.RG, gl.HALF_FLOAT, px, a * N * 2);
  if (all || j1 - j0 >= N) {
    send(0, N);
    all = false;
    return;
  }
  if (j1 >= j0) {
    const a = j0 & M,
      n = j1 - j0 + 1;
    send(a, min(n, N - a));
    send(0, n - (N - a));
  }
  for (const r of rows) send(r, 1);
}
