/* How long until a harrow is below a dredge? Read from the real animal, not from a clock */
import { abs, hypot, max, min, sqrt } from '../../core/util.js';
import { wrap } from '../terrain.js';
import { CFG, KINDS, MOVE } from '../harrow/config.js';
import { bearing, turnR } from '../harrow/sim.js';
import { herd } from '../harrow/manager.js';
import { FLY } from './config.js';

export const DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (dx, dz) => DIR[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];
/* {h, D, t, dir}: the first harrow that comes for this dredge */
export function threat(d) {
  let b = null;
  if (d.st == 'gone') return b;
  for (const h of herd) {
    const on = d.founder?.h == h,
      dx = wrap(h.x - d.x),
      dz = wrap(h.z - d.z),
      D = hypot(dx, dz);
    if (!on && !(h.tgt?.thing == d && h.kind != 'young' && /investigating|approaching/.test(h.st))) continue;
    const c = KINDS[h.kind],
      reach = 420 * h.k, // here its fins make the sand liquid
      near = 1500 * max(h.k, 0.6), // here it speeds up
      v1 = c.v * 1.05 * CFG.speed,
      v2 = c.vm * 0.82 * CFG.speed,
      err = abs(bearing(h, d.x, d.z)),
      far = max(D - near, 0) * 1.08,
      fast = max(min(D, near) - reach, 0),
      gain = max(v2 - max(h.v, v1), 0), // it needs time to reach full speed
      turn = (err * turnR(h)) / max(h.v, 4),
      deep = max(h.dep - 55 * h.k, 0) / max(h.v * 0.2, 1);
    const t = on ? 0 : max(far / v1 + fast / v2 + (fast > 0 ? gain / MOVE.acc / 4 : 0) + 0.5 * turn, deep);
    if (!b || t < b.t) b = { h, D, t, dir: compass(dx, dz) };
  }
  return b;
}
/* Seconds that a Drover still needs until its cables hold the dredge */
export const LEFT = {
  aligning: 34,
  hovering: 28,
  deploying: 22,
  docking: 13,
  verifying: 9,
  tensioning: 5,
};
export function needed(F, d) {
  if (LEFT[F.st]) return max(LEFT[F.st] - (F.st == 'aligning' ? 0 : min(F.t, 8)), 3);
  if (/lifting|departing|transporting|lowering|releasing/.test(F.st)) return 0;
  const D = hypot(wrap(F.x - d.x), wrap(F.z - d.z)),
    v = FLY.v,
    a = FLY.a;
  return (D > (v * v) / a ? D / v + v / a : 2 * sqrt(D / a)) * 1.12 + LEFT.aligning;
}
