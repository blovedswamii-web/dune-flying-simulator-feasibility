/* Landing pads and distance to the storm */
import { hypot } from '../core/util.js';
import { S, ST, state } from '../core/state.js';
import { gAt, station, wrap } from './terrain.js';
import { onStrip, strip } from './runway.js';
import { pads } from './city/layout.js';
import { bigH } from './waves.js';
import { rigDeck } from './rig/plan.js';

export const WADE = 0.6; // depth where an aircraft stands, m

/* a solid deck below the aircraft: the runway, or over the sea also the rig. Far below them there is only water. */
export const onDeck = () =>
  state.sea
    ? (onStrip(S.p.x, S.p.z) && S.p.y > strip().y - 5) || rigDeck(S.p.x, S.p.z, S.p.y) != null
    : onStrip(S.p.x, S.p.z);
export const onPad = () => onDeck() || (!state.sea && padNear());
const deck = (x, z, y) => {
  for (const d of pads) if (y > d.y - 3 && hypot(wrap(x - d.x), wrap(z - d.z)) < d.r) return d;
};
const padNear = () =>
  hypot(wrap(S.p.x - station.x), wrap(S.p.z - station.z)) < 36 || !!deck(S.p.x, S.p.z, S.p.y);
export const pad = (x, z) => {
  if (onStrip(x, z) && (!state.sea || S.p.y > strip().y - 1)) return strip().y;
  if (state.sea) return rigDeck(x, z, S.p.y) ?? bigH(x, z) - WADE; // wheels stand on the sand under the water
  const d = hypot(wrap(x - station.x), wrap(z - station.z));
  return d < 35 ? station.y + 1.7 : (deck(x, z, S.p.y)?.y ?? gAt(x, z));
};
export const stormEdge = () => hypot(wrap(S.p.x - ST.x), wrap(S.p.z - ST.z)) - ST.r;
