/* Start and pause */
import { $, cp } from '../core/util.js';
import { state } from '../core/state.js';
import { cam } from '../core/renderer.js';
import { AC, sound } from '../core/sound.js';

function ui(p) {
  $('menu').hidden = p;
  for (const i of ['left', 'right', 'bar', 'touch']) $(i).hidden = !p;
}
export function go() {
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
