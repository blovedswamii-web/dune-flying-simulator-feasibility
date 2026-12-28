/* How a harrow lives: it swims through the sand on a real path, listens, and decides a few times each second.
   No drawing and no sound here. Lengths in metres, times in seconds */
import { PI, abs, clamp, cos, exp, floor, hypot, lerp, max, min, sin, ss } from '../../core/util.js';
import { P, hBase, oreAt, wrap } from '../terrain.js';
import { CFG, HALF_H, HALF_W, KINDS, LEN, MOVE, SAND, SENSE } from './config.js';
import { ahead, clearAt, plan } from './habitat.js';
import { heard, loudest, sources } from './tremor.js';
import { pits } from './shift.js';

export const STATES = {
  dormant: 'Dormant',
  roaming: 'Roaming',
  detecting: 'Listening',
  investigating: 'Investigating',
  approaching: 'Approaching',
  surfacing: 'Surfacing',
  feeding: 'Feeding',
  submerging: 'Submerging',
  recovering: 'Resting',
  retreating: 'Retreating',
};
const STEP = 4; // the path keeps one point for each 4 m
let ids = 0;
export const countFrom = (n) => (ids = n);
export function makeHarrow(kind, x, z, seed, size = 1, len = 0) {
  let r = (seed * 48271) % 2147483647 || 1;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647,
    c = KINDS[kind];
  for (let i = 0; i < 4; i++) rand();
  const L = len || lerp(...c.L, rand()) * size,
    k = L / LEN,
    n = Math.ceil(L / STEP) + 80; // a ring: the path never grows
  const h = {
    id: ++ids,
    seed: seed % 997,
    kind,
    rand,
    L,
    k,
    W: HALF_W * k,
    Hh: HALF_H * k,
    x,
    z, // free coordinates: they do not jump at the edge of the world
    g: hBase(x, z),
    y: 0,
    yaw: rand() * 2 * PI,
    w: 0,
    v: c.v * 0.6,
    vWant: c.v * 0.6,
    dep: c.roam,
    depWant: c.roam,
    dd: 0,
    pitch: 0,
    dist: 0,
    phase: rand() * 6,
    st: 'roaming',
    t: 0,
    age: 0,
    home: { x, z },
    way: null,
    tgt: null, // last known place of the sound: {x, z, id, seen}
    sure: 0,
    rest: 0,
    bask: 60 + rand() * 200, // seconds to the next look at the surface
    br: null, // rise through the surface
    prey: null,
    n,
    X: new Float64Array(n),
    Y: new Float64Array(n),
    Z: new Float64Array(n),
    i: 0,
    part: 0,
    ai: rand() * 0.2,
    eaten: 0,
    ridge: Array.from({ length: 34 }, () => ({ x: 0, z: 0, a: 0, b: 0, o: 0, w: 1, s: 0, dip: 0 })),
  };
  layPath(h);
  return h;
}
/* A straight path behind it, as if it had always come from there */
export function layPath(h) {
  h.y = h.g - h.dep;
  const fx = -sin(h.yaw),
    fz = -cos(h.yaw);
  for (let j = 0; j < h.n; j++) {
    const s = j * STEP,
      q = (h.n - j) % h.n;
    h.X[q] = h.x - fx * s;
    h.Z[q] = h.z - fz * s;
    h.Y[q] = h.y;
  }
  h.i = 0;
  h.part = 0;
}
/* The point of the path at distance s behind the nose */
export function along(h, s, o) {
  const at = (j) => (h.i - j + h.n * 2) % h.n;
  let u = (s - h.part) / STEP;
  if (u < 0) {
    const f = h.part > 0 ? s / h.part : 0,
      a = at(0);
    o.x = lerp(h.x, h.X[a], f);
    o.y = lerp(h.y, h.Y[a], f);
    o.z = lerp(h.z, h.Z[a], f);
    return o;
  }
  u = min(u, h.n - 2);
  const j = floor(u),
    f = u - j,
    a = at(j),
    b = at(j + 1);
  o.x = lerp(h.X[a], h.X[b], f);
  o.y = lerp(h.Y[a], h.Y[b], f);
  o.z = lerp(h.Z[a], h.Z[b], f);
  return o;
}
/* Half width and height of the body at t = 0 (nose) to 1 (tail) */
const KEY = [0, 0.06, 0.16, 0.35, 0.6, 0.8, 0.93, 1],
  WID = [40, 50, 52, 47, 33, 18, 9, 6],
  TOP = [13, 18, 22, 20, 14, 8, 4.5, 3];
const key = (A, t) => {
  let i = 1;
  while (i < 7 && KEY[i] < t) i++;
  return lerp(A[i - 1], A[i], ss(0, 1, (t - KEY[i - 1]) / (KEY[i] - KEY[i - 1])));
};
export const wide = (t) => key(WID, t),
  high = (t) => key(TOP, t);

export const turnR = (h) => h.W * MOVE.turn;
const wrapA = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const bearing = (h, x, z) => wrapA(Math.atan2(-wrap(x - h.x), -wrap(z - h.z)) - h.yaw);
export const away = (h, o) => hypot(wrap(o.x - h.x), wrap(o.z - h.z));

/* ---- physics: 60 steps each second near the player ---- */
export function moveHarrow(h, dt) {
  const c = KINDS[h.kind],
    big = Math.sqrt(1 / max(h.k, 0.4));
  h.v += clamp(h.vWant * CFG.speed - h.v, -MOVE.brake * big * dt, MOVE.acc * big * dt);
  const wm = h.v / turnR(h),
    sway = 0.1 * wm * sin(h.dist / (h.L * 0.32)) * (h.br ? 0 : 1);
  h.w += clamp(clamp((h.turn || 0) * 0.12, -wm, wm) + sway - h.w, -wm * 0.45 * dt, wm * 0.45 * dt);
  h.yaw += h.w * dt;
  const fx = -sin(h.yaw),
    fz = -cos(h.yaw);
  // it follows the broad shape of the land, not each dune
  if ((h.gT = (h.gT || 0) - h.v * dt) < 0) {
    h.gT = 12;
    const r = h.W * 1.6;
    h.gw =
      (hBase(h.x, h.z) * 2 +
        hBase(h.x + r, h.z) +
        hBase(h.x - r, h.z) +
        hBase(h.x, h.z + r) +
        hBase(h.x, h.z - r)) /
      6;
    // valleys ahead: it goes deeper before its back would be free
    let low = 1e9;
    for (const q of [0, 0.7, 1.6, 2.8, 4.2]) low = min(low, hBase(h.x + fx * h.W * q, h.z + fz * h.W * q));
    h.low = low - h.Hh - 5 * h.k;
  }
  h.g = lerp(h.g, h.gw, 1 - exp((-dt * h.v) / (h.W * 1.2)));
  const y0 = h.y;
  // the mouth opens before the head is through the sand, widest in the middle of the pass
  const wantO = h.br
    ? ss(0.16, 0.36, h.br.q || 0) * (1 - ss(0.55, 0.72, h.br.q || 0)) * (h.br.feed ? 1 : 0.6)
    : 0;
  h.open = (h.open || 0) + clamp(wantO - (h.open || 0), -0.12 * dt, 0.2 * dt);
  if (h.br) {
    const b = h.br,
      q = clamp((h.dist - b.s) / b.L);
    h.y = h.g + lerp(-(q < 0.5 ? b.d0 : b.d1), b.top, (1 - cos(2 * PI * q)) / 2);
    b.q = q;
    if (q >= 1) {
      h.br = null;
      h.dep = b.d1;
      h.dd = 0;
    }
  } else {
    const goal = clamp(
      (max(CFG.cover ? CFG.cover + h.Hh : h.depWant * CFG.depth, h.g - h.low) - h.dep) * 0.2,
      -h.v * 0.2,
      h.v * 0.2,
    );
    h.dd += clamp(goal - h.dd, -0.4 * dt, 0.4 * dt);
    h.dep += h.dd * dt;
    h.y = h.g - h.dep + 2.4 * h.k * sin(h.dist / (h.L * 0.45));
  }
  // speed is measured along the path, so a climb costs ground
  const vy = (h.y - y0) / max(dt, 1e-4),
    flat = Math.sqrt(max(h.v * h.v - vy * vy, h.v * h.v * 0.35)),
    X = h.x,
    Z = h.z;
  h.pitch = Math.atan2(vy, flat);
  h.x += fx * flat * dt;
  h.z += fz * flat * dt;
  let step = hypot(h.x - X, h.y - y0, h.z - Z);
  h.dist += step;
  h.phase += dt * (0.5 + 0.9 * (h.v / c.vm)) * big;
  h.part += step;
  while (h.part >= STEP) {
    h.part -= STEP;
    h.i = (h.i + 1) % h.n;
    const f = clamp(1 - h.part / max(step, 1e-6));
    h.X[h.i] = lerp(X, h.x, f);
    h.Y[h.i] = lerp(y0, h.y, f);
    h.Z[h.i] = lerp(Z, h.z, f);
  }
}

/* What the animal does to the ground above it */
const o0 = { x: 0, y: 0, z: 0 },
  thin = (c, k) => 1 - ss(SAND.near, SAND.deep, c / k);
export const LAG = 1 / 20; // the ground is drawn one field step late, so the body is too
export function readRidge(h) {
  const n = h.ridge.length,
    lead = 4,
    push = SAND.lift * h.k * (0.25 + 0.75 * ss(0, 15, h.v)) * CFG.shift,
    cx = cos(h.yaw),
    cz = -sin(h.yaw),
    slow = (h.dipI = ((h.dipI || 0) + 1) % 4);
  for (let i = 0; i < n; i++) {
    const q = h.ridge[i],
      w = h.k * 52,
      s = i < lead ? (-(lead - i) / lead) * 2.7 * w : ((i - lead) / (n - 1 - lead)) * h.L,
      t = clamp(s / h.L);
    // in front of the head the pressure runs along its heading
    along(h, max(s, 0), o0);
    if (s < 0) {
      o0.x += sin(h.yaw) * s;
      o0.z += cos(h.yaw) * s;
    }
    const top = o0.y + high(t) * h.k,
      over = (i % 2 ? h.over : (h.over = hBase(o0.x, o0.z))) - top; // sand above the back
    q.x = o0.x;
    q.z = o0.z;
    q.s = s;
    q.w = h.k * (wide(t) * 0.62 + 20);
    q.a =
      push *
      thin(over, h.k) *
      (0.6 + 0.4 * (wide(t) / HALF_W)) *
      (0.92 + 0.12 * sin((h.dist - s) * 0.019 + h.seed));
    q.o = s < -0.4 * w ? 0 : ss(5 * h.k, -9 * h.k, over);
    q.over = over;
    // the trench depends on how near the thick part of the body was when it passed here
    q.b = min(push * thin(h.over - o0.y - h.Hh, h.k) * SAND.trench, SAND.trenchMax * h.k);
    if (i % 4 == slow) {
      const nx = cx,
        nz = cz;
      q.dip = (hBase(o0.x + nx * w, o0.z + nz * w) - hBase(o0.x - nx * w, o0.z - nz * w)) / (2 * w);
    }
  }
}
/* Writes the wake into the log, one point for each 16 m of the tail */
export function trailOf(h, leave) {
  const st = 16 * max(h.k, 0.6);
  if (h.dist - (h.left ?? -1e9) < st) return;
  h.left = h.dist;
  along(h, h.L * 0.95, o0);
  const g = hBase(o0.x, o0.z),
    push = SAND.lift * h.k * (0.25 + 0.75 * ss(0, 15, h.v)) * CFG.shift,
    b = min(push * thin(g - o0.y - h.Hh, h.k) * SAND.trench, SAND.trenchMax * h.k);
  leave(h.id, o0.x, o0.z, h.k * (wide(0.95) * 0.62 + 20) * 1.15, b);
}

/* ---- decisions: 5 each second ---- */
export function think(h, dt, say) {
  const c = KINDS[h.kind],
    go = (s) => {
      if (h.st != s) {
        h.st = s;
        h.t = 0;
      }
    };
  h.t += dt;
  h.age += dt;
  h.rest = max(0, h.rest - dt);
  h.bask -= dt;
  // listening: confidence grows slowly and only with a steady rhythm
  let L = h.rest > 0 || h.br ? null : loudest(h.x, h.z, SENSE.far);
  h.hears = L;
  // it changes to another source only when that one stays stronger for some seconds
  if (L && h.tgt && L.s.id != h.tgt.id && sources.has(h.tgt.id)) {
    h.cand = h.cand?.id == L.s.id ? h.cand : { id: L.s.id, t: 0 };
    h.cand.t += dt;
    if (h.cand.t < SENSE.hold) L = heard(sources.get(h.tgt.id), h.x, h.z);
  } else h.cand = null;
  const come = /investigating|approaching/.test(h.st),
    need = come ? SENSE.off : SENSE.hear;
  if (L && L.q > need) {
    const top = come || L.q > SENSE.on ? 1 : 0.5; // a faint beat makes it curious, no more
    if (h.sure < top) h.sure = min(top, h.sure + L.q * SENSE.gain * dt);
    if (h.sure > 0.25) {
      // the direction is right long before the distance is
      const e = (1 - h.sure) * 420;
      h.off = h.off || { a: h.rand() * 6.3 };
      h.tgt = {
        x: L.s.x + cos(h.off.a) * e,
        z: L.s.z + sin(h.off.a) * e,
        id: L.s.id,
        seen: h.age,
        thing: L.s.thing,
      };
    }
  } else h.sure = max(h.tgt && h.age - h.tgt.seen < 45 ? 0.3 : 0, h.sure - SENSE.forget * dt);

  const D = h.tgt ? away(h, h.tgt) : 1e9;
  if (h.st == 'dormant') {
    h.vWant = 0.4;
    h.depWant = c.roam * 1.3;
    if (h.t > 90 || h.sure > 0.3) go('roaming');
  } else if (h.st == 'roaming') {
    h.vWant = c.v;
    h.depWant = c.roam;
    if (!h.way || away(h, h.way) < turnR(h) * 1.2) h.way = roam(h);
    if (h.sure > 0.3) go('detecting');
    else if (h.bask < 60) h.depWant = lerp(c.roam, 33 * h.k, ss(60, 20, h.bask));
    if (h.bask < 0) {
      h.bask = 160 + h.rand() * 260;
      if (clearAt(h.x, h.z) > h.L * 0.9 && h.dep < 60 * h.k)
        rise(h, h.rand() < 0.2 ? 40 : 2 + h.rand() * 8, 0); // mostly some plates, seldom more
      else if (h.rand() < 0.12) go('dormant');
    }
  } else if (h.st == 'detecting') {
    h.vWant = c.v * 0.7; // it slows down to listen
    h.depWant = c.roam * 0.9;
    h.way = h.tgt || h.way;
    if (h.sure > 0.55) go('investigating');
    else if (h.sure < 0.12) (go('roaming'), (h.tgt = null));
  } else if (h.st == 'investigating') {
    h.vWant = c.v * 1.05;
    h.depWant = c.roam * 0.75;
    h.way = h.tgt;
    if (!h.tgt || h.sure < 0.05) go('retreating');
    else if (D < 1500 * max(h.k, 0.6) && h.sure > 0.6) go('approaching');
    else if (D < 250 && h.age - h.tgt.seen > 20) go('retreating');
  } else if (h.st == 'approaching') approach(h, c, D, go, say);
  else if (h.st == 'surfacing' || h.st == 'feeding' || h.st == 'submerging') {
    h.turn = 0;
    const b = h.br;
    if (!b) {
      const fed = h.prey;
      h.prey = null;
      h.tgt = null;
      h.sure = 0;
      h.off = null;
      h.rest = fed ? SENSE.rest : 70;
      return go('recovering');
    }
    h.vWant = b.feed ? (b.q > 0.3 && b.q < 0.62 ? c.v * 0.85 : c.v * 1.3) : c.v * 1.25;
    if (b.q > 0.62) go('submerging');
    else if (b.q > 0.36 && b.feed) go('feeding');
    return;
  } else if (h.st == 'recovering') {
    h.vWant = c.v * 0.8;
    h.depWant = c.roam * 1.15;
    if (!h.way || away(h, h.way) < turnR(h) * 1.2) h.way = roam(h);
    if (h.rest <= 0) go('roaming');
  } else if (h.st == 'retreating') {
    h.vWant = c.v;
    h.depWant = c.roam;
    h.way = h.home;
    h.tgt = null;
    h.off = null;
    h.prey = null;
    h.sure = min(h.sure, 0.1);
    if (h.t > 40) {
      h.rest = max(h.rest, 60);
      go('roaming');
    }
  }
  steer(h);
}
function approach(h, c, D, go, say) {
  const s = h.tgt && sources.get(h.tgt.id),
    near = turnR(h) * 1.5;
  if (!h.tgt) return go('retreating');
  if (s && h.sure > 0.8) Object.assign(h.tgt, { x: s.x, z: s.z, seen: h.age });
  const p = h.tgt.thing, // it knows the machine by its own weight on the sand
    err = abs(bearing(h, h.tgt.x, h.tgt.z)),
    R = 310 * h.k;
  h.vWant = lerp(c.vm * 0.9, c.v * 1.2, ss(1.8 * R, R, D)) * ss(2.2, 0.8, err * 0.6);
  h.depWant = lerp(43, 30, ss(1400, 700, D)) * h.k;
  // too near to turn onto it: swim out first, then come round again
  if (D < near && err > 0.75) h.out = 1;
  if (D > near * 1.35) h.out = 0;
  h.way = h.out ? { x: h.x - sin(h.yaw) * 900, z: h.z - cos(h.yaw) * 900 } : h.tgt;
  if (!h.out && p?.founder !== undefined && D < R * 2.6) {
    // it ploughs past the machine, on the side that is already nearer
    const e = bearing(h, h.tgt.x, h.tgt.z);
    h.side = h.prey ? h.side : e > 0 ? 1 : -1;
    const a = h.yaw + e - (h.side * PI) / 2,
      q = 62 + h.W;
    h.way = { x: h.tgt.x - sin(a) * q, z: h.tgt.z - cos(a) * q };
  }
  const food =
    p?.founder !== undefined &&
    h.kind != 'young' &&
    !(p.air > 0.8) &&
    p.st != 'gone' &&
    p.st != 'lift' &&
    !(p.hung && p.held > 0.25) &&
    clearAt(p.x, p.z) > 0;
  if (food && !p.founder && D < R * 1.35 && err < 0.75) {
    // the beat of its fins turns the sand under the machine into a liquid
    p.founder = { h, t: 0, q: 0 };
    h.prey = p;
    pits.push({ id: 'd' + h.id, x: p.x, z: p.z, r: max(82, 74 * h.k), d: 0, want: 11 * h.k, h, t: 0 });
    say?.(p);
  }
  if (h.prey && !food) {
    h.prey = null; // the Drover was faster
    h.rest = 100;
    return go('retreating');
  }
  if (h.prey && D < R * 1.03 && err < 0.85) return rise(h, 15, h.prey);
  if (D < R * 0.8 && !h.prey) {
    if (food) return;
    // nothing to eat: it passes below, and looks out farther on
    if (D < 130 * h.k || (s && D < R * 0.5)) {
      h.bask = 25;
      h.rest = 100;
      go('retreating');
    }
  }
  if (h.age - h.tgt.seen > 50 && D < R) go('retreating');
}
/* One pass through the surface: down, up, down. top = height of the spine above the ground */
export function rise(h, top, prey) {
  h.br = { s: h.dist, L: 620 * h.k, d0: h.dep, d1: 70 * h.k, top: top * h.k, q: 0, feed: !!prey };
  h.st = 'surfacing';
  h.t = 0;
}
/* A new place to go: deep sand, and rather where there is glass to eat */
function roam(h) {
  let b = null,
    q = -1,
    n = 0;
  for (let i = 0; i < 60 && n < 5; i++) {
    const a = h.rand() * 2 * PI,
      R = 1500 + h.rand() * 3600,
      x = h.home.x + cos(a) * R,
      z = h.home.z + sin(a) * R;
    if (clearAt(x, z) < h.W * 2.5 + 150) continue;
    n++;
    const o = oreAt(x, z) + h.rand() * 0.5;
    if (o > q) {
      q = o;
      b = { x, z };
    }
  }
  return b || h.home;
}
/* Is the straight line to a place free? */
function open(h, o, need) {
  const dx = wrap(o.x - h.x),
    dz = wrap(o.z - h.z),
    n = Math.ceil(hypot(dx, dz) / 110);
  for (let i = 1; i < n; i++) if (clearAt(h.x + (dx * i) / n, h.z + (dz * i) / n) < need) return false;
  return true;
}
/* Looks along eleven headings and takes the one that is free and nearest to the goal */
const FEEL = [0, 0.3, -0.3, 0.65, -0.65, 1.05, -1.05, 1.6, -1.6, 2.3, -2.3];
function steer(h) {
  const need = h.W * 1.1 + 40,
    R = turnR(h);
  let to = h.way;
  // around rock it follows a planned way; in the open it goes straight
  if (to && !h.out && away(h, to) > R * 1.6 && away(h, to) < 8600 && !open(h, to, need)) {
    h.plan = plan(to, need, h.plan);
    to = ahead(h.plan, h.x, h.z, R * 1.5) || to;
  }
  const goal = to ? bearing(h, to.x, to.z) : 0;
  let best = 1e9,
    b = 0;
  for (const f of FEEL) {
    let cost = abs(wrapA(goal - f)) + 0.15 * abs(f - (h.feel || 0));
    for (const d of [0.5, 1, 1.7, 2.6, 3.6]) {
      // it cannot turn at once, so the first metres lie on an arc
      const a = h.yaw + f * min(1, d * 0.7),
        q = clearAt(h.x - sin(a) * R * d, h.z - cos(a) * R * d);
      if (q < need) cost += (3.2 / d) * (1 - q / need) + 1 / d;
    }
    if (cost < best) {
      best = cost;
      b = f;
    }
  }
  h.feel = b;
  h.turn = abs(b - goal) < 0.35 && best < 1.2 ? goal : b;
}
/* Home places: deep sand, far from each other and from the dredge fields */
export function findHome(rand, others, far, W) {
  let b = null,
    q = -1;
  for (let i = 0; i < 1500; i++) {
    const x = rand() * P,
      z = rand() * P,
      c = clearAt(x, z);
    if (c < W * 4 + 200) continue;
    const d = (o) => hypot(wrap(o.x - x), wrap(o.z - z));
    if (far.some((o) => d(o) < 7000)) continue;
    const s = min(...others.map((o) => d(o.home)), 9000) + min(c, 1500);
    if (s > q) {
      q = s;
      b = { x, z };
    }
  }
  return b;
}
