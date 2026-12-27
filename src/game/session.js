/* Start and pause */
import { $, cp } from '../core/util.js';
import { S, state } from '../core/state.js';
import { Q } from '../aircraft/data.js';
import { nearDredge, parkCold } from './flight.js';
import { say } from '../core/messages.js';
import { cam } from '../core/renderer.js';
import { startEncounter } from './harrow-study.js';
import { scenario } from './lift-study.js';
import { AC, sound } from '../core/sound.js';

function ui(p) {
  $('menu').hidden = p;
  for (const i of ['left', 'right', 'bar', 'touch']) $(i).hidden = !p;
}
let first = true;
export function go() {
  if (first && Q.heli && !window.SWTEST && $('from').value == 'ground') {
    parkCold();
    say(`Hold Space to start the ${Q.name}`);
  }
  if (first && !state.sea && !window.SWTEST && $('from').value == 'dredge') nearDredge();
  if (first && !state.sea && !window.SWTEST && $('from').value == 'harrow') startEncounter();
  if (first && !state.sea && !window.SWTEST && /^lift/.test($('from').value)) scenario($('from').value[4]);
  first = false;
  $('fromL').hidden = true; // only the first flight has a choice of start
  sound();
  AC?.resume();
  state.playing = true;
  ui(true);
  document.activeElement?.blur();
  cp.copy(cam.position);
}
export function pause() {
  state.playing = false;
  $('go').textContent = 'Continue flight';
  ui(false);
  $('go').focus();
}
