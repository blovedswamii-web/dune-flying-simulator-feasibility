/* The lift frame: comes when the bins are full or when it is called, and carries the dredge to new ground */
import { PI, clamp, cos, exp, hypot, lerp, sin, ss } from '../../core/util.js';
import { WIND } from '../../core/state.js';
import { hAt, oreAt, wrap } from '../terrain.js';
import { LUGS, LUGY } from './model.js';

export const STAGES = [
  'Approach',
  'Lowering cables',
  'Connecting',
  'Taking the load',
  'Lifting',
  'Carrying',
  'Setting down',
  'Releasing',
  'Leaving',
];
const HANG = 34; // from the lifting points to the frame
/* q: stage, t: time in the stage, n: cables down 0-1, ten: share of the weight 0-1 */
export function makeLift(d) {
  const a = Math.atan2(-WIND.z, -WIND.x) + 0.5,
    L = {
      q: 0,
      t: 0,
      n: 0,
      ten: 0,
      x: d.x - cos(a) * 1500,
      z: d.z - sin(a) * 1500,
      y: d.y + 330,
      yaw: d.yaw + 0.8,
      v: 0,
      ra: 0,
      spin: 1,
      sw: 0,
      sv: 0,
    };
  L.x0 = L.x;
  L.z0 = L.z;
  return L;
}
/* The best ground for the next dig, at least 250 m away */
function place(d) {
  let b = -1,
    o = null;
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      R = 60 + (i / 90) * 240,
      x = d.f.x + cos(a) * R,
      z = d.f.z + sin(a) * R,
      D = hypot(wrap(x - d.x), wrap(z - d.z));
    if (D < 250) continue;
    let q = 0,
      hi = -1e9,
      lo = 1e9;
    for (let k = 0; k < 8; k++) {
      const X = x + cos(k * 0.79) * 45,
        Z = z + sin(k * 0.79) * 45,
        h = hAt(X, Z);
      q += oreAt(X, Z) / 8;
      hi = Math.max(hi, h);
      lo = Math.min(lo, h);
    }
    q -= (hi - lo) / 40;
    if (q > b) {
      b = q;
      o = { x, z };
    }
  }
  return o || { x: d.f.x, z: d.f.z };
}
export function stepLift(d, dt) {
  const L = d.lifter,
    go = (q) => {
      L.q = q;
      L.t = 0;
    },
    top = d.y + LUGY + HANG;
  L.t += dt;
  L.ra += dt * (9 + 5 * L.ten);
  const ease = (T) => ss(0, 1, L.t / T);
  if (L.q == 0) {
    // it slows down for the last few hundred metres
    const k = clamp(L.t / 46),
      e = 1 - (1 - k) ** 2.4;
    L.x = L.x0 + wrap(d.x - L.x0) * e;
    L.z = L.z0 + wrap(d.z - L.z0) * e;
    L.y = lerp(d.base + 330, top + 26, ss(0.35, 1, k));
    L.yaw += angle(d.yaw - L.yaw) * (1 - exp(-dt * 0.12 * (1 + 6 * k)));
    if (k >= 1) go(1);
  } else if (L.q == 1) {
    L.n = ease(12);
    L.y = lerp(top + 26, top, ease(12));
    if (L.t > 12) go(2);
  } else if (L.q == 2) {
    if (L.t > 6) go(3);
  } else if (L.q == 3) {
    // the load moves from the tracks to the cables before anything leaves the ground
    L.ten = ease(14);
    d.air = 1.4 * ss(0.55, 1, L.ten);
    d.founder = null; // the cables hold it now
    d.bury = Math.max(0, d.bury - dt * 1.2);
    if (L.t > 14) {
      d.st = 'lift';
      d.lx = d.x;
      d.lz = d.z;
      L.to = place(d);
      go(4);
    }
  } else if (L.q == 4) {
    d.air = 1.4 + 62 * ease(26);
    if (L.t > 26) go(5);
  } else if (L.q == 5) {
    const D = hypot(wrap(L.to.x - d.lx), wrap(L.to.z - d.lz)),
      T = D / 9 + 14,
      e = ease(T),
      dx = wrap(L.to.x - d.lx),
      dz = wrap(L.to.z - d.lz);
    L.v = (D / T) * 1.5 * sin(PI * clamp(L.t / T));
    d.x = d.lx + dx * e;
    d.z = d.lz + dz * e;
    d.air = 63.4;
    if (L.t > T) go(6);
  } else if (L.q == 6) {
    // fast at first, then very slow near the ground
    const k = clamp(L.t / 34);
    d.air = 63.4 * (1 - ss(0, 0.72, k)) * 0.96 + 2.5 * (1 - ss(0.6, 1, k));
    if (k >= 1) {
      d.air = 0;
      go(7);
    }
  } else if (L.q == 7) {
    L.ten = 1 - ease(9);
    L.n = 1 - ss(0.45, 1, L.t / 16);
    d.store = lerp(d.store, 0, 1 - exp(-dt * 0.35)); // the full bins go up on the cables
    if (L.t > 16) go(8);
  } else {
    const k = clamp(L.t / 40);
    L.y += dt * (4 + 16 * k);
    L.x -= WIND.x * dt * 45 * k * k;
    L.z -= WIND.z * dt * 45 * k * k;
    L.yaw += dt * 0.02;
    if (k >= 1) {
      d.lifter = null;
      if (d.founder || d.st == 'gone') return;
      d.wants = 0;
      d.store = 0;
      d.st = 'dormant';
      d.t = 0;
      d.go = null;
      return;
    }
  }
  if (L.q > 2 && L.q < 8 && !d.founder) {
    // the load swings a little below the frame
    L.sv += (-L.sw * 0.32 - L.sv * 0.35 + L.v * 0.0011 * cos(L.t * 0.5) * L.ten) * dt;
    L.sw += L.sv * dt;
    L.x = d.x;
    L.z = d.z;
    L.yaw = d.yaw;
    L.y = d.y + d.air + LUGY + HANG;
  }
}
const angle = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const lugs = LUGS;
