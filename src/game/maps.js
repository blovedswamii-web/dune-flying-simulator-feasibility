/* Change between the two worlds */
import { $ } from '../core/util.js';
import { S, ST, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { blankTex as blank } from '../core/renderer.js';
import { U } from '../core/renderer.js';
import { seaOn, seaPhase } from '../world/waves.js';
import { setTime, tod } from '../world/time.js';
import { cA, cV, whirl } from '../effects/sand.js';
import { spawn } from './flight.js';

export const worlds = { desert: [], sea: [] }; // the scenery of each world, filled at start-up
let keep = null;
export function setMap(k) {
  const sea = k == 'sea';
  keep = keep || { n: U.uN.value, d: U.uD.value };
  seaOn(sea);
  worlds.desert.forEach((o) => (o.visible = !sea));
  worlds.sea.forEach((o) => (o.visible = sea));
  whirl.visible = !sea;
  U.uN.value = sea ? blank : keep.n;
  U.uD.value = sea ? blank : keep.d;
  U.uSea.value = sea ? 1 : 0;
  U.uDuC.value.set(...(sea ? [0.78, 0.84, 0.86] : [0.72, 0.48, 0.31]));
  U.uStC.value.set(...(sea ? [0.3, 0.34, 0.36] : [0.7, 0.43, 0.255]));
  Object.assign(ST, { on: false, i: 0, left: sea ? 200 : 40, near: 0 });
  cV.forEach((v) => (v[3] = 0));
  cA.fill(0);
  $('map').value = sea ? 'sea' : 'desert';
  $('bstorm').textContent = sea ? 'Squall' : 'Storm';
  setTime(tod);
  spawn();
  seaPhase();
  S.dead = 0;
}
export const nextMap = () => {
  setMap(state.sea ? 'desert' : 'sea');
  say(state.sea ? 'Orrin, the ocean world. Watch the horizon' : 'Tevaar, the desert world');
};
