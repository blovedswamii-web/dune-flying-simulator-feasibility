/* Builds the world: terrain, sites and sun shadows */
import { $, PI, abs, clamp, cos, floor, hypot, lerp, max, min, rnd, sin, sqrt, ss } from '../core/util.js';
import { WIND } from '../core/state.js';
import {
  CAST,
  CELL,
  GD,
  GN,
  H,
  N,
  P,
  ROCK,
  SH,
  arches,
  at,
  city,
  fields,
  groves,
  hAt,
  height,
  masts,
  plan,
  pn,
  slope,
  station,
  tick,
  towns,
  wrap,
} from './terrain.js';
import { U, shTex } from '../core/renderer.js';
import { cityPlan } from './city-plan.js';

export async function buildWorld() {
  const o = [0, 0, 0, 0],
    pan = new Uint8Array(N * N),
    bas = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      height(i / N, j / N, o);
      const k = j * N + i;
      H[k] = o[0];
      ROCK[k] = o[1];
      pan[k] = o[2] * 255;
      bas[k] = o[3] * 255;
    }
    if (j % 64 == 0) {
      $('go').textContent = 'Building the desert ' + Math.round((j / N) * 90) + '%';
      await tick();
    }
  }
  await settle();
  // Station on the calmest dry ground
  let best = 1e9;
  for (let n = 0; n < 4000; n++) {
    const i = (rnd() * N) | 0,
      j = (rnd() * N) | 0;
    let lo = 1e9,
      hi = -1e9,
      wet = 0;
    for (let a = 0; a < 12; a++) {
      const q = at(H, (i + cos((a / 6) * PI) * 20) | 0, (j + sin((a / 6) * PI) * 20) | 0),
        f = at(H, (i + cos((a / 6) * PI) * 70) | 0, (j + sin((a / 6) * PI) * 70) | 0);
      lo = min(lo, q);
      hi = max(hi, q);
      if (f < 0) wet = 1;
    }
    let rk = 0;
    for (let a = 0; a < 16; a++)
      for (const d of [90, 170, 250])
        rk += at(ROCK, (i + cos((a / 8) * PI) * d) | 0, (j + sin((a / 8) * PI) * d) | 0) > 0.1;
    const s = hi - lo + (lo < 3 ? 500 : 0) + (wet ? 0 : 25) + rk * 4;
    if (s < best) {
      best = s;
      station.x = i * CELL;
      station.z = j * CELL;
      station.y = (lo + hi) / 2;
    }
  }
  const si = station.x / CELL,
    sj = station.z / CELL;
  for (let b = -45; b <= 45; b++)
    for (let a = -45; a <= 45; a++) {
      const k = ((sj + b) & (N - 1)) * N + ((si + a) & (N - 1));
      H[k] = lerp(station.y, H[k], ss(100, 300, hypot(a, b) * CELL));
    }
  const far = (L, x, z, d) => L.every((m) => hypot(wrap(m.x - x), wrap(m.z - z)) > d);
  // Meridane needs a wide, rock-free floor; the dredges need open sand
  const flat = (R0, R1, x, z, y, k) => {
    const n = (R1 / CELL) | 0,
      ti = (x / CELL) | 0,
      tj = (z / CELL) | 0;
    for (let b = -n; b <= n; b++)
      for (let a = -n; a <= n; a++) {
        const i = ((tj + b) & (N - 1)) * N + ((ti + a) & (N - 1)),
          f = ss(R0, R1, hypot(a, b) * CELL);
        H[i] = lerp(lerp(H[i], y, k), H[i], f);
        ROCK[i] *= f;
      }
  };
  const site = (R, ok) => {
    let bs = 1e9,
      o = null;
    for (let n = 0; n < 7000; n++) {
      const x = rnd() * P,
        z = rnd() * P;
      if (!ok(x, z)) continue;
      let lo = 1e9,
        hi = -1e9,
        rk = 0,
        sm = 0;
      for (let a = 0; a < 27; a++) {
        const d = R * (0.35 + 0.325 * (a % 3)),
          X = x + cos(a * 0.7) * d,
          Z = z + sin(a * 0.7) * d,
          i = (floor(Z / CELL) & (N - 1)) * N + (floor(X / CELL) & (N - 1)),
          h = H[i];
        lo = min(lo, h);
        hi = max(hi, h);
        sm += h;
        rk += ROCK[i] > 0.05;
      }
      const c = hi - lo + rk * 30;
      if (c < bs) {
        bs = c;
        o = { x, z, y: sm / 27 };
      }
    }
    return o;
  };
  const sd0 = (x, z) => hypot(wrap(x - station.x), wrap(z - station.z));
  Object.assign(
    city,
    site(1000, (x, z) => sd0(x, z) > 2300 && sd0(x, z) < 4200),
  );
  city.x = Math.round(city.x / CELL) * CELL;
  city.z = Math.round(city.z / CELL) * CELL;
  flat(690, 1180, city.x, city.z, city.y, 1);
  for (let n = 0; n < 2; n++) {
    const f = site(520, (x, z) => {
      const c = hypot(wrap(x - city.x), wrap(z - city.z));
      return c > 1900 && c < (n ? 7000 : 3600) && sd0(x, z) > 1200 && far(fields, x, z, 3000);
    });
    if (f) {
      fields.push(f);
      flat(470, 800, f.x, f.z, f.y, 0.8);
    }
  }
  {
    const n = (1500 / CELL) | 0,
      ti = (city.x / CELL) | 0,
      tj = (city.z / CELL) | 0;
    for (let b = -n; b <= n; b++)
      for (let a = -n; a <= n; a++) {
        const x = a * CELL,
          z = b * CELL,
          R = hypot(x, z);
        if (R < 820 || R > 1480) continue;
        const i = ((tj + b) & (N - 1)) * N + ((ti + a) & (N - 1)),
          u = ((ti + a) & (N - 1)) / N,
          v = ((tj + b) & (N - 1)) / N,
          c = -(x * WIND.x + z * WIND.z) / (R * hypot(WIND.x, WIND.z));
        const e =
            ss(0.12, 0.5, c + pn(u, v, 64, 41) * 0.16) *
            ss(75, 170, min(abs(x), abs(z)) + pn(u, v, 128, 42) * 26),
          q0 = R + pn(u, v, 64, 43) * 62 + pn(u, v, 256, 44) * 20,
          f = ss(905, 960, q0) * ss(1420, 1130, q0) * e,
          hh = f * (92 + pn(u, v, 64, 45) * 42 + pn(u, v, 256, 46) * 13),
          st = 16,
          tr = (floor(hh / st) + ss(0.45, 0.95, (hh / st) % 1)) * st;
        if (hh > 1) {
          H[i] += lerp(hh, tr, 0.75);
          ROCK[i] = max(ROCK[i], ss(0.1, 0.3, f));
        }
      }
  }
  cityPlan();
  const nearBig = (x, z) => hypot(wrap(x - city.x), wrap(z - city.z)) < 1500 || !far(fields, x, z, 950);
  // Towns stand on level ground in the shelter of rock; glass groves stand out in the dunes
  const names = ['Karrun', 'Osmet', 'Vel Tessa', 'Ondry'];
  for (const lim of [45, 80, 140])
    for (let n = 0; n < 9000 && towns.length < 4; n++) {
      const x = rnd() * P,
        z = rnd() * P,
        h = hAt(x, z);
      if (
        h < 8 ||
        nearBig(x, z) ||
        at(ROCK, (x / CELL) | 0, (z / CELL) | 0) > 0.01 ||
        !far(towns, x, z, 3400) ||
        hypot(wrap(x - station.x), wrap(z - station.z)) < (towns.length ? 2600 : 1500) ||
        (!towns.length && hypot(wrap(x - station.x), wrap(z - station.z)) > 3600)
      )
        continue;
      let lo = 1e9,
        hi = -1e9,
        rk = 0;
      for (let a = 0; a < 10; a++) {
        const X = x + cos((a * PI) / 5) * 190,
          Z = z + sin((a * PI) / 5) * 190,
          q = hAt(X, Z);
        lo = min(lo, q);
        hi = max(hi, q);
        rk +=
          at(ROCK, ((x + cos((a * PI) / 5) * 520) / CELL) | 0, ((z + sin((a * PI) / 5) * 520) / CELL) | 0) >
          0.4;
        if (at(ROCK, (X / CELL) | 0, (Z / CELL) | 0) > 0.05 || q < 4) hi = 1e9;
      }
      if (hi - lo > lim || rk < 1) continue;
      towns.push({ x, z, y: (lo + hi) / 2, a: rnd() * 6, name: names[towns.length] });
    }
  for (const T of towns) {
    const ti = (T.x / CELL) | 0,
      tj = (T.z / CELL) | 0;
    for (let b = -46; b <= 46; b++)
      for (let a = -46; a <= 46; a++) {
        const k = ((tj + b) & (N - 1)) * N + ((ti + a) & (N - 1));
        H[k] = lerp(T.y, H[k], ss(165, 360, hypot(a, b) * CELL));
      }
  }
  slide(H, 1); // the levelled sites cut into dunes, so the sand slides once more
  for (let n = 0; n < 40000 && groves.length < 16; n++) {
    const x = rnd() * P,
      z = rnd() * P,
      h = hAt(x, z);
    if (
      h < 14 ||
      nearBig(x, z) ||
      at(ROCK, (x / CELL) | 0, (z / CELL) | 0) > 0 ||
      hypot(...slope(x, z)) > 0.4 ||
      !far(groves, x, z, 1500) ||
      !far(towns, x, z, 900) ||
      hypot(wrap(x - station.x), wrap(z - station.z)) < (groves.length ? 800 : 600)
    )
      continue;
    groves.push({ x, z, name: 'Glass grove' });
  }
  // Rock arches stand on sand near the mesas
  for (let n = 0; n < 30000 && arches.length < 7; n++) {
    const x = rnd() * P,
      z = rnd() * P,
      h = hAt(x, z),
      r = at(ROCK, (x / CELL) | 0, (z / CELL) | 0);
    if (
      h < 4 ||
      r > 0.02 ||
      nearBig(x, z) ||
      !far(towns, x, z, 700) ||
      !far(arches, x, z, 2600) ||
      hypot(wrap(x - station.x), wrap(z - station.z)) < 700
    )
      continue;
    let near = 0;
    for (let a = 0; a < 8; a++)
      near +=
        at(ROCK, ((x + cos((a * PI) / 4) * 380) / CELL) | 0, ((z + sin((a * PI) / 4) * 380) / CELL) | 0) >
        0.5;
    if (near < 1 || near > 4) continue;
    arches.push({ x, z, a: rnd() * PI, s: 0.85 + rnd() * 0.6 });
  }
  for (const A of arches) {
    const c = cos(A.a),
      s = sin(A.a);
    A.y = min(hAt(A.x + c * 78 * A.s, A.z - s * 78 * A.s), hAt(A.x - c * 78 * A.s, A.z + s * 78 * A.s)) - 8;
  }
  // Masts: two of each kind of place
  const kinds = [
    ['Salt pan', (h, r, g) => h > 1 && h < 7 && g < 0.25],
    [
      'Canyon floor',
      (h, r, g, x, z) =>
        r < 0.05 &&
        h > 4 &&
        [0, 1, 2, 3].filter((a) => {
          for (let d = 10; d < 32; d += 4)
            if (
              at(ROCK, (x / CELL + cos((a * PI) / 2) * d) | 0, (z / CELL + sin((a * PI) / 2) * d) | 0) > 0.6
            )
              return 1;
        }).length >= 2,
    ],
    ['High mesa', (h, r, g) => r > 0.98 && h > 225 && g < 0.4],
    ['Great crest', (h, r) => r == 0 && h > 125],
  ];
  kinds.forEach(([nm, ok]) => {
    let c = 0;
    for (let n = 0; n < 60000 && c < 2; n++) {
      const x = rnd() * P,
        z = rnd() * P,
        h = hAt(x, z);
      if (!far(masts, x, z, 2300) || nearBig(x, z) || !far(arches, x, z, 250)) continue;
      const g = hypot(...slope(x, z));
      if (ok(h, at(ROCK, (x / CELL) | 0, (z / CELL) | 0), g, x, z)) {
        masts.push({ x, z, y: h, name: nm + (c ? ' south' : ' north'), found: false });
        c++;
      }
    }
  });
  groundData(pan, bas);
  CAST.set(H);
  for (const b of plan) {
    const n = ((b.w * 0.72) / CELL) | 0;
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        const k =
          ((((city.z + b.z) / CELL + j) | 0) & (N - 1)) * N + ((((city.x + b.x) / CELL + i) | 0) & (N - 1));
        CAST[k] = max(CAST[k], city.y + b.h);
      }
  }
  for (let a = 0; a < 720; a++) {
    const x = cos((a * PI) / 360) * 600,
      z = sin((a * PI) / 360) * 600;
    if (min(abs(x), abs(z)) < 66) continue;
    const k = (((city.z + z) / CELL + 0.5) & (N - 1)) * N + (((city.x + x) / CELL + 0.5) & (N - 1));
    CAST[k] = max(CAST[k], city.y + 50);
  }
  for (const A of arches) {
    const c = cos(A.a),
      s = sin(A.a);
    for (let t = -1; t <= 1; t += 0.02)
      for (let w = -1; w <= 1; w++) {
        const X = A.x + c * t * 78 * A.s + s * w * 9 * A.s,
          Z = A.z - s * t * 78 * A.s + c * w * 9 * A.s,
          k = (floor(Z / CELL) & (N - 1)) * N + (floor(X / CELL) & (N - 1));
        CAST[k] = max(CAST[k], A.y + (14 + 102 * sqrt(max(0, 1 - t * t))) * A.s);
      }
  }
}
/* Sand drifts behind rock, then every sand slope slides back to its angle of rest (32 degrees) */
const LEE = new Float32Array(N * N);
async function settle() {
  const W = hypot(WIND.x, WIND.z),
    up = { x: -WIND.x / W, y: 0.2, z: -WIND.z / W },
    a = new Float32Array(N * N),
    b = new Float32Array(N * N),
    c = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) a[k] = ROCK[k] > 0.3 ? H[k] : -500;
  for (const _ of sweep(a, b, up));
  for (let k = 0; k < N * N; k++) {
    LEE[k] = min(1, max(0, (b[k] - H[k]) / 45));
    if (ROCK[k] < 0.02 && b[k] > H[k]) H[k] += min(26, (b[k] - H[k]) * 0.2);
  }
  await tick();
  a.set(H);
  b.set(H);
  slide(a, 1);
  await tick();
  slide(b, -1);
  await tick();
  for (let k = 0; k < N * N; k++) if (ROCK[k] <= 0.02) H[k] = (a[k] + b[k]) / 2;
}
function slide(A, s) {
  const lim = CELL * 0.605,
    dia = lim * Math.SQRT2;
  {
    // s = 1: cut what is too high. s = -1: fill what is too low
    for (const f of [1, -1])
      for (let j0 = -40; j0 < N; j0++)
        for (let i0 = -8; i0 < N; i0++) {
          const j = f * j0,
            i = f * i0,
            k = (j & (N - 1)) * N + (i & (N - 1));
          if (ROCK[k] > 0.02) continue;
          const up = ((j - f) & (N - 1)) * N;
          let v = A[k] * s;
          for (const [q, l] of [
            [(j & (N - 1)) * N + ((i - f) & (N - 1)), lim],
            [up + (i & (N - 1)), lim],
            [up + ((i - 1) & (N - 1)), dia],
            [up + ((i + 1) & (N - 1)), dia],
          ])
            if (ROCK[q] <= 0.02 && A[q] * s + l < v) v = A[q] * s + l;
          A[k] = v * s;
        }
  }
}
/* Bakes what the ground is made of. Fulgur lies in low, open sand, and most of it at the dredge fields */
function groundData(pan, bas) {
  for (let j = 0; j < GN; j++)
    for (let i = 0; i < GN; i++) {
      const u = i / GN,
        v = j / GN,
        k = j * 2 * N + i * 2,
        o = (j * GN + i) * 4,
        x = u * P,
        z = v * P;
      const n =
        pn(u, v, 8, 70) * 0.9 + pn(u, v, 32, 71) * 0.5 + pn(u, v, 128, 72) * 0.34 + pn(u, v, 256, 73) * 0.2;
      let e = 0;
      for (const f of fields)
        e = max(e, ss(560, 240, hypot(wrap(x - f.x), wrap(z - f.z)) + pn(u, v, 32, 74) * 150));
      const sl =
        hypot(
          at(H, i * 2 + 2, j * 2) - at(H, i * 2 - 2, j * 2),
          at(H, i * 2, j * 2 + 2) - at(H, i * 2, j * 2 - 2),
        ) /
        (4 * CELL);
      GD[o] =
        255 *
        max(ss(0.3, 0.72, n) * 0.6, e * ss(-0.32, 0.38, n + 0.42 * e)) *
        (1 - min(1, ROCK[k] * 5)) *
        ss(0.34 + 0.2 * e, 0.12 + 0.2 * e, sl);
      GD[o + 1] = pan[k] * (1 - e);
      GD[o + 2] = bas[k];
      GD[o + 3] = LEE[k] * 255;
    }
}
export function sweepShadows(sun) {
  for (const _ of sweep(CAST, SH, sun));
  shadowData(shTex.image.data, 1);
  shTex.needsUpdate = true;
  U.uDm.value = 1;
}
/* old = 1: a jump in time. Else the last shadows stay in the red channel, and the new ones fade in */
function shadowData(o, both, k0 = 0, k1 = N * N, old) {
  for (let k = k0; k < k1; k++) {
    const v = clamp((SH[k] - H[k]) * 5, 0, 255);
    o[k * 2 + 1] = v;
    o[k * 2] = both ? v : old[k * 2 + 1];
  }
}
/* The same work in small slices, for a sun that moves all day */
let job = null,
  spare = null;
export function shadowJob(sun) {
  if (job || U.uDm.value < 1) return false;
  spare = spare || new Uint8Array(N * N * 2);
  const s = { x: sun.x, y: sun.y, z: sun.z };
  job = (function* () {
    yield* sweep(CAST, SH, s);
    for (let j = 0; j < N; j += 32) {
      shadowData(spare, 0, j * N, (j + 32) * N, shTex.image.data);
      yield;
    }
  })();
  return true;
}
export const shadowStop = () => (job = null);
export function shadowTick(dt, ms) {
  U.uDm.value = min(1, U.uDm.value + dt / 2);
  if (!job) return;
  const t = performance.now();
  while (performance.now() - t < ms)
    if (job.next().done) {
      job = null;
      const o = shTex.image.data;
      shTex.image.data = spare;
      spare = o;
      shTex.needsUpdate = true;
      U.uDm.value = 0;
      return;
    }
}
function* sweep(CAST, SH, sun) {
  // propagate shadow height away from the sun
  const sx = sun.x,
    sz = sun.z,
    xm = abs(sx) >= abs(sz),
    mj = xm ? sx : sz,
    mn = xm ? sz : sx,
    st = mj > 0 ? 1 : -1,
    d = mn / abs(mj),
    hl = hypot(sx, sz),
    drop = (CELL * sqrt(1 + d * d) * sun.y) / hl;
  const I = (a, b) => (xm ? (b & (N - 1)) * N + (a & (N - 1)) : (a & (N - 1)) * N + (b & (N - 1))),
    di = floor(d),
    f = d - di;
  SH.set(CAST);
  for (let n = 1; n <= N * 1.5; n++) {
    const a = (st > 0 ? N - 1 - n : n) & (N - 1),
      p = a + st;
    for (let b = 0; b < N; b++) {
      const s = SH[I(p, b + di)] * (1 - f) + SH[I(p, b + di + 1)] * f - drop,
        k = I(a, b);
      SH[k] = max(CAST[k], s);
    }
    if (n % 16 == 0) yield;
  }
}
