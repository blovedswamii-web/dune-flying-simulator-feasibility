/* The four clamps: each hangs on its own cable, swings, steers itself to its socket, closes, and can fail */
import { clamp, exp, hypot, max, min, sin } from '../../core/util.js';
import { LUGS, LUGY } from '../dredge/model.js';
import { wrap } from '../terrain.js';
import { out } from './body.js';
import { HANG, LC, TRIES, WINCH } from './config.js';

const STOW = 3, // length of the cable when a clamp is home
  REACH = 3.2; // how far the guide arms can push a clamp to the side
/* q: in, down, seek, close, shut, up, fault */
export const makeClamps = () =>
  [0, 1, 2, 3].map((i) => ({
    i,
    q: 'in',
    len: STOW,
    x: 0,
    z: 0, // swing, seen from below the winch
    vx: 0,
    vz: 0,
    t: 0,
    jaw: 0, // 1 = closed
    tries: 0,
    fault: '',
    why: '',
    pace: 1,
    px: 0,
    py: 0,
    pz: 0,
    spin: 0,
  }));
const a = { x: 0, y: 0, z: 0 },
  s = { x: 0, y: 0, z: 0 };
export function drop(F, d, rand, storm) {
  for (const c of F.clamps) {
    if (c.q == 'shut') continue;
    Object.assign(c, { q: 'down', t: 0, pace: 0.86 + 0.26 * rand(), fault: '' });
    c.tries++;
    // a fault: set by hand in the panel, or by chance. Bad weather, a tilted dredge and hot machines make it likelier
    const risk = 0.025 + 0.12 * storm + 0.35 * (Math.abs(d.pi) + Math.abs(d.ro)) + 0.05 * d.warn;
    if (LC.fault == 'chance') {
      if (c.bad) c.fault = c.bad;
      else if (rand() < risk) {
        c.fault = ['jam', 'align', 'socket'][(rand() * 3) | 0];
        if (c.fault == 'socket') c.bad = 'socket'; // a broken socket stays broken
      }
    } else if (LC.fault != 'none' && c.i == LC.clamp) c.fault = LC.fault;
  }
}
export const WHY = {
  jam: 'winch jammed',
  align: 'clamp out of line',
  socket: 'socket damaged',
};
/* Moves all clamps. Returns true while something still moves */
export function stepClamps(F, body, dt, wind, storm) {
  let busy = false;
  for (const c of F.clamps) {
    c.t += dt;
    out(F, ...WINCH[c.i], a);
    out(body, LUGS[c.i][0], LUGY, LUGS[c.i][1], s);
    const tx = wrap(s.x - a.x),
      ty = a.y - s.y,
      tz = wrap(s.z - a.z),
      was = c.len;
    if (c.q == 'shut' || c.q == 'close') {
      // it holds the socket: from here on the socket gives its place
      c.x = tx;
      c.z = tz;
      c.vx = c.vz = 0;
      c.px = s.x;
      c.py = s.y;
      c.pz = s.z;
      if (c.q == 'close') {
        busy = true;
        c.jaw = min(1, c.jaw + dt / 2.4);
        if (c.fault == 'socket' && c.jaw > 0.6) fail(c, 'socket');
        else if (c.jaw >= 1) c.q = 'shut';
      }
      continue;
    }
    // a clamp of 30 tonnes on a long cable: a slow pendulum in the wind
    const L = max(c.len, 6),
      gust = 0.12 * LC.gust * (1 + 9 * storm);
    c.vx += (-9.81 * (c.x / L) - F.ax - 0.22 * c.vx + wind.x * gust + gust * sin(F.t * 1.3 + c.i * 1.9)) * dt;
    c.vz += (-9.81 * (c.z / L) - F.az - 0.22 * c.vz + wind.z * gust + gust * sin(F.t * 1.1 + c.i * 2.7)) * dt;
    if (c.q == 'down') {
      busy = true;
      const end = ty - 5;
      if (c.fault == 'jam' && c.len > HANG * 0.45) {
        if (c.t > 9) fail(c, 'jam');
      } else c.len = min(c.len + dt * 7 * c.pace * clamp((end - c.len) / 6, 0.12, 1), max(end, STOW));
      if (c.len > end - 0.3) ((c.q = 'seek'), (c.t = 0));
    } else if (c.q == 'seek') {
      busy = true;
      // guide arms push it over the socket. They are strong, but short
      const ox = c.fault == 'align' ? 1.7 : 0,
        far = hypot(tx, tz) > REACH;
      if (!far) {
        c.vx += ((tx + ox - c.x) * 3.2 - c.vx * 2.6) * dt;
        c.vz += ((tz - c.z) * 3.2 - c.vz * 2.6) * dt;
      }
      const e = hypot(c.x - tx, c.z - tz);
      c.err = e;
      if (e < 0.45) c.len = min(c.len + dt * 1.6, ty);
      else if (c.len > ty - 2.2) c.len -= dt;
      if (e < 0.45 && c.len >= ty - 0.05) {
        c.q = 'close';
        c.t = 0;
      } else if (c.t > 11) fail(c, 'align');
    } else if (c.q == 'up') {
      c.jaw = max(0, c.jaw - dt / 1.6);
      if (c.jaw < 0.3) c.len = max(STOW, c.len - dt * 8 * clamp((c.len - STOW + 1) / 6, 0.15, 1));
      if (c.back && c.len < c.back) {
        c.q = 'hold';
        c.back = 0;
      } else if (c.len <= STOW) c.q = 'in';
      else busy = true;
    } else if (c.q == 'fault') c.jaw = max(0, c.jaw - dt / 1.6);
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    const m = c.len * 0.45,
      r = hypot(c.x, c.z);
    if (r > m) {
      c.x *= m / r;
      c.z *= m / r;
    }
    if (c.q == 'in') {
      c.x *= exp(-dt * 3);
      c.z *= exp(-dt * 3);
    }
    c.px = a.x + c.x;
    c.pz = a.z + c.z;
    c.py = a.y - Math.sqrt(max(c.len * c.len - c.x * c.x - c.z * c.z, 1));
    c.spin += (c.len - was) * 0.8;
  }
  return busy;
}
function fail(c, why) {
  c.q = 'fault';
  c.why = why;
  c.t = 0;
}
/* Pulls a clamp back a little for a new attempt. A jammed winch often becomes free */
export function again(c, rand) {
  c.q = 'up';
  c.back = max(STOW + 1, c.len - 9);
  if (c.why == 'jam' && LC.fault == 'chance' && rand() < 0.3) c.bad = 'jam';
  c.t = 0;
}
export const recall = (F) => {
  for (const c of F.clamps) {
    c.back = 0;
    if (c.q != 'in') c.q = 'up';
  }
};
export const canRetry = (c) => c.tries < TRIES;
