/* Radio: messages wait for each other, and only a pilot within range hears them */
import { hypot } from '../../core/util.js';
import { S, state } from '../../core/state.js';
import { say } from '../../core/messages.js';
import { wrap } from '../terrain.js';

const Q = [];
let t = 0;
export const log = []; // the last messages, for the panel and the tests
export function radio(o, text, first) {
  log.push(text);
  if (log.length > 60) log.shift();
  if (state.sea || !o || hypot(wrap(S.p.x - o.x), wrap(S.p.z - o.z)) > 9000) return;
  if (Q[Q.length - 1] == text) return;
  first ? Q.unshift(text) : Q.push(text);
  if (Q.length > 5) Q.splice(1, 1);
}
export function radioTick(dt) {
  t -= dt;
  if (t > 0 || !Q.length) return;
  say(Q.shift());
  t = Q.length ? 3.2 : 1;
}
export const quiet = () => (Q.length = 0);
