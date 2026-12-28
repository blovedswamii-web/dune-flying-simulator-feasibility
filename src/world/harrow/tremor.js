/* Ground vibration: who shakes the sand, how strongly, and how well the ground carries it */
import { hypot } from '../../core/util.js';
import { wrap } from '../terrain.js';
import { clearAt } from './habitat.js';

/* Each source: x, z, power, rhythm 0-1, ground contact 0-1, range (m), id, and the thing itself */
export const sources = new Map();
export function tremor(id, x, z, power, rhythm, contact, range, thing = null) {
  if (power * contact < 0.004) return void sources.delete(id);
  const s = sources.get(id) || { id, age: 0 };
  Object.assign(s, { x, z, power, rhythm, contact, range, thing });
  sources.set(id, s);
}
/* Solid rock between the source and the animal stops most of the signal */
function carry(ax, az, dx, dz) {
  let c = 1;
  for (let i = 1; i < 8; i++) if (clearAt(ax + (dx * i) / 8, az + (dz * i) / 8) <= 0) c *= 0.55;
  return c;
}
/* One source, as it is heard from a place */
export function heard(s, x, z) {
  const dx = wrap(s.x - x),
    dz = wrap(s.z - z);
  return {
    s,
    q: ((s.power * s.rhythm * s.contact) / (1 + (hypot(dx, dz) / s.range) ** 2)) * carry(x, z, dx, dz),
  };
}
export function loudest(x, z, far) {
  let b = null,
    q = 0;
  for (const s of sources.values()) {
    const dx = wrap(s.x - x),
      dz = wrap(s.z - z),
      D = hypot(dx, dz);
    if (D > far) continue;
    const v = heard(s, x, z);
    if (v.q > q) {
      q = v.q;
      b = s;
    }
  }
  return b && { s: b, q };
}
