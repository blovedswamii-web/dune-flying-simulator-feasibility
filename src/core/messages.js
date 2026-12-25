/* Short on-screen messages */
import { $ } from './util.js';

let msgT;
export function say(t) {
  $('msg').textContent = t;
  $('msg').style.opacity = 1;
  clearTimeout(msgT);
  msgT = setTimeout(() => ($('msg').style.opacity = 0), 4200);
}
