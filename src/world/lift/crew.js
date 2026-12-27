/* The crew of a dredge leaves in a tracked sled. It drives to a landing zone; from there the crew walks to an aircraft.
   Without an aircraft it drives on to hard rock, where no harrow can follow. Nobody is lost: the pilot saves time */
import { PI, abs, clamp, cos, exp, hypot, max, min, sin } from '../../core/util.js';
import { S, state } from '../../core/state.js';
import { P, gAt, hAt, wrap } from '../terrain.js';
import { onPad } from '../landing.js';
import { dredges } from '../dredge.js';
import { herd } from '../harrow/manager.js';
import { clearAt } from '../harrow/habitat.js';
import { tremor } from '../harrow/tremor.js';
import { Q, kind } from '../../aircraft/data.js';
import { patrol } from './patrol.js';
import { CAP, CREW } from './config.js';
import { compass, needed, threat } from './threat.js';
import { yards } from './fleet.js';
import { radio } from './radio.js';

export const sleds = [];
export const cabin = { open: 0, goal: 0, aboard: 0, go: false, saved: 0 }; // the boarding step of the player's aircraft
export const zone = { on: false, x: 0, z: 0 };
const mod = (v) => ((v % P) + P) % P,
  D2 = (a, b) => hypot(wrap(a.x - b.x), wrap(a.z - b.z));
export const resetCrew = () => {
  sleds.length = 0;
  zone.on = false;
  Object.assign(cabin, { open: 0, goal: 0, aboard: 0, go: false });
};
/* A flat place, away from the danger, 250 to 600 m from the dredge */
function pick(d) {
  const t = threat(d),
    h = t?.h || d.founder?.h,
    bad = h ? Math.atan2(wrap(h.z - d.z), wrap(h.x - d.x)) : 0;
  let b = null,
    q = 1e9;
  for (let i = 0; i < 72; i++) {
    const a = i * 2.4,
      R = 260 + i * 5,
      x = d.x + cos(a) * R,
      z = d.z + sin(a) * R;
    let hi = -1e9,
      lo = 1e9;
    for (let k = 0; k < 8; k++) {
      const y = hAt(x + cos(k * 0.79) * 14, z + sin(k * 0.79) * 14);
      hi = max(hi, y);
      lo = min(lo, y);
    }
    const s = (hi - lo) * 0.5 + (h ? 3 * cos(a - bad) : 0) + abs(hAt(x, z) - d.base) * 0.05 + R / 300;
    if (s < q) {
      q = s;
      b = { x, z };
    }
  }
  return b;
}
export function evacuate(d) {
  if (!d || d.left || d.air > 0.5) return null;
  d.left = 1;
  const c = cos(d.yaw),
    s = sin(d.yaw),
    x = d.x + c * 44 + s * 8,
    z = d.z - s * 44 + c * 8,
    o = {
      d,
      x,
      z,
      y: hAt(x, z),
      yaw: d.yaw - PI / 2,
      v: 0,
      w: 0,
      pi: 0,
      ro: 0,
      st: 'drive',
      t: 0,
      p: 0,
      seats: CREW,
      men: [],
      to: null,
    };
  if (zone.on && D2(zone, d) < 1800) o.to = { x: zone.x, z: zone.z, own: 1 };
  else o.to = pick(d);
  sleds.push(o);
  radio(
    d,
    `Dredge ${d.i + 1}: ${CREW} people leave in the sled. Landing zone ${Math.round(D2(o.to, d))} m ${compass(wrap(o.to.x - d.x), wrap(o.to.z - d.z))}`,
    1,
  );
  return o;
}
export function markZone() {
  if (S.agl > 400) return false;
  Object.assign(zone, { on: true, x: S.p.x, z: S.p.z });
  for (const o of sleds)
    if (/drive|wait/.test(o.st)) Object.assign(o, { to: { x: zone.x, z: zone.z, own: 1 }, st: 'drive' });
  return true;
}
/* Nearest rock: the sled is safe there */
function shelter(o) {
  let b = null;
  for (let r = 200; r < 5000 && !b; r += 120)
    for (let a = 0; a < 2 * PI; a += 200 / r) {
      const x = o.x + cos(a) * r,
        z = o.z + sin(a) * r;
      if (clearAt(x, z) <= 0) {
        b = { x, z };
        break;
      }
    }
  return b || yards[0];
}
export const door = (o = {}) => {
  // foot of the boarding step, on the left side of the aircraft
  const yaw = Math.atan2(-2 * (S.q.x * S.q.z + S.q.w * S.q.y), -(1 - 2 * (S.q.x ** 2 + S.q.y ** 2))) + PI;
  o.x = S.p.x - cos(yaw) * (3.6 - Q.step[0]);
  o.z = S.p.z + sin(yaw) * (3.6 - Q.step[0]);
  o.yaw = yaw;
  return o;
};
export const seats = () => (CAP[kind] || 0) - cabin.aboard;
/* An aircraft that people can board: the player's, or one of the patrol */
const you = {
    get landed() {
      return S.landed;
    },
    get open() {
      return cabin.open;
    },
    p: S.p,
    r: 4.6,
    seats: () => seats(),
    take: () => cabin.aboard++,
    door: (o) => door(o),
  },
  dr = {};
export function stepCrew(dt) {
  cabin.open = clamp(cabin.open + clamp(cabin.goal - cabin.open, -dt / 1.6, dt / 1.6));
  if (cabin.goal && (!S.landed || S.v.length() > 3)) {
    cabin.goal = 0; // it closes itself when the pilot forgets
    cabin.go = false;
  }
  if (
    cabin.aboard &&
    S.landed &&
    !state.sea &&
    (onPad() || yards.some((y) => D2(y, S.p) < 320) || clearAt(S.p.x, S.p.z) <= 0)
  ) {
    cabin.saved += cabin.aboard;
    radio(S.p, `${cabin.aboard} people are safe. Thank you, pilot`, 1);
    cabin.aboard = 0;
  }
  for (let i = sleds.length - 1; i >= 0; i--) {
    const o = sleds[i];
    o.t += dt;
    let goal = null,
      near = 1e9;
    for (const h of herd) if (h.dep < 90 * h.k) near = min(near, D2(h, o) - h.W);
    if (o.st == 'drive') {
      goal = o.to;
      if (D2(o, o.to) < 9) {
        o.st = 'wait';
        o.t = 0;
        radio(o.d, 'Sled: at the landing zone. We need an aircraft that lands');
      }
    } else if (o.st == 'wait') {
      const here = S.landed && !state.sea && D2(o, S.p) < 130;
      if (here && cabin.go && cabin.open > 0.95 && seats() > 0) {
        o.st = 'board';
        o.by = you;
        o.t = 0;
      } else if (patrol.some((e) => e.st == 'load' && e.sled == o && e.open > 0.95 && e.host.seats() > 0)) {
        o.st = 'board';
        o.by = patrol.find((e) => e.sled == o).host;
        o.t = 0;
      } else if ((near < 330 && !here) || o.t > 300) flee(o, near);
    } else if (o.st == 'board') {
      board(o, dt, near);
    } else if (o.st == 'flee') {
      goal = o.to;
      if (D2(o, o.to) < 14) {
        o.st = 'safe';
        o.t = 0;
        radio(o.d, `Sled: we are on hard rock. ${o.seats} people are safe`);
      }
    } else if (o.st == 'empty' || o.st == 'safe') {
      if (o.t > 240 && D2(o, S.p) > 900) sleds.splice(i, 1);
    }
    let v = 0;
    if (goal) {
      let e = Math.atan2(-wrap(goal.x - o.x), -wrap(goal.z - o.z)) - o.yaw;
      // around the dredge, not through it
      const D = o.d,
        dx = wrap(D.x - o.x),
        dz = wrap(D.z - o.z),
        r = hypot(dx, dz);
      e -= 2 * PI * Math.round(e / (2 * PI));
      if (r < 95 && -sin(o.yaw) * dx - cos(o.yaw) * dz > 0)
        e += (cos(o.yaw) * dx - sin(o.yaw) * dz > 0 ? 1 : -1) * 1.5 * (1 - r / 130);
      o.w += (clamp(e * 0.7, -0.5, 0.5) - o.w) * (1 - exp(-dt * 3));
      v = (o.st == 'flee' ? 11 : 8.5) * clamp(1.25 - abs(e) * 0.7, 0.25, 1) * clamp(D2(o, goal) / 20, 0.3, 1);
    } else o.w *= exp(-dt * 4);
    o.v += clamp(v - o.v, -2.5 * dt, 1.4 * dt);
    o.yaw += o.w * clamp(o.v / 3) * dt;
    const fx = -sin(o.yaw),
      fz = -cos(o.yaw);
    o.x = mod(o.x + fx * o.v * dt);
    o.z = mod(o.z + fz * o.v * dt);
    o.p += o.v * dt;
    const a = gAt(o.x + fx * 4, o.z + fz * 4),
      b = gAt(o.x - fx * 4, o.z - fz * 4),
      l = gAt(o.x + fz * 2, o.z - fx * 2),
      r = gAt(o.x - fz * 2, o.z + fx * 2),
      k = 1 - exp(-dt * 5);
    o.y += ((a + b) / 2 - o.y) * k;
    o.pi += (Math.atan((a - b) / 8) - o.pi) * k;
    o.ro += (Math.atan((r - l) / 4) - o.ro) * k;
    tremor('sled' + o.d.i, o.x, o.z, 0.05 * clamp(o.v / 8), 0.6, 1, 260);
  }
}
function flee(o, near) {
  o.to = shelter(o);
  o.st = 'flee';
  o.t = 0;
  radio(
    o.d,
    near < 330 ? 'Sled: it comes near. We drive to the rock' : 'Sled: no aircraft came. We drive to the rock',
  );
}
/* One after the other: out of the sled, across the sand, up the step */
function board(o, dt, near) {
  const A = o.by,
    stop = !A.landed || A.open < 0.9;
  A.door(dr);
  o.next = (o.next ?? 0) - dt;
  const out = o.men.length;
  if (!stop && o.next < 0 && o.seats > 0 && out < A.seats()) {
    o.next = 1.3;
    o.seats--;
    const c = cos(o.yaw),
      s = sin(o.yaw);
    o.men.push({ x: o.x + s * 4.6, z: o.z + c * 4.6, yaw: o.yaw, p: Math.random() * 6, v: 0 });
  }
  for (let i = o.men.length - 1; i >= 0; i--) {
    const m = o.men[i],
      to = stop ? { x: o.x + sin(o.yaw) * 4.6, z: o.z + cos(o.yaw) * 4.6 } : dr;
    let dx = wrap(to.x - m.x),
      dz = wrap(to.z - m.z);
    const D = hypot(dx, dz);
    if (D < 0.9) {
      o.men.splice(i, 1);
      stop ? o.seats++ : A.take();
      continue;
    }
    dx /= D;
    dz /= D;
    // around the body of the aircraft and of the sled
    for (const [b, r] of [
      [A.p, A.r],
      [o, 3.4],
    ]) {
      const ex = wrap(m.x - b.x),
        ez = wrap(m.z - b.z),
        q = hypot(ex, ez) || 1;
      if (q < r + 2 && D > 2.5) {
        const w = (r + 2 - q) / 2,
          t = ex * dz - ez * dx > 0 ? 1 : -1;
        dx += (ex / q) * w * 0.6 - (ez / q) * t * w;
        dz += (ez / q) * w * 0.6 + (ex / q) * t * w;
      }
    }
    for (const n of o.men)
      if (n != m) {
        const ex = m.x - n.x,
          ez = m.z - n.z,
          q = hypot(ex, ez) || 1;
        if (q < 1.3) {
          dx += (ex / q) * 0.6;
          dz += (ez / q) * 0.6;
        }
      }
    const l = hypot(dx, dz) || 1;
    m.v += ((near < 600 ? 3.6 : 2.4) - m.v) * min(1, dt * 3);
    m.x += (dx / l) * m.v * dt;
    m.z += (dz / l) * m.v * dt;
    m.yaw = Math.atan2(-dx, -dz);
    m.p += dt * m.v * 2.7;
  }
  if (!o.men.length && (stop || !o.seats || A.seats() <= 0)) {
    if (A == you) cabin.go = false;
    if (!o.seats) {
      o.st = 'empty';
      if (A == you) radio(o.d, 'All aboard. Close the step and fly to a pad or to the yard', 1);
    } else {
      o.st = 'wait';
      if (A.seats() <= 0) radio(o.d, `The cabin is full. ${o.seats} people wait`);
    }
    o.t = 0;
  }
}
/* When does a crew leave? When nobody can lift the dredge in time */
export function watchCrews() {
  for (const d of dredges) {
    if (d.left) {
      if (d.yard || (d.st != 'gone' && !d.founder && d.st != 'founder' && sleds.every((o) => o.d != d)))
        d.left = 0;
      continue;
    }
    if (d.st == 'gone' || d.hung) continue;
    const t = threat(d);
    if (d.founder || (t && d.alarm && t.t < (d.drover ? needed(d.drover, d) - 25 : 75))) evacuate(d);
  }
}
