/* Flight assist: what stands ahead, and which way to turn when a climb is not enough */
import { cos, hypot, max, sin } from '../core/util.js';
import { S, state } from '../core/state.js';
import { arches, gAt, wrap } from '../world/terrain.js';
import { roofAt } from '../world/city.js';

/* Ground or roof at a point, t seconds ahead */
export const topAt = (x, z, t) => {
  const g = gAt(x, z, t);
  return state.sea ? g : max(g, roofAt(x, z, S.p.y) + 8);
};
const archAt = (x, z) => {
  let h = -1e3;
  for (const a of arches) if (hypot(wrap(x - a.x), wrap(z - a.z)) < 105 * a.s) h = a.y + 118 * a.s;
  return h;
};
const SIDE = [0, 0.35, -0.35, 0.75, -0.75, 1.25, -1.25];
const STEPS = [1.5, 3, 4.5, 6, 7.5, 9, 11, 13, 15, 17.5, 20, 23, 26, 30];
let wait = 0,
  turn = 0;
/* -1 = turn left, 1 = turn right, 0 = the way is clear or can be climbed. steep: the climb that it can hold */
export function wayOut(dt, dx, dz, sp, steep) {
  if (state.sea) return 0;
  if ((wait -= dt) > 0) return turn;
  wait = 0.2;
  const need = SIDE.map((a) => {
    const c = cos(a),
      s = sin(a),
      X = dx * c - dz * s,
      Z = dx * s + dz * c;
    let n = -1;
    for (const t of STEPS)
      n = max(
        n,
        (max(
          topAt(S.p.x + X * sp * t, S.p.z + Z * sp * t, t),
          archAt(S.p.x + X * sp * t, S.p.z + Z * sp * t),
        ) +
          45 -
          S.p.y) /
          (sp * t),
      );
    return n;
  });
  if (need[0] < steep * (turn ? 0.6 : 1)) return (turn = 0);
  let b = 0,
    best = 1e9;
  SIDE.forEach((a, i) => {
    // keep to the side that it has begun
    const c = max(need[i], steep * 0.5) + Math.abs(a) * 0.05 + (turn && a * turn < 0 ? 0.35 : 0);
    if (i && c < best) {
      best = c;
      b = a;
    }
  });
  return (turn = Math.sign(b));
}
