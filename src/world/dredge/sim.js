/* How a dredge works: it finds glass, digs, washes, stores, and calls a Drover when its bins are full.
   No drawing here. All times are in seconds, lengths in metres */
import { PI, abs, clamp, cos, exp, hypot, lerp, min, sin, ss } from '../../core/util.js';
import { ST } from '../../core/state.js';
import { N, fields, hAt, hBase, oreAt, wrap } from '../terrain.js';
import { CR, DRUM, FRAMES } from './model.js';
import { band, shape, taken } from './marks.js';

export const SPEED = { transit: 2.2, extract: 0.7, strained: 0.3 }, // 8, 2.5 and 1.1 km/h
  FULL = 1800, // tonnes of glass in four bins
  CUT = 1.1; // depth of the trench
export const NAMES = {
  dormant: 'Dormant',
  startup: 'Starting',
  transit: 'Moving to new ground',
  extract: 'Digging',
  overload: 'Overloaded',
  shutdown: 'Shutting down',
  lift: 'On the cables',
  founder: 'Sinking',
  gone: 'Wreck',
};
const cut = new Set(); // terrain cells that are already dug
let seed = 5;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function makeDredge(i) {
  const f = fields[i],
    a = i * 2.1 + 0.6;
  const d = {
    i,
    f,
    st: 'extract',
    t: 0,
    x: f.x + cos(a) * 230,
    z: f.z + sin(a) * 230,
    y: 0,
    yaw: 0,
    pi: 0,
    ro: 0,
    v: 0,
    w: 0,
    p: 0, // distance travelled
    // 0-1 levels. Each system runs up and down at its own rate
    pow: 1,
    drum: 1,
    belt: 1,
    wash: 1,
    intake: 1,
    warn: 0,
    heat: 0.8,
    load: 0,
    feed: 0, // sand on the belts
    waste: 0,
    store: FULL * (i ? 0.72 : 0.3),
    rate: 0,
    ore: 0,
    da: 0,
    ba: 0,
    fa: 0,
    air: 0, // height that the lift frame holds the machine above the ground
    sag: 0,
    fr: FRAMES.map(() => ({ y: 0, a: 0, b: 0, s: [0, 0] })),
    seg: [0, 0, 0, 0].map(() => ({ y: 0 })),
    go: null,
    mark: 0,
    dig: 0,
    drover: null, // the Drover that works for it
    hung: null, // a free body on the cables
    held: 0, // share of the weight on the cables
    cover: 0, // socket covers: 1 = open
    shed: 0, // sand that still falls off it
    trip: '', // where the next lift goes: field or yard
    yard: 0,
    left: 0, // the crew is gone
    hold: 0,
    founder: null, // {h, t}: a harrow has made the sand below it liquid
    bury: 0, // depth below the surface of the sand
    tipA: 0,
    tipB: 0,
    alarm: 0, // it hears a harrow: the drums stop
    wary: 0, // seconds to wait after the other dredge was lost
  };
  d.yaw = Math.atan2(-(f.x - d.x), -(f.z - d.z)) + 0.9;
  d.go = aim(d);
  return d;
}
const left = (d, x, z) => oreAt(x, z) * (1 - taken(d.i, x, z));
/* Survey: the best ground that is near, ahead, and not dug yet */
function aim(d, wide) {
  let best = -1e9,
    o = null;
  for (let n = 0; n < 46; n++) {
    const a = rand() * 2 * PI,
      R = Math.sqrt(rand()) * 340,
      x = d.f.x + cos(a) * R,
      z = d.f.z + sin(a) * R,
      dx = wrap(x - d.x),
      dz = wrap(z - d.z),
      D = hypot(dx, dz);
    if (D < 130) continue;
    let q = 0;
    for (let k = 1; k <= 8; k++) q += left(d, d.x + (dx * k) / 8, d.z + (dz * k) / 8);
    const turn = abs(turnTo(d, dx, dz)),
      s = q * 1.2 - turn * (wide ? 0.5 : 1.5) - abs(D - 260) / 300 + rand() * 0.3;
    if (s > best) {
      best = s;
      o = { x, z, q: q / 8 };
    }
  }
  return o;
}
const turnTo = (d, dx, dz) => {
  let a = Math.atan2(-dx, -dz) - d.yaw;
  return a - 2 * PI * Math.round(a / (2 * PI));
};
export const local = (d, lx, lz) => [
  d.x + cos(d.yaw) * lx + sin(d.yaw) * lz,
  d.z - sin(d.yaw) * lx + cos(d.yaw) * lz,
];
const to = (d, k, goal, up, down, dt) => (d[k] += clamp(goal - d[k], (-dt / down) * 1, dt / up));
function set(d, s) {
  d.st = s;
  d.t = 0;
}
/* The player's order: stop, or start again */
export function order(d) {
  if (d.founder) return 'The dredge does not answer';
  if (d.hung || d.st == 'lift') return 'The Drover has it';
  if (d.left) return 'No crew on the dredge';
  if (d.st == 'dormant' || d.st == 'shutdown') {
    d.hold = 0;
    set(d, 'startup');
    return 'Dredge: starting';
  }
  d.hold = 1;
  set(d, 'shutdown');
  return 'Dredge: shutting down';
}
export function callLift(d) {
  if (d.founder) return 'Too late: the dredge is sinking';
  if (d.hung || d.st == 'lift') return 'The Drover already has it';
  if (d.yard) return 'The dredge is safe in the yard';
  d.wants = 1;
  d.trip = 'yard';
  if (d.drover) d.drover.trip = 'yard';
  if (d.st != 'dormant' && d.st != 'shutdown') set(d, 'shutdown');
  return 'Drover called. The dredge shuts down';
}
/* How strongly the machine shakes the ground, 0-1 */
export const shaking = (d) =>
  d.st == 'gone' || d.air > 0.5 || (d.founder && d.founder.t > 16)
    ? 0
    : 0.62 * d.drum * (0.3 + 0.7 * d.feed) + 0.2 * d.pow + 0.18 * clamp(d.v / SPEED.extract);
/* The sand no longer carries it. It loses its grip, tilts, and goes down; each system stops at its own rate */
function founder(d, dt) {
  const f = d.founder;
  f.t += dt;
  if (d.st != 'founder') set(d, 'founder');
  d.wants = 0;
  to(d, 'pow', f.t > 13 ? 0 : 1, 9, 5, dt);
  to(d, 'drum', 0, 11, 9, dt);
  to(d, 'belt', f.t > 9 ? 0 : 1, 6, 9, dt);
  to(d, 'wash', 0, 14, 20, dt);
  to(d, 'warn', f.t > 17 ? 0 : 1, 0.5, 2, dt);
  to(d, 'heat', 0, 18, 30, dt);
  d.v = Math.max(0, d.v - 0.12 * dt);
  d.w *= exp(-dt * 0.2);
  d.yaw += (d.w + 0.004 * f.q * sin(f.t * 0.7)) * dt;
  d.feed *= exp(-dt * 0.2);
  d.waste *= exp(-dt * 0.1);
  d.load *= exp(-dt * 0.1);
  d.rate = 0;
  d.da += d.drum * 1.15 * dt;
  d.ba += d.belt * 2.6 * dt;
  d.fa += (0.4 + 5 * d.pow) * d.pow * dt;
  // f.q grows while the harrow is near: first the sand gives way, then the whole weight goes
  f.q = clamp(f.q + dt / 26);
  // how much ground each corner has lost
  const lost = FRAMES.map(([x, z], n) => {
      const p = local(d, x, z);
      return clamp((hBase(...p) - hAt(...p)) / 9) * (1 + 0.1 * sin(n * 2.4 + f.t * 0.3));
    }),
    all = (lost[0] + lost[1] + lost[2] + lost[3]) / 4,
    a = f.dir - d.yaw;
  // it leans to the corners that hang free, and a little to the side of the harrow
  const tA = 0.7 * f.q * (lost[2] + lost[3] - lost[0] - lost[1]) - 0.22 * f.q * cos(a),
    tB = 0.7 * f.q * (lost[0] + lost[2] - lost[1] - lost[3]) + 0.24 * f.q * sin(a);
  d.tipA = lerp(d.tipA, clamp(tA, -0.46, 0.46), 1 - exp(-dt * 0.4));
  d.tipB = lerp(d.tipB, clamp(tB, -0.46, 0.46) + 0.05 * f.q * sin(f.t * 0.9), 1 - exp(-dt * 0.4));
  d.free = all;
  d.bury += dt * (0.18 * f.q * (0.4 + 0.6 * all) + (f.eat ? 1.1 : 0));
  suspension(d, dt);
  d.pi += d.tipA * dt * 0.55;
  d.ro += d.tipB * dt * 0.55;
  if (d.bury > 19 && f.t > 24) set(d, 'gone'); // a wreck, half in the sand
}
export function stepDredge(d, dt, quiet) {
  if (d.wary > 0) d.wary -= dt;
  if ((d.alarm || d.wary > 0) && !d.founder && /transit|extract|overload/.test(d.st)) set(d, 'shutdown');
  if (d.st == 'gone') return void (d.t += dt);
  if (d.founder && d.st != 'lift') return founder(d, dt);
  if (d.bury > 0) d.bury = Math.max(0, d.bury - dt * (d.hung ? 1.2 : 0));
  d.t += dt;
  const storm = quiet ? 0 : ST.i * ss(300, -300, hypot(wrap(d.x - ST.x), wrap(d.z - ST.z)) - ST.r),
    on = d.st == 'extract' || d.st == 'overload',
    run = on || d.st == 'transit';
  // each system winds up and down in its own time
  to(d, 'pow', d.st == 'dormant' || d.st == 'lift' || (d.st == 'shutdown' && d.t > 22) ? 0 : 1, 9, 12, dt);
  to(d, 'intake', on ? 1 : 0, 13, 15, dt);
  to(d, 'drum', on || (d.st == 'startup' && d.t > 14) ? 1 : 0, 11, 13, dt);
  to(d, 'wash', on || (d.st == 'startup' && d.t > 9) ? 1 : d.st == 'transit' ? 0.35 : 0, 14, 24, dt);
  to(
    d,
    'belt',
    on || (d.st == 'startup' && d.t > 18) || (d.st == 'shutdown' && d.feed > 0.02) ? 1 : 0,
    6,
    9,
    dt,
  );
  to(d, 'warn', d.st == 'overload' || (d.st == 'startup' && d.t < 16) ? 1 : 0, 0.5, 2, dt);
  to(d, 'heat', d.st == 'overload' ? 1 : on ? 0.72 : run || d.st == 'startup' ? 0.45 : 0, 18, 45, dt);

  // movement
  let want = 0,
    turn = 0;
  if (run && d.go) {
    const dx = wrap(d.go.x - d.x),
      dz = wrap(d.go.z - d.z);
    turn = turnTo(d, dx, dz);
    const grade = (hAt(...local(d, 0, -50)) - hAt(...local(d, 0, 20))) / 70;
    want =
      (d.st == 'transit' ? SPEED.transit : d.st == 'overload' ? SPEED.strained : SPEED.extract) *
      (1 - 0.55 * storm) *
      (1 - clamp(grade * 1.8, 0, 0.6)) *
      (1 - 0.4 * clamp(abs(turn) / 1.6)) *
      (d.st == 'extract' ? 0.25 + 0.75 * d.intake * d.drum : 1);
    if (hypot(dx, dz) < 45) d.go = aim(d) || d.go;
  }
  d.v += clamp(want - d.v, -0.09 * dt, 0.055 * dt); // thousands of tonnes do not start or stop quickly
  const wm = 0.0105 * clamp(d.v / 0.5);
  d.w += clamp(clamp(turn * 0.05, -wm, wm) - d.w, -0.0022 * dt, 0.0022 * dt);
  d.yaw += d.w * dt;
  const fx = -sin(d.yaw),
    fz = -cos(d.yaw),
    s = d.v * dt;
  if (d.st != 'lift') {
    d.x += fx * s;
    d.z += fz * s;
  }
  d.p += s;

  // digging and washing
  const conc = on ? probe(d) : d.ore * 0.98;
  d.ore = lerp(d.ore, conc, 1 - exp(-dt * 0.3));
  d.feed = lerp(d.feed, on ? d.intake * d.drum * clamp(d.v / 0.6, 0.2, 1) : 0, 1 - exp(-dt * 0.12));
  d.waste = lerp(d.waste, d.feed * d.belt, 1 - exp(-dt * 0.1)); // sand needs time to pass through
  d.load = lerp(
    d.load,
    d.feed * (0.34 + 0.7 * d.ore) + (d.st == 'overload' ? 0.12 : 0) + 0.12 * d.pow,
    1 - exp(-dt * 0.15),
  );
  d.rate = d.feed * d.wash * (0.25 + d.ore) * (d.st == 'overload' ? 0.45 : 1) * 4.6; // tonnes each second
  if (d.st != 'lift' && d.st != 'dormant') d.store = min(FULL, d.store + d.rate * dt);
  d.da += d.drum * (d.st == 'overload' ? 0.62 + 0.25 * sin(d.t * 7) : 1.15) * dt;
  d.ba += d.belt * (d.st == 'overload' ? 1.5 : 2.6) * dt;
  d.fa += (0.4 + 5 * d.pow * d.pow) * d.pow * dt;

  // states
  if (d.st == 'startup' && d.t > 28) (set(d, 'transit'), (d.go = aim(d, 1) || d.go));
  else if (d.st == 'transit' && (probe(d) > 0.2 || d.t > 100)) set(d, 'extract');
  else if (d.st == 'extract') {
    if (d.load > 0.93 && d.t > 20) set(d, 'overload');
    else if (d.ore < 0.05 && d.t > 60) (set(d, 'transit'), (d.go = aim(d, 1) || d.go));
    if (d.store >= FULL) d.wants = 1;
    if (d.wants) set(d, 'shutdown');
  } else if (d.st == 'overload' && d.t > 24) set(d, 'extract');
  else if (d.st == 'shutdown' && d.t > 38 && d.v < 0.01) set(d, 'dormant');
  else if (d.st == 'dormant' && !quiet) {
    if (!d.wants && !d.drover && !d.yard && !d.left && !d.hold && !d.alarm && !(d.wary > 0) && d.t > 14)
      set(d, 'startup');
  }
  suspension(d, dt, storm);
  if (d.air <= 0.01 && !d.hung) trail(d, s);
}
/* Glass in front of the drums */
function probe(d) {
  let q = 0;
  for (const x of [-20, -7, 7, 20]) q += left(d, ...local(d, x, -62));
  return q / 4;
}
/* Each frame and crawler follows its own piece of ground. The hull moves slowly to the plane through them */
function suspension(d, dt) {
  if (d.air > 2) d.set = 0; // in the air it only measures the ground
  const k = d.set ? 1 - exp(-dt * 1.4) : 1,
    G = FRAMES.map(([x, z], n) => {
      const f = d.fr[n],
        a = hAt(...local(d, x, z - 9)),
        b = hAt(...local(d, x, z + 9)),
        l = hAt(...local(d, x - CR.gap, z)),
        r = hAt(...local(d, x + CR.gap, z)),
        y = (a + b + l + r) / 4;
      f.g = y;
      f.a = lerp(f.a, clamp(Math.atan((a - b) / 18), -0.3, 0.3), k);
      f.b = lerp(f.b, clamp(Math.atan((r - l) / (2 * CR.gap)), -0.25, 0.25), k);
      return y;
    });
  const y = (G[0] + G[1] + G[2] + G[3]) / 4,
    pi = Math.atan((G[0] + G[1] - G[2] - G[3]) / 2 / (FRAMES[2][1] - FRAMES[0][1])),
    ro = Math.atan((G[1] + G[3] - G[0] - G[2]) / 2 / (2 * FRAMES[1][0])),
    q = d.set ? 1 - exp(-dt * 0.55) : 1,
    sink = 0.34 * (1 - clamp(d.air / 1.5)) + d.bury; // the tracks press into the sand
  d.base = y;
  d.y = lerp(d.y, y - sink, q);
  d.pi = lerp(d.pi, pi, q);
  d.ro = lerp(d.ro, ro, q);
  for (const f of d.fr) f.y = d.set ? lerp(f.y, f.g - sink, k) : f.g - sink;
  d.seg.forEach((g, i) => {
    const t = hAt(...local(d, (i - 1.5) * DRUM.w * 1.01, DRUM.z - 2)) - d.bury;
    g.y = d.set ? lerp(g.y, t, 1 - exp(-dt * 0.9)) : t;
  });
  d.set = 1;
}
/* Marks on the ground, once in each half metre of travel */
function trail(d, s) {
  d.mark += s;
  while (d.mark > 0.45) {
    d.mark -= 0.45;
    const y = d.yaw,
      n = Math.round(d.p / 0.45);
    if (d.intake > 0.6 && d.feed > 0.05) {
      // the drums take the top of the sand, with everything that was drawn on it
      const [x, z] = local(d, 0, DRUM.z);
      band(d.i, x, z, y, 0, 26.6, (u) => [
        1,
        (0.72 + 0.28 * abs(sin(u * 1.9 + n * 0.09))) * ss(27, 25.4, abs(u)),
        1,
      ]);
      band(d.i, x, z, y, 0, 26.6, () => [3, 1]);
      for (let u = -28; u <= 28; u += 7) {
        const [a, b] = local(d, u, DRUM.z);
        shape(a, b, (h, k) => {
          if (cut.has(k)) return h;
          cut.add(k);
          return h - CUT * ss(33, 20, abs(u));
        });
      }
    }
    // eight tracks: two frames at the front, two at the back
    for (const [fx, fz] of FRAMES)
      for (const q of [-1, 1]) {
        const [x, z] = local(d, fx + q * CR.gap, fz + (fz > 0 ? 10 : 10)),
          lug = n % 5 < 2 ? 1 : 0.45;
        band(d.i, x, z, y, 0, CR.w / 2 + 0.7, (u) =>
          abs(u) < CR.w / 2 ? [0, lug * (abs(u) < 0.7 ? 0.4 : 0.9)] : [2, 0.35],
        );
      }
    if (d.waste > 0.08) {
      // three streams of washed sand build ridges behind the machine
      for (const [o, w, hh, dz] of [
        [-30, 6, 1.2, 55],
        [30, 6, 1.2, 55],
        [0, 8, 0.8, 66],
      ]) {
        const [x, z] = local(d, o + sin(n * 0.031 + o) * 1.2, dz);
        band(d.i, x, z, y, 0, w, (u) => [2, d.waste * ss(w, w * 0.4, abs(u) + sin(n * 0.7 + u) * 0.8), 1]);
        band(d.i, x, z, y, 0, w, () => [3, 1]);
        shape(x, z, (h, k) => {
          const id = k + N * N;
          if (cut.has(id)) return h;
          cut.add(id);
          return h + hh;
        });
      }
    }
  }
}
/* Work that was done before the player came: about half an hour */
export function history(d, seconds) {
  for (let t = 0; t < seconds; t += 0.6) {
    if (d.st == 'overload') set(d, 'extract');
    stepDredge(d, 0.6, 1);
    d.wants = 0;
    d.store = min(d.store, FULL * (d.i ? 0.72 : 0.3));
  }
}
