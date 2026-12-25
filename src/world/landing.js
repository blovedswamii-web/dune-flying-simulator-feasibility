/* Landing pads and distance to the storm */
import { hypot } from '../core/util.js';
import { S, ST, state } from '../core/state.js';
import { city, gAt, station, wrap } from './terrain.js';
import { onStrip, strip } from './runway.js';
import { bigH } from './waves.js';

export const WADE = 0.6; // depth where an aircraft stands, m

export const onPad = () => onStrip(S.p.x, S.p.z) || (!state.sea && padNear());
const padNear = () =>
  hypot(wrap(S.p.x - station.x), wrap(S.p.z - station.z)) < 36 ||
  hypot(wrap(S.p.x - city.x), wrap(S.p.z - city.z)) < 64;
export const pad = (x, z) => {
  if (onStrip(x, z) && (!state.sea || S.p.y > strip().y - 1)) return strip().y;
  if (state.sea) return bigH(x, z) - WADE; // wheels stand on the sand under the water
  const d = hypot(wrap(x - station.x), wrap(z - station.z));
  return d < 35 ? station.y + 1.7 : hypot(wrap(x - city.x), wrap(z - city.z)) < 64 ? city.y + 1.7 : gAt(x, z);
};
export const stormEdge = () => hypot(wrap(S.p.x - ST.x), wrap(S.p.z - ST.z)) - ST.r;
