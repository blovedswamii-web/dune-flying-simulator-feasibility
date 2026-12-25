/* Landing pads and distance to the storm */
import { hypot } from '../core/util.js';
import { S, ST } from '../core/state.js';
import { city, gAt, station, wrap } from './terrain.js';

export const onPad = () =>
  hypot(wrap(S.p.x - station.x), wrap(S.p.z - station.z)) < 36 ||
  hypot(wrap(S.p.x - city.x), wrap(S.p.z - city.z)) < 64;
export const pad = (x, z) => {
  const d = hypot(wrap(x - station.x), wrap(z - station.z));
  return d < 35 ? station.y + 1.7 : hypot(wrap(x - city.x), wrap(z - city.z)) < 64 ? city.y + 1.7 : gAt(x, z);
};
export const stormEdge = () => hypot(wrap(S.p.x - ST.x), wrap(S.p.z - ST.z)) - ST.r;
