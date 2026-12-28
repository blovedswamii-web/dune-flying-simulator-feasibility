/* The two Drovers: who goes where, and the seventeen steps of a lift. Every step ends when its condition is true,
   not when a clock runs out */
import { PI, clamp, cos, exp, hypot, max, min, sin, ss } from '../../core/util.js';
import { ST, WIND } from '../../core/state.js';
import { P, hAt, hBase, oreAt, windAt, wrap } from '../terrain.js';
import { dredges } from '../dredge.js';
import { clearAt } from '../harrow/habitat.js';
import { free, stepBodies, stepDrover } from './body.js';
import { again, canRetry, drop, makeClamps, recall, stepClamps, WHY } from './clamps.js';
import { CORNER, FLY, HANG, HOLD, LC, LIMIT, MID, OVER } from './config.js';
import { radio } from './radio.js';
import { needed, threat } from './threat.js';

export const drovers = [],
  yards = []; // firm ground where a dredge is safe
let seed = 77;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = (n) => {
  seed = n;
  for (let i = 0; i < 4; i++) rand();
};
const mod = (v) => ((v % P) + P) % P;
export const storminess = (o) => ST.i * ss(300, -300, hypot(wrap(o.x - ST.x), wrap(o.z - ST.z)) - ST.r);
/* The nearest flat place on hard ground, 1.3 km or more from the field */
function findYard(f) {
  let b = null,
    q = 1e9;
  for (let r = 1300; r < 8000 && q > r - 1500; r += 90)
    for (let a = 0; a < 2 * PI; a += 100 / r) {
      const x = mod(f.x + cos(a) * r),
        z = mod(f.z + sin(a) * r);
      if (clearAt(x, z) > 0 || yards.some((y) => hypot(wrap(y.x - x), wrap(y.z - z)) < 500)) continue;
      let hi = -1e9,
        lo = 1e9;
      for (let k = 0; k < 12; k++)
        for (const R of [35, 75, 105]) {
          const h = hAt(x + cos(k * 0.52) * R, z + sin(k * 0.52) * R);
          hi = max(hi, h);
          lo = min(lo, h);
        }
      if (hi - lo > 7) continue;
      const s = r + (hi - lo) * 60;
      if (s < q) {
        q = s;
        b = { x, z, y: hAt(x, z), a };
      }
    }
  return b;
}
export function buildFleet() {
  for (const d of dredges) {
    const y = findYard(d.f);
    if (!y) continue;
    d.home = y;
    yards.push(y);
    // it waits beside the yard, so that the dredge has room below it
    const a = y.a + PI / 2;
    y.wx = mod(y.x + cos(a) * 260);
    y.wz = mod(y.z + sin(a) * 260);
    drovers.push(makeDrover(drovers.length, y));
  }
}
function makeDrover(id, y) {
  const F = {
    id,
    base: y,
    st: 'idle',
    t: 0,
    x: y.wx,
    z: y.wz,
    y: hAt(y.wx, y.wz) + 62,
    yaw: y.a,
    vx: 0,
    vy: 0,
    vz: 0,
    ax: 0,
    az: 0,
    wy: 0,
    pi: 0,
    ro: 0,
    lx: 0,
    ly: 0,
    lz: 0,
    fx: 0,
    fy: 0,
    fz: 0,
    off: 0,
    slip: 0,
    turn: 0,
    ra: 0, // turn of the paddle drums
    job: null,
    trip: '', // field, yard, back
    hung: null,
    post: null,
    clamps: makeClamps(),
    len: [0, 0, 0, 0],
    goal: { x: y.wx, y: 0, z: y.wz, yaw: y.a, vy: 5 },
  };
  F.goal.y = F.y;
  return F;
}
export const reset = () => {
  for (const F of drovers) Object.assign(F, makeDrover(F.id, F.base));
  for (const d of dredges) free0(d);
};
const free0 = (d) => {
  d.drover = d.hung = null;
  d.held = 0;
};
const go = (F, st) => {
  F.st = st;
  F.t = 0;
  F.ok = 0;
};
const D2 = (a, b) => hypot(wrap(a.x - b.x), wrap(a.z - b.z));
/* Sends the nearest free Drover. trip: yard (away from danger) or field (new ground) */
export function send(d, trip) {
  if (d.drover) {
    if (trip == 'yard' && !d.hung && d.drover.trip != 'back') d.drover.trip = 'yard';
    return d.drover;
  }
  let b = null,
    q = 1e9;
  for (const F of drovers) {
    if (F.st != 'idle' && !(F.st == 'retreating' && F.t > 12)) continue;
    const D = D2(F, d);
    if (D < q) {
      q = D;
      b = F;
    }
  }
  if (!b) return null;
  b.job = d;
  b.trip = trip;
  b.said = {};
  b.post = null;
  b.clamps.forEach((c) => {
    c.tries = 0;
    c.bad = '';
    c.fault = '';
  });
  d.drover = b;
  d.lost2 = '';
  go(b, 'dispatched');
  radio(
    d,
    `Drover ${b.id + 1} here. On my way to dredge ${d.i + 1}, ${Math.max(1, Math.round(needed(b, d) / 60))} min`,
  );
  return b;
}
/* The best ground for the next dig: rich, flat, at least 250 m away, and no harrow scar on it */
function newGround(d) {
  let b = -1e9,
    o = null;
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      R = 60 + (i / 90) * 240,
      x = d.f.x + cos(a) * R,
      z = d.f.z + sin(a) * R,
      far = hypot(wrap(x - d.x), wrap(z - d.z));
    if (far < 250) continue;
    let q = 0,
      hi = -1e9,
      lo = 1e9;
    for (let k = 0; k < 8; k++) {
      const X = x + cos(k * 0.79) * 45,
        Z = z + sin(k * 0.79) * 45,
        h = hAt(X, Z);
      q += oreAt(X, Z) / 8;
      hi = max(hi, h);
      lo = min(lo, h);
    }
    for (const e of dredges) if (e != d && hypot(wrap(e.x - x), wrap(e.z - z)) < 220) q -= 9;
    q -= (hi - lo) / 40;
    if (q > b) {
      b = q;
      o = { x: mod(x), z: mod(z) };
    }
  }
  return o || { x: d.f.x, z: d.f.z };
}
/* Highest ground on the way ahead */
function skyline(F, to, far) {
  const dx = wrap(to.x - F.x),
    dz = wrap(to.z - F.z),
    D = hypot(dx, dz) || 1,
    n = 10,
    r = min(far, D);
  let h = hBase(F.x, F.z);
  for (let i = 1; i <= n; i++) h = max(h, hBase(F.x + (dx / D) * r * (i / n), F.z + (dz / D) * r * (i / n)));
  return h;
}
/* Is the dredge ready to be taken? */
export const ready = (d) => d.v < 0.02 && d.intake < 0.05 && d.drum < 0.12 && d.cover > 0.98 && !d.founder;
const hangs = (F) => F.clamps.filter((c) => c.q == 'shut').length;
function abort(F, why) {
  const d = F.job;
  if (F.st == 'aborting' || F.st == 'retreating') return;
  radio(d, `Drover ${F.id + 1}: breaking off, ${why}`, 1);
  if (d) {
    d.lost2 = why;
    if (d.hung) land(F, d);
    d.drover = null;
    d.wants = 0;
    if (!d.founder) d.hold = 1;
  }
  F.why = why;
  F.job = null;
  go(F, 'aborting');
  recall(F);
}
/* The dredge belongs to the ground again */
function land(F, d) {
  const h = d.hung;
  d.pi = h.pi;
  d.ro = h.ro;
  d.hung = F.hung = null;
  d.held = 0;
  d.air = 0;
  F.lx = F.ly = F.lz = 0;
}
const at = { x: 0, z: 0 };
/* The point above the dredge where the winches stand over the sockets */
function above(d, o) {
  const b = d.hung || d;
  o.x = b.x + sin(b.yaw) * MID;
  o.z = b.z + cos(b.yaw) * MID;
  return o;
}
function decide(F, dt) {
  const d = F.job,
    g = F.goal,
    gap = () => D2(F, g), // distance to the goal that is set now
    s = storminess(F),
    late = (m) => {
      const T = threat(d);
      return T && T.t < m && T;
    };
  if (d && (d.st == 'gone' || (d.founder && !(d.hung && d.hung.held > HOLD))) && d.st != 'lift')
    return abort(F, d.st == 'gone' ? 'the dredge is lost' : 'the sand under the dredge is moving');
  // the encounter started again, so its load is not on the cables any more
  if (d && !d.hung && /^(lifting|departing|transporting|lowering)$/.test(F.st)) {
    F.hung = null;
    F.lx = F.ly = F.lz = 0;
    return abort(F, 'the load is gone');
  }
  if (F.st == 'idle') {
    // near a dredge that may need it soon, or beside its yard
    if (F.post && (F.post.t -= dt) < 0) F.post = null;
    g.x = F.post ? F.post.x : F.base.wx;
    g.z = F.post ? F.post.z : F.base.wz;
    g.y = F.post ? skyline(F, g, 900) + 170 : hAt(g.x, g.z) + 62;
    g.vy = 5;
  } else if (F.st == 'dispatched') {
    g.y = hBase(F.x, F.z) + 140;
    if (F.t > 3) go(F, 'approaching');
  } else if (F.st == 'approaching' || F.st == 'decelerating') {
    above(d, at);
    g.x = at.x;
    g.z = at.z;
    const D = gap(),
      low = d.y + OVER + 16;
    g.y = max(min(skyline(F, at, 1400) + FLY.alt, low + D * 0.16), low);
    // it turns to the direction of the dredge only near the end
    g.yaw = D > 700 ? Math.atan2(-wrap(at.x - F.x), -wrap(at.z - F.z)) : d.yaw;
    if (F.st == 'approaching' && D < 900) {
      go(F, 'decelerating');
      radio(d, `Drover ${F.id + 1}: dredge ${d.i + 1} in sight, slowing down`);
    }
    if (F.st == 'decelerating' && D < 70) go(F, 'aligning');
  } else if (F.st == 'aligning') {
    above(d, at);
    g.x = at.x;
    g.z = at.z;
    g.yaw = d.yaw;
    g.y = d.y + OVER;
    if (gap() < LIMIT.off && F.slip < LIMIT.slip && F.turn < LIMIT.yaw && Math.abs(F.y - g.y) < 2)
      go(F, 'hovering');
  } else if (F.st == 'hovering') {
    above(d, at);
    g.x = at.x;
    g.z = at.z;
    g.yaw = d.yaw;
    g.y = d.y + OVER;
    const still = gap() < LIMIT.off && F.slip < LIMIT.slip && F.turn < LIMIT.yaw;
    F.ok = still ? F.ok + dt : 0;
    if (gap() > 6) return go(F, 'aligning');
    const calm = s * LC.gust < LIMIT.storm;
    if (F.ok > 1.5 && ready(d) && calm) {
      drop(F, d, rand, s);
      radio(d, `Drover ${F.id + 1}: steady. Clamps going down`);
      go(F, 'deploying');
    } else if (F.t > 6 && !calm && !F.said.wind) {
      F.said.wind = 1;
      radio(d, `Drover ${F.id + 1}: too much wind for the clamps. Waiting`);
    } else if (F.t > 70 && !calm) return abort(F, 'the wind is too strong');
    if (!calm && late(30)) return abort(F, 'no time left');
  } else if (F.st == 'deploying' || F.st == 'docking') {
    const C = F.clamps,
      bad = C.filter((c) => c.q == 'fault');
    if (F.st == 'deploying' && C.every((c) => !/down|in/.test(c.q))) go(F, 'docking');
    for (const c of bad) {
      if (c.t < 0.8) continue;
      const T = threat(d);
      radio(d, `Drover ${F.id + 1}: ${CORNER[c.i]} clamp, ${WHY[c.why]}. Attempt ${c.tries} of 3`);
      F.last = { i: c.i, why: c.why };
      if (!canRetry(c)) return abort(F, `${CORNER[c.i]} clamp, ${WHY[c.why]}`);
      if (T && T.t < 24) return abort(F, 'no time for another attempt');
      again(c, rand);
      F.redo = 1;
    }
    if (F.redo && C.some((c) => c.q == 'hold') && !C.some((c) => c.q == 'up' || c.q == 'fault')) {
      F.redo = 0;
      drop(F, d, rand, s);
    }
    if (hangs(F) == 4) go(F, 'verifying');
    // a harrow that is already near leaves no time to finish
    if (late(7)) return abort(F, 'no time left');
  } else if (F.st == 'verifying') {
    if (F.t > 1.6) {
      if (hangs(F) < 4) return go(F, 'docking');
      radio(d, `Drover ${F.id + 1}: four clamps closed. Taking the load`);
      d.hung = F.hung = free(d);
      // a little slack first, then the winches pull it tight
      F.clamps.forEach((c, i) => (F.len[i] = c.len + 0.5));
      F.y0 = d.y;
      go(F, 'tensioning');
    }
  } else if (F.st == 'tensioning') {
    const h = d.hung;
    if (d.founder && h.held > HOLD) {
      d.founder = null; // the cables are stronger than the sand
      d.bury = 0;
      radio(d, `Drover ${F.id + 1}: the sand is going, but the cables hold it`, 1);
    }
    if (h.feet < 0.02 && h.held > 0.97) {
      go(F, 'lifting');
      d.st = 'lift';
      d.t = 0;
      d.shed = 1;
      F.to = F.trip == 'yard' ? d.home : newGround(d);
      F.y1 = h.y;
      F.x1 = F.x;
      F.z1 = F.z;
    }
  } else if (F.st == 'lifting') {
    const c = d.air;
    g.x = F.x1;
    g.z = F.z1;
    g.y = F.y + 40;
    g.vy = 0.7 + 2.8 * ss(2, 26, c); // very slow first
    if (c > 34) {
      go(F, 'departing');
      radio(d, `Drover ${F.id + 1}: dredge ${d.i + 1} is clear of the sand`);
    }
  } else if (F.st == 'departing' || F.st == 'transporting') {
    g.x = F.to.x;
    g.z = F.to.z;
    const D = gap(),
      sky = skyline(F, F.to, 1100),
      end = hAt(F.to.x, F.to.z) + OVER + 30;
    g.y = max(min(sky + FLY.altLoad, end + D * 0.14), sky + 175 * ss(120, 500, D), end);
    g.vy = 3.5;
    if (D > 400) g.yaw = Math.atan2(-wrap(F.to.x - F.x), -wrap(F.to.z - F.z));
    if (F.st == 'departing' && (F.t > 25 || D < 300)) go(F, 'transporting');
    if (D < 5 && F.slip < 0.5) {
      go(F, 'lowering');
      radio(d, `Drover ${F.id + 1}: over the ${F.trip == 'yard' ? 'yard' : 'new ground'}. Setting down`);
    }
  } else if (F.st == 'lowering') {
    const c = d.air;
    g.x = F.to.x;
    g.z = F.to.z;
    // very slow near the ground, and it goes on down until the cables are loose
    g.y = F.y - 40;
    g.vy = 0.35 + 3.1 * ss(1.5, 34, c);
    if (d.hung.feet > 0.97 && d.hung.held < 0.03) {
      go(F, 'releasing');
      land(F, d);
      recall(F);
      d.st = 'dormant';
      d.t = 0;
      d.v = 0;
      d.pow = 0;
      d.go = null;
      d.wants = 0;
      d.trip = '';
      d.yard = F.trip == 'yard' ? 1 : 0;
      d.warn = d.alarm = d.quiet = 0;
      if (F.trip != 'yard') d.hold = 0;
      radio(d, `Dredge ${d.i + 1} is on the ground. Clamps open`);
    }
  } else if (F.st == 'releasing') {
    g.y = F.goal.y0 ?? F.y;
    if (F.clamps.every((c) => c.len < HANG * 0.5)) {
      d.drover = null;
      F.job = null;
      go(F, 'retreating');
    }
  } else if (F.st == 'aborting') {
    g.y = F.y + 30;
    g.vy = 5;
    g.x = F.x + WIND.x * 30;
    g.z = F.z + WIND.z * 30;
    if (F.clamps.every((c) => c.len < 20) && F.t > 5) go(F, 'retreating');
  } else if (F.st == 'retreating') {
    g.x = F.base.wx;
    g.z = F.base.wz;
    const D = gap(),
      h = hAt(g.x, g.z) + 62;
    g.y = F.t < 8 ? F.y + 25 : max(h, min(skyline(F, F.base, 1400) + FLY.alt * 0.8, h + D * 0.14));
    if (D > 500) g.yaw = Math.atan2(-wrap(g.x - F.x), -wrap(g.z - F.z));
    if (D < 8 && F.slip < 0.6) go(F, 'idle');
  }
}
const wv = { x: 0, y: 0, z: 0 };
export function stepFleet(dt) {
  const T = 1 / 60;
  let n = min(Math.round((acc += dt) / T), 8);
  acc = clamp(acc - n * T, -T, T);
  for (const F of drovers) {
    const s = storminess(F),
      w = windAt(F.x, F.z, 90) * LC.gust * (1 + 4 * s);
    for (let i = 0; i < n; i++) {
      F.t += T;
      decide(F, T);
      const d = F.job,
        q = (F.t0 = (F.t0 || F.id * 30) + T);
      // slow air movements push it about, and its drums push back
      wv.x = 0.035 * w * (WIND.x * sin(q * 0.31) + 0.6 * sin(q * 0.83));
      wv.z = 0.035 * w * (WIND.z * sin(q * 0.27) + 0.6 * sin(q * 0.71 + 2));
      wv.y = 0.03 * w * sin(q * 0.53 + 1);
      stepDrover(F, T, wv, (F.st == 'releasing' || F.st == 'aborting' ? 4 : 99) * LC.speed, s * LC.gust);
      const body = d?.hung;
      if (
        /deploying|docking|verifying|tensioning|lifting|departing|transporting|lowering|releasing|aborting|retreating/.test(
          F.st,
        )
      )
        stepClamps(F, body || d || F.ghost || F, T, wv, s);
      if (body) {
        if (F.st == 'tensioning') {
          const v = 0.14 + 0.22 * (1 - clamp(body.held * 6));
          for (let k = 0; k < 4; k++) F.len[k] -= v * (d.founder ? 2.2 : 1) * T;
          F.clamps.forEach((c) => (c.spin -= v * T * 0.8));
        } else if (F.st == 'lowering' && body.feet > 0.9) for (let k = 0; k < 4; k++) F.len[k] += 0.25 * T;
        stepBodies(F, body, d, F.len, [1, 1, 1, 1], wv, T);
        Object.assign(d, { x: body.x, z: body.z, yaw: body.yaw, held: body.held });
        d.v = 0;
        d.air = max(body.y - d.y, 0);
      }
      F.x = mod(F.x);
      F.z = mod(F.z);
      if (body) {
        body.x = d.x = mod(body.x);
        body.z = d.z = mod(body.z);
      }
    }
    F.ra += dt * (F.st == 'idle' ? 1.1 : 1.9 + 1.2 * (F.hung ? clamp(F.hung.held) : 0));
    F.effort = (F.st == 'idle' ? 0.35 : 0.6) + 0.4 * (F.hung ? clamp(F.hung.held) : 0);
  }
}
let acc = 0;
/* A free Drover comes nearer when a lark sees moving sand: 700 m from the dredge, on the side of the yard */
export function standby(d) {
  const F = drovers.find((F) => F.base == d.home && F.st == 'idle');
  if (!F || d.st == 'gone' || d.yard) return;
  if (!F.post) radio(d, `Drover ${F.id + 1}: moving nearer to dredge ${d.i + 1}, to be ready`);
  const dx = wrap(d.home.x - d.x),
    dz = wrap(d.home.z - d.z),
    D = hypot(dx, dz) || 1;
  F.post = { x: mod(d.x + (dx / D) * 700), z: mod(d.z + (dz / D) * 700), t: 120 };
}
/* What the dredges need from the Drovers */
export function manage(dt) {
  for (const d of dredges) {
    if (d.st == 'gone') continue;
    d.cover = clamp((d.cover || 0) + (d.wants || d.drover ? dt : -dt) / 5);
    if (d.shed > 0) d.shed = d.st == 'lift' ? max(0, d.shed - dt / 34) : 0;
    if (d.wants && !d.drover && !d.hung && !d.founder) {
      const F = send(d, d.trip || (d.store > 1500 ? 'yard' : 'field'));
      if (!F && !d.noted) {
        d.noted = 1;
        radio(d, 'Both Drovers are busy. Dredge ' + (d.i + 1) + ' must wait');
      }
      if (F) d.noted = 0;
    }
    if (d.yard && !d.drover) {
      // in the yard: the bins are emptied. When the desert is quiet again, it goes back to work
      d.store *= exp(-dt * 0.03);
      if (d.t > 150 && d.store < 60 && !d.stay && !(d.wary > 0)) {
        d.wants = 1;
        d.trip = 'field';
        d.yard = 0;
      }
    }
  }
}
/* Saved with the flight. A load in the air is saved on the ground where it was going */
export const saveFleet = () =>
  dredges.map((d) => {
    const o = d.hung ? d.drover.to || d : d;
    return {
      x: mod(o.x),
      z: mod(o.z),
      yaw: d.yaw,
      store: d.store,
      yard: d.hung ? +(d.drover.trip == 'yard') : d.yard || 0,
    };
  });
export function loadFleet(L) {
  L?.forEach((o, i) => {
    const d = dredges[i];
    if (!d || d.st == 'gone') return;
    Object.assign(d, o, { set: 0, air: 0, wants: 0, trip: '', shed: 0 });
    if (o.yard || d.st == 'lift')
      Object.assign(d, {
        st: 'dormant',
        t: 0,
        pow: 0,
        drum: 0,
        belt: 0,
        wash: 0,
        intake: 0,
        feed: 0,
        waste: 0,
        v: 0,
      });
  });
}
