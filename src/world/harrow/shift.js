/* Ground that moves, on top of the terrain. Two layers with fixed places in the world:
   fine = 4 m cells (the spacing of the terrain mesh), 4 km wide, around the harrow near the camera
   wide = 32 m cells over the whole map, for every other harrow and for old wakes
   live = the ridge above the animal now, rest = the wake that stays, churn = how disturbed the sand is.
   The layers change 20 times a second. Drawing and collisions blend the last two states in the same way.
   No gameplay decisions here */
import * as THREE from 'three';
import { abs, clamp, exp, floor, hypot, lerp, max, min, sin, ss } from '../../core/util.js';
import { ROCK, CELL, at, dyn, hBase, wrap } from '../terrain.js';
import { R, U } from '../../core/renderer.js';
import { shape, upload } from '../dredge/marks.js';
import { SAND } from './config.js';
import { holeAt, holes, ring, slump } from './opening.js';

const N = 1024,
  M = N - 1,
  LIM = N / 2 - 2,
  F32 = () => new Float32Array(N * N);
const grid = (C) => ({ C, tgt: F32(), bd: F32(), bu: F32(), ox: 0, oz: 0 });
const fine = grid(4),
  wide = grid(32),
  C = fine.C;
const live = F32(),
  rest = F32(),
  churn = F32(),
  act = F32(), // how fast the ground moves now, m/s
  prv = F32(), // the last two published heights
  cur = F32(),
  dl = F32(),
  chP = F32(), // disturbance that was sent last
  base = F32().fill(NaN), // terrain heights, filled when needed
  gr = F32().fill(NaN), // lumps in the sand, kept
  mob = F32(), // 0 on rock, 1 on loose sand
  used = new Uint8Array(N),
  fresh = new Uint8Array(N * N), // cells that came into the window without their old wake
  seen = new Uint32Array(N * N),
  cH = F32(),
  cQ = F32(),
  px = new Uint16Array(N * N * 4 * 2);
export const win = { x: 0, z: 0, on: false, f: 1, n: 0, ms: 0, coarse: 0, cells: 0, up: 0, wx: 0, kb: 0 };
export const pits = [];
const tex = new THREE.DataArrayTexture(px, N, N, 2);
tex.format = THREE.RGBAFormat;
tex.type = THREE.HalfFloatType;
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
tex.magFilter = tex.minFilter = THREE.LinearFilter;
tex.needsUpdate = true;
U.uDf.value = tex;

const edge = (q) => 1 - ss(1850, 2030, q);
const bil = (A, c, x, z, B, t) => {
  const u = x / c,
    v = z / c,
    i = floor(u),
    j = floor(v),
    a = u - i,
    b = v - j,
    f = (p, q) => {
      const k = (q & M) * N + (p & M);
      return B ? A[k] + (B[k] - A[k]) * t : A[k];
    };
  return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
};
const off = (x, z) => (win.on ? max(abs(wrap(x - win.x)), abs(wrap(z - win.z))) : 1e9);
/* Height change at a place, as it is drawn now, without an open hole */
export function liftAt(x, z) {
  const m = off(x, z),
    e = m < 2030 ? edge(m) : 0;
  return (
    (e > 0 ? bil(prv, C, x, z, cur, win.f) * e : 0) + (e < 1 && win.up ? bil(cH, 32, x, z) * (1 - e) : 0)
  );
}
export const shiftAt = (x, z) => liftAt(x, z) - holeAt(x, z);
dyn.h = shiftAt;
export function churnAt(x, z) {
  const m = off(x, z);
  return m < 2000
    ? churn[(Math.round(z / C) & M) * N + (Math.round(x / C) & M)]
    : win.up
      ? bil(cQ, 32, x, z)
      : 0;
}
/* Everything that a wheel or a crawler needs to know about one place. o is reused by the caller */
export function surfaceAt(x, z, o) {
  const e = 4,
    h = (a, b) => hBase(a, b) + liftAt(a, b),
    dx = (h(x + e, z) - h(x - e, z)) / (2 * e),
    dz = (h(x, z + e) - h(x, z - e)) / (2 * e),
    l = 1 / hypot(dx, 1, dz),
    d = holeAt(x, z);
  o.height = h(x, z) - d;
  o.nx = -dx * l;
  o.ny = l;
  o.nz = -dz * l;
  o.disturbed = churnAt(x, z);
  o.support = 1 - ss(0, 6, d);
  return o;
}

let step = 0,
  row = 0,
  flip = 0,
  all = true,
  old = [], // rectangles of the last step: they change once more, because prv follows cur
  oldRows = new Set();
/* Seeded, so that two runs of the same scene are the same */
let rs = 417;
export const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
export function clearShift(keepTrails) {
  for (const a of [live, rest, churn, act, prv, cur]) a.fill(0);
  px.fill(0, 0, N * N * 4);
  base.fill(NaN);
  gr.fill(NaN);
  used.fill(0);
  fresh.fill(keepTrails ? 1 : 0);
  old = [];
  oldRows = new Set();
  boxes.clear();
  all = true;
  if (!keepTrails) {
    trails.length = 0;
    rs = 417;
    row = flip = 0;
    win.wx = 0;
    cH.fill(0);
    cQ.fill(0);
    px.fill(0);
    cDirty.length = 0;
    tex.needsUpdate = true;
    win.up = 0;
  }
  win.on = false;
}
/* Moves the window. Cells that enter it get their old wake back from the log */
function centre(x, z) {
  const ox = Math.round(wrap(x - win.x) / C),
    oz = Math.round(wrap(z - win.z) / C);
  if (!win.on || max(abs(ox), abs(oz)) > N / 2) {
    clearShift(true);
    Object.assign(win, { x: Math.round(x / C) * C, z: Math.round(z / C) * C, on: true });
    all = 'fill';
  } else if (max(abs(ox), abs(oz)) > 110) {
    const wipe = (k) => {
      live[k] = rest[k] = churn[k] = act[k] = prv[k] = cur[k] = 0;
      base[k] = gr[k] = NaN;
      fresh[k] = 1;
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
    }
    for (const b of boxes.values()) ((b[0] -= ox), (b[2] -= ox), (b[1] -= oz), (b[3] -= oz));
    win.x += ox * C;
    win.z += oz * C;
    all = 'fill';
  }
  fine.ox = Math.round(win.x / C);
  fine.oz = Math.round(win.z / C);
  if (all == 'fill') {
    all = true;
    relive();
  }
}
const grain = (x, z) => sin(x * 0.071 + 1.7 * sin(z * 0.053)) * sin(z * 0.083 + 1.3 * sin(x * 0.047)); // slow, no repeat in one wake
const G = (d, w) => exp(-(d * d) / (2 * w * w));
const key = (g, i, j) => ((g.oz + j) & M) * N + ((g.ox + i) & M);

/* Finds the nearest point of a path for each cell near it, then calls f once for each cell.
   One cell takes one segment only, so a denser path does not make a higher ridge.
   l = [{x, z, w}] in metres from the middle of the grid. Returns the cells that it covered */
function trace(g, l, reach, f) {
  const c = g.C,
    { bd, bu } = g;
  let a0 = 1e9,
    b0 = 1e9,
    a1 = -1e9,
    b1 = -1e9;
  for (const q of l) {
    const r = q.w * reach;
    a0 = min(a0, floor((q.x - r) / c));
    b0 = min(b0, floor((q.z - r) / c));
    a1 = max(a1, floor((q.x + r) / c) + 1);
    b1 = max(b1, floor((q.z + r) / c) + 1);
  }
  a0 = max(a0, -LIM);
  b0 = max(b0, -LIM);
  a1 = min(a1, LIM);
  b1 = min(b1, LIM);
  if (a1 < a0 || b1 < b0) return null;
  for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) bd[key(g, i, j)] = 1e9;
  for (let n = 0; n < l.length - 1; n++) {
    const p = l[n],
      q = l[n + 1];
    if (q.cut) continue; // the trail was broken here
    const ex = q.x - p.x,
      ez = q.z - p.z,
      e2 = max(ex * ex + ez * ez, 1e-3),
      r = max(p.w, q.w) * reach,
      i0 = max(a0, floor((min(p.x, q.x) - r) / c)),
      i1 = min(a1, floor((max(p.x, q.x) + r) / c) + 1),
      j0 = max(b0, floor((min(p.z, q.z) - r) / c)),
      j1 = min(b1, floor((max(p.z, q.z) + r) / c) + 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const X = i * c - p.x,
          Z = j * c - p.z,
          t = min(1, max(0, (X * ex + Z * ez) / e2)),
          dx = X - ex * t,
          dz = Z - ez * t,
          d = dx * dx + dz * dz,
          k = key(g, i, j);
        if (d < bd[k]) {
          bd[k] = d;
          bu[k] = (ex * Z - ez * X > 0 ? 1 : -1) * (n + t + 1e-3);
        }
      }
  }
  for (let j = b0; j <= b1; j++)
    for (let i = a0; i <= a1; i++) {
      const k = key(g, i, j);
      if (bd[k] > 1e8) continue;
      const u = abs(bu[k]),
        n = min(floor(u), l.length - 2);
      f(k, i, j, Math.sqrt(bd[k]), bu[k] > 0 ? 1 : -1, l[n], l[n + 1], min(u - n, 1), u / (l.length - 1));
    }
  return [a0, b0, a1, b1];
}
/* Lumps and loose sand of one fine cell, worked out once */
function lump(k, i, j) {
  if (gr[k] === gr[k]) return gr[k];
  const x = i * C + win.x,
    z = j * C + win.z,
    a = Math.round(x / CELL),
    b = Math.round(z / CELL);
  mob[k] = 1 - ss(0.02, 0.2, at(ROCK, a, b));
  return (gr[k] = grain(x, z));
}
/* The wake that stays: a trench and two low walls with the same volume */
const scar = (d, w, B, g, side) =>
  B *
  (0.5 * G(d - 1.4 * w * (1 + 0.05 * g), 0.5 * w) * (1 + 0.3 * g * side) - G(d, 0.5 * w)) *
  ss(2.9, 2.3, d / w);

/* ---- the log of old wakes ---- */
export const trails = []; // {id, p: [{x, z, w, b, t, cut}]}. t = weather clock at the time the tail passed
const LIFE = () => SAND.half * 5;
const keep = (t) => 0.5 ** ((win.wx - t) / SAND.half);
/* One more point behind the tail. b = depth of the trench */
export function leave(id, x, z, w, b) {
  let l = trails.findLast((l) => l.id == id);
  if (b < 0.12) {
    if (l && !l.gap) ((l.p[l.p.length - 1].b = 0), (l.gap = 1)); // it ends softly
    return;
  }
  if (!l || l.p.length > 40) {
    const last = l && !l.gap ? l.p[l.p.length - 1] : null;
    l = { id, p: last ? [{ ...last, cut: 0 }] : [] };
    trails.push(l);
    if (trails.length > 60) trails.shift();
  }
  const first = l.gap || !l.p.length;
  l.p.push({ x, z, w, b: first ? 0 : b, t: win.wx, cut: l.gap ? 1 : 0 });
  l.gap = 0;
}
const local = (g, l) =>
  l.map((q, i) => ({
    ...q,
    x: wrap(q.x - g.ox * g.C),
    z: wrap(q.z - g.oz * g.C),
    first: !i,
    last: i == l.length - 1,
  }));
/* Past the end of one part of a trail: the next part draws this cell */
const beyond = (_, p, q, f) => (f <= 0.0011 && p.first) || (f >= 0.9999 && q.last);
/* Puts old wakes into cells that just came into the window */
function relive() {
  for (const T of trails) {
    const l = local(fine, T.p);
    if (l.length < 2 || l.every((q) => max(abs(q.x), abs(q.z)) > 2200)) continue;
    trace(fine, l, 2.9, (k, i, j, d, side, p, q, f) => {
      if (!fresh[k] || beyond(l, p, q, f)) return;
      const w = lerp(p.w, q.w, f),
        y = keep(lerp(p.t, q.t, f)),
        B = lerp(p.b, q.b, f),
        g = lump(k, i, j);
      if (d > w * 2.9) return;
      const v = scar(d, w, B * y, g, side) * mob[k];
      rest[k] = clamp(rest[k] + v, -9, 9);
      churn[k] = max(churn[k], clamp(B / 1.6) * y ** 0.6 * ss(2.9, 1.9, d / w) * mob[k]);
      cur[k] = prv[k] = rest[k];
      used[(k / N) | 0] = 1;
    });
  }
  fresh.fill(0);
}

/* ---- the ridge above an animal ---- */
/* s = metres behind the nose, d = metres beside the path. First a bow wave, then two shoulders with a lower middle */
function crest(d, w, s, a, o, L, k, g, side, dip, ph) {
  const R = w,
    bow = G(s, (s < 0 ? 0.62 : 1.3) * R) * G(d, 0.8 * R), // a blunt front
    bod = ss(0, 2 * R, s) * (1 - ss(0.65 * L, L, s)),
    down = 1 + clamp(dip * side * 2.2, -0.45, 0.8), // more sand on the lower side
    sh = G(d - 1.15 * R * (1 + 0.06 * g + 0.05 * side * sin(ph * 0.011)), 0.38 * R) * down,
    ru = 1 + 0.13 * g + 0.07 * sin(ph * 0.09 + 2.1 * side + d * 0.04);
  return (
    (a * ru * (bow + bod * (0.25 * G(d, R) + 0.55 * sh)) * (1 - o * G(d, 0.75 * R)) -
      6 * k * o * G(d, 0.6 * R)) *
    ss(2.9, 2.2, d / w)
  );
}
const boxes = new Map(); // for each animal: the cells that are not at rest
/* What happened in the last step, for the sand in the air: total volumes in m³/s and some of the places */
export const events = { rise: 0, spill: 0, slide: 0, R: [], P: [], L: [] };
export const slides = { n: 0, L: events.L };
const place = (list, cap, n, v) => {
  // each candidate has the same chance to stay
  if (list.length < cap) list.push(v());
  else {
    const i = floor(rnd() * n);
    if (i < cap) list[i] = v();
  }
};

/* One step of the fine layer. T = its length in seconds. herd = animals with a ridge, nose to tail */
export function shiftTick(T, focus, herd, wind) {
  const t0 = performance.now();
  win.wx += T * wind;
  centre(focus.x, focus.z);
  step++;
  const now = [];
  events.R.length = events.P.length = events.L.length = 0;
  let nr = 0,
    np = 0;
  events.rise = events.spill = events.slide = 0;
  for (const a of herd) {
    if (a.ridge.every((q) => q.a < 0.05 && q.o < 0.05)) continue;
    const l = local(fine, a.ridge);
    if (l.some((q) => max(abs(q.x), abs(q.z)) > 1900)) continue;
    const b = trace(fine, l, 2.9, (k, i, j, d, side, p, q, f, u) => {
      const w = lerp(p.w, q.w, f),
        A = lerp(p.a, q.a, f),
        o = lerp(p.o, q.o, f);
      if (d > w * 2.9 || (A < 0.02 && o < 0.02)) return;
      const s = lerp(p.s, q.s, f),
        g = lump(k, i, j),
        m = mob[k];
      if (!m) return;
      fine.tgt[k] +=
        crest(d, w, s, A, o, a.L, a.k, g, side, lerp(p.dip, q.dip, f), a.dist - s + a.seed * 9) * m;
      churn[k] = max(churn[k], clamp(A / 3 + o) * ss(2.7, 1.8, d / w) * (0.75 + 0.25 * g) * m);
      // where the tail has gone through, the wake takes its last shape
      // cells behind the last point of the body are finished: nothing changes them again
      const tail = q.last && f > 0.999 ? 0 : ss(0.6, 0.95, u);
      if (tail > 0) {
        const B = lerp(p.b, q.b, f);
        if (B > 0.05)
          rest[k] +=
            (scar(d, w, B, g, side) * m - rest[k]) * (1 - exp(-T * 1.1 * tail)) * min(1, G(d, 0.9 * w) * 1.6);
      }
      used[(k / N) | 0] = 1;
    });
    if (b) now.push([a.id, b]);
  }
  for (const p of pits) {
    const x = wrap(p.x - win.x),
      z = wrap(p.z - win.z);
    if (max(abs(x), abs(z)) < 1800) now.push(['pit' + p.id, bowl(fine, p, x, z)]);
  }
  for (const o of holes) {
    if (o.q <= 0.02) continue;
    const x = wrap(o.x - win.x),
      z = wrap(o.z - win.z),
      r = o.b * 2.1;
    if (max(abs(x), abs(z)) > 1700) continue;
    const b = [floor((x - r) / C), floor((z - r) / C), floor((x + r) / C) + 1, floor((z + r) / C) + 1];
    for (let j = b[1]; j <= b[3]; j++)
      for (let i = b[0]; i <= b[2]; i++) {
        const e = ring(o, i * C + win.x, j * C + win.z);
        if (e > 2.1) continue;
        const k = key(fine, i, j),
          g = lump(k, i, j),
          f = ss(1.5, 0.95, e);
        // the ridge gives way to the hole, so the two do not add up
        fine.tgt[k] =
          (fine.tgt[k] * (1 - 0.8 * f) + slump(e, o.k) * (1 + 0.25 * g) * min(1, o.q * 1.5)) * mob[k];
        churn[k] = max(churn[k], ss(2.1, 1.5, e) * mob[k]);
        used[(k / N) | 0] = 1;
      }
    now.push(['hole' + holes.indexOf(o), b]);
  }
  const t1 = performance.now();
  // cells of the last step that are still falling belong to it too
  const work = new Map(now);
  for (const [id, b] of boxes) {
    const q = work.get(id);
    work.set(id, q ? [min(q[0], b[0]), min(q[1], b[1]), max(q[2], b[2]), max(q[3], b[3])] : b);
  }
  boxes.clear();
  win.cells = 0;
  const fall = exp(-T / SAND.fall),
    drop = exp(-T / 0.4);
  for (const [id, b] of work) {
    let a0 = 1e9,
      b0 = 1e9,
      a1 = -1e9,
      b1 = -1e9;
    for (let j = max(b[1], -LIM); j <= min(b[3], LIM); j++)
      for (let i = max(b[0], -LIM); i <= min(b[2], LIM); i++) {
        const k = key(fine, i, j);
        if (seen[k] == step) continue;
        seen[k] = step;
        const t = fine.tgt[k],
          l = live[k];
        fine.tgt[k] = 0;
        if (!t && !l) {
          act[k] = 0;
          continue;
        }
        // sand rises with the animal, but it falls back at its own speed
        let n = t > l ? t : t + (l - t) * (l > 0 ? fall : drop);
        if (abs(n) < 0.02 && !t) n = 0;
        const v = (n - l) / T;
        live[k] = n;
        act[k] = lerp(act[k], v, 0.5);
        if (v < 0 && t < l * 0.5) rest[k] += (l - n) * 0.1 * lump(k, i, j) * mob[k]; // it settles in lumps
        win.cells++;
        a0 = min(a0, i);
        b0 = min(b0, j);
        a1 = max(a1, i);
        b1 = max(b1, j);
        if (v > 0.35) {
          events.rise += v * C * C;
          if (((i * 7 + j * 3 + step) & 7) == 0)
            place(events.R, 48, ++nr, () => [win.x + i * C, win.z + j * C, v]);
        } else if (v < -0.45) {
          events.spill -= v * C * C;
          if (((i * 5 + j * 3 + step) & 7) == 0)
            place(events.P, 48, ++np, () => [win.x + i * C, win.z + j * C, -v]);
        }
      }
    if (a1 >= a0) {
      const B = [a0 - 2, b0 - 2, a1 + 2, b1 + 2];
      boxes.set(id, B);
    }
  }
  const t2 = performance.now();
  flip ^= 1;
  if (flip || focus.far) for (const b of work.values()) settle(b, T * (focus.far ? 1 : 2));
  slides.n = lerp(slides.n, events.slide, 0.2);
  // the wind and gravity smooth the wake, some rows at a time
  const n = 26,
    pass = (N / n) * T * wind,
    kr = 0.5 ** (pass / SAND.half),
    kc = 0.5 ** (pass / (SAND.half * 1.7)),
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
  const t3 = performance.now();
  publish([...work.values()], touched);
  win.ms = lerp(win.ms, performance.now() - t0, 0.1);
  win.n++;
}
/* A pit with a raised rim, where the ground lets a machine sink */
export const pitAt = (p, x, z) => {
  const d = hypot(x, z) / p.r;
  return d > 1.7 ? 0 : -p.d * (1 - ss(0.12, 1.02, d)) + p.d * 0.16 * G(d - 1.14, 0.15);
};
function bowl(g, p, x, z, H = g.tgt) {
  const c = g.C,
    r = floor((p.r * 1.7) / c) + 1,
    ci = Math.round(x / c),
    cj = Math.round(z / c),
    b = [max(-LIM, ci - r), max(-LIM, cj - r), min(LIM, ci + r), min(LIM, cj + r)];
  for (let j = b[1]; j <= b[3]; j++)
    for (let i = b[0]; i <= b[2]; i++) {
      const v = pitAt(p, i * c - x, j * c - z);
      if (!v) continue;
      const k = key(g, i, j);
      if (g == fine) {
        const l = lump(k, i, j);
        H[k] += v * (1 + 0.1 * l) * mob[k];
        churn[k] = max(churn[k], clamp(abs(v) / 4));
        used[(k / N) | 0] = 1;
      } else {
        H[k] += v;
        cQ[k] = max(cQ[k], clamp(abs(v) / 4));
      }
    }
  return b;
}
/* Loose sand steeper than 32 degrees slides. What leaves one cell arrives in the next: nothing is lost.
   Slopes that the terrain already had stay as they are */
const STEEP = Math.tan((32 * Math.PI) / 180) * C,
  CAP = 1.4; // most that one cell can lose in one pass
let budget = 0;
function settle(b, T) {
  budget = 12000;
  const i0 = max(b[0], -LIM),
    j0 = max(b[1], -LIM),
    i1 = min(b[2], LIM),
    j1 = min(b[3], LIM);
  const ground = (k, i, j) => {
    if (base[k] !== base[k]) {
      if (budget-- <= 0) return NaN;
      base[k] = hBase((fine.ox + i) * C, (fine.oz + j) * C);
      lump(k, i, j);
    }
    return base[k];
  };
  let moved = 0,
    n = 0;
  const pass = (f) => {
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const k = key(fine, i, j);
        if (churn[k] < 0.06) continue;
        const a = ground(k, i, j);
        for (let q = 0; q < 2; q++) {
          const o = q ? key(fine, i, j + 1) : key(fine, i + 1, j),
            B = ground(o, i + 1 - q, j + q),
            e = a + live[k] + rest[k] - B - live[o] - rest[o],
            lim = max(STEEP, abs(a - B) * 1.02);
          if (!(abs(e) > lim)) continue;
          const m = min((abs(e) - lim) * 0.22, CAP / 4) * min(mob[k], mob[o]);
          if (m > 0) f(e > 0 ? k : o, e > 0 ? o : k, m, i, j, a);
        }
      }
  };
  // first the wishes, then the moves: the result does not depend on the order of the cells
  pass((from, to, m, i, j, a) => {
    dl[from] -= m;
    dl[to] += m;
    moved += m;
    if (m > 0.05 && ((i + j * 3 + step) & 3) == 0)
      place(events.L, 40, ++n, () => [win.x + i * C, a, win.z + j * C, m]);
  });
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = key(fine, i, j);
      if (dl[k]) {
        rest[k] += dl[k];
        churn[k] = max(churn[k], min(abs(dl[k]) * 2, 0.7));
        dl[k] = 0;
        used[(k / N) | 0] = 1;
      }
    }
  events.slide += (moved * C * C) / T;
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
  gr.fill(NaN);
}

/* ---- to the graphics chip ---- */
const hf = THREE.DataUtils.toHalfFloat;
function handle() {
  const gl = R.getContext(),
    t = R.properties.get(tex).__webglTexture;
  if (!t) {
    tex.needsUpdate = true;
    return null;
  }
  R.state.activeTexture(gl.TEXTURE0);
  R.state.bindTexture(gl.TEXTURE_2D_ARRAY, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
  return gl;
}
/* One rectangle that can go over the edge of the texture */
function send(gl, x, y, w, h, layer = 0) {
  if (w >= N) ((x = 0), (w = N));
  if (h >= N) ((y = 0), (h = N));
  x &= M;
  y &= M;
  if (x + w > N) {
    send(gl, x, y, N - x, h, layer);
    return send(gl, 0, y, w - N + x, h, layer);
  }
  if (y + h > N) {
    send(gl, x, y, w, N - y, layer);
    return send(gl, x, 0, w, h - N + y, layer);
  }
  gl.texSubImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    x,
    y,
    layer,
    w,
    h,
    1,
    gl.RGBA,
    gl.HALF_FLOAT,
    px,
    (layer * N * N + y * N + x) * 4,
  );
  win.kb += (w * h * 8) / 1024;
}
function publish(now, rows) {
  step++;
  const put = (k) => {
    if (seen[k] == step) return;
    seen[k] = step;
    const c = live[k] + rest[k],
      q = churn[k];
    // cells at rest cost nothing: only their values are compared
    if (c === cur[k] && c === prv[k] && q === chP[k] && !all) return;
    chP[k] = q;
    prv[k] = cur[k];
    cur[k] = c;
    px[k * 4] = hf(prv[k]);
    px[k * 4 + 1] = hf(cur[k]);
    px[k * 4 + 2] = hf(q);
    px[k * 4 + 3] = hf(abs(act[k]));
  };
  const R0 = [...now.map((b) => [fine.ox + b[0], fine.oz + b[1], b[2] - b[0] + 1, b[3] - b[1] + 1])],
    todo = [...R0, ...old],
    lines = new Set([...rows, ...oldRows]);
  if (all) for (let k = 0; k < N * N; k++) put(k);
  else {
    for (const [x, y, w, h] of todo)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(((y + j) & M) * N + ((x + i) & M));
    for (const r of lines) for (let k = r * N; k < r * N + N; k++) put(k);
  }
  old = R0;
  oldRows = rows;
  win.kb = 0;
  const gl = handle();
  if (!gl) {
    // no picture yet: px is up to date, and the first picture sends all of it
    all = false;
    return;
  }
  if (all) send(gl, 0, 0, N, N);
  else {
    for (const q of todo) send(gl, ...q);
    for (const r of lines) send(gl, 0, r, N, 1);
  }
  all = false;
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
}
/* Where the picture is between the last two states: 0 = the older one */
export function blend(f) {
  win.f = clamp(f);
  U.uDfC.value.set(win.x, win.z, win.on ? 1 : 0, win.f);
}
/* ---- the wide layer: all animals, pits and old wakes, 4 times a second ---- */
const cDirty = []; // cells with a value
export function wideTick(herd) {
  const t0 = performance.now(),
    rowsC = new Set();
  for (const k of cDirty) {
    cH[k] = cQ[k] = 0;
    rowsC.add((k / N) | 0);
  }
  cDirty.length = 0;
  for (let i = trails.length - 1; i >= 0; i--)
    if (win.wx - trails[i].p[trails[i].p.length - 1].t > LIFE()) trails.splice(i, 1);
  const mark = (k) => {
    if (!cH[k] && !cQ[k]) cDirty.push(k);
  };
  const home = (x, z) => {
    wide.ox = Math.round(x / 32);
    wide.oz = Math.round(z / 32);
  };
  // a cell is 32 m wide: narrow shapes become wider and lower
  const fat = (q) => ({ ...q, w: max(q.w, 34), z0: q.w / max(q.w, 34) });
  for (const T of trails) {
    if (T.p.length < 2) continue;
    home(T.p[0].x, T.p[0].z);
    trace(wide, local(wide, T.p).map(fat), 2.9, (k, i, j, d, side, p, q, f) => {
      const w = lerp(p.w, q.w, f);
      if (d > w * 2.9 || beyond(0, p, q, f)) return;
      const y = keep(lerp(p.t, q.t, f)) * p.z0,
        B = lerp(p.b, q.b, f),
        v = scar(d, w, B * y, 0, side);
      mark(k);
      cH[k] = clamp(cH[k] + v, -9, 9);
      cQ[k] = max(cQ[k], clamp(B / 1.6) * y ** 0.6 * ss(2.9, 1.9, d / w));
    });
  }
  for (const a of herd) {
    if (a.ridge.every((q) => q.a < 0.05)) continue;
    home(a.x, a.z);
    trace(wide, local(wide, a.ridge).map(fat), 2.9, (k, i, j, d, side, p, q, f) => {
      const w = lerp(p.w, q.w, f),
        A = lerp(p.a, q.a, f) * p.z0;
      if (d > w * 2.9 || A < 0.02) return;
      const s = lerp(p.s, q.s, f);
      mark(k);
      cH[k] += crest(d, w, s, A, lerp(p.o, q.o, f), a.L, a.k, 0, side, 0, a.dist - s);
      cQ[k] = max(cQ[k], clamp(A / 3) * ss(2.7, 1.8, d / w));
    });
  }
  for (const p of pits) {
    home(p.x, p.z);
    const n = cDirty.length,
      b = bowl(wide, p, wrap(p.x - wide.ox * 32), wrap(p.z - wide.oz * 32), wide.tgt);
    for (let j = b[1]; j <= b[3]; j++)
      for (let i = b[0]; i <= b[2]; i++) {
        const k = key(wide, i, j);
        if (!wide.tgt[k]) continue;
        cDirty.push(k);
        cH[k] += wide.tgt[k];
        wide.tgt[k] = 0;
      }
    if (n < 0) return;
  }
  for (const k of cDirty) rowsC.add((k / N) | 0);
  win.up = cDirty.length;
  if (rowsC.size) {
    for (const r of rowsC)
      for (let k = r * N; k < r * N + N; k++) {
        const o = (N * N + k) * 4;
        px[o] = px[o + 1] = hf(cH[k]);
        px[o + 2] = hf(cQ[k]);
      }
    const gl = handle();
    if (gl) {
      for (const r of rowsC) send(gl, 0, r, N, 1, 1);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    }
  }
  win.coarse = lerp(win.coarse, performance.now() - t0, 0.2);
}
/* Sum of all height changes in the fine layer, in m³: the test of lost or made sand */
export const volume = () => {
  let s = 0;
  for (let k = 0; k < N * N; k++) s += rest[k];
  return s * C * C;
};
