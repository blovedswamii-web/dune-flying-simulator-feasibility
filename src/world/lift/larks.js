/* Larks: unmanned gliders with long beating wings. One flies over each dredge and looks for moving sand */
import { PI, clamp, cos, exp, hypot, max, min, sin, ss } from '../../core/util.js';
import { S } from '../../core/state.js';
import { U } from '../../core/renderer.js';
import { gAt, wrap } from '../terrain.js';
import { dredges } from '../dredge.js';
import { herd } from '../harrow/manager.js';
import { drovers, standby, storminess } from './fleet.js';
import { LC } from './config.js';
import { compass, threat } from './threat.js';
import { radio } from './radio.js';

export const larks = [];
export function buildLarks() {
  larks.length = 0;
  for (const d of dredges)
    larks.push({
      d,
      x: d.x + 900,
      z: d.z + 300 * d.i,
      y: d.base + 260,
      yaw: 1 + d.i,
      w: 0,
      v: 38,
      vy: 0,
      ro: 0,
      a: d.i * 2,
      R: 1300,
      h: 240,
      st: 'patrol',
      t: 0,
      eye: null, // the harrow that it looks at
      sure: 0,
      told: 0,
      flap: 0,
      beat: 0,
      s: d.i * 5 + 3,
    });
}
/* What it can see: raised, moving sand within its view. Dust and darkness make it blind */
export const sight = (L) =>
  3000 * (1 - 0.75 * storminess(L)) * (0.55 + 0.45 * ss(-0.05, 0.15, U.uDay.value.y));
function spot(L) {
  let b = null,
    q = sight(L);
  for (const h of herd) {
    let a = 0;
    for (const r of h.ridge) a = max(a, r.a);
    const D = hypot(wrap(h.x - L.x), wrap(h.z - L.z)),
      seen = q * clamp(a / 1.2, 0, 1); // a low ridge is only visible from near
    if (a > 0.25 && D < seen) {
      q = D;
      b = h;
    }
  }
  return b;
}
const T = { x: 0, z: 0 };
export function stepLarks(dt) {
  for (const L of larks) {
    const d = L.d,
      F = d.drover,
      s = storminess(L);
    L.t += dt;
    L.told -= dt;
    if ((L.look = (L.look || 0) - dt) < 0) {
      L.look = 0.5;
      const h = d.st == 'gone' ? null : spot(L);
      if (h) {
        L.eye = h;
        L.sure = min(1, L.sure + 0.13);
      } else {
        L.sure = max(0, L.sure - 0.03);
        if (!L.sure) L.eye = null;
      }
      const e = L.eye;
      if (e && L.sure > 0.6 && L.told < 0) {
        const t = threat(d),
          real = t && t.h == e,
          D = hypot(wrap(e.x - d.x), wrap(e.z - d.z)),
          dir = compass(wrap(e.x - d.x), wrap(e.z - d.z));
        if (real && !d.founder) {
          L.told = 25;
          radio(
            d,
            `Lark ${d.i + 1}: harrow, ${(D / 1000).toFixed(1)} km ${dir} of dredge ${d.i + 1}, there in ${Math.round(t.t)} s`,
            1,
          );
          d.alert = { h: e, by: 'lark' };
        } else if (!real && D < 2600) {
          L.told = 90;
          standby(d);
          radio(
            d,
            `Lark ${d.i + 1}: moving sand ${(D / 1000).toFixed(1)} km ${dir}. It does not come this way`,
          );
        }
      }
    }
    // where to fly
    L.st =
      s > 0.35 ? 'storm' : L.eye ? 'look' : F && /departing|transporting/.test(F.st) ? 'escort' : 'patrol';
    let want = L.h,
      v = 38;
    L.s += dt;
    if (L.st == 'look') {
      // it goes down and circles beside the ridge
      const h = L.eye,
        a = Math.atan2(wrap(L.z - h.z), wrap(L.x - h.x)) + 0.7;
      T.x = h.x + cos(a) * 380;
      T.z = h.z + sin(a) * 380;
      want = 170;
      v = 48;
    } else if (L.st == 'escort') {
      const a = L.s * 0.11;
      T.x = F.x + cos(a) * 420;
      T.z = F.z + sin(a) * 420;
      want = 340;
      v = 42;
    } else {
      // never the same circle: radius, height and direction change all the time
      L.R = 1450 + 480 * sin(L.s * 0.021) + 300 * sin(L.s * 0.053 + 1);
      L.h = 290 + 120 * sin(L.s * 0.017 + 2) + 40 * sin(L.s * 0.06);
      if (L.st == 'storm') {
        L.R = 700;
        L.h = 420;
        v = 50;
      }
      const busy = F && F.st != 'approaching' && F.st != 'dispatched';
      if (busy) {
        L.R = max(L.R, 1100);
        L.h = max(L.h, 330); // room for the Drover
      }
      const a = Math.atan2(wrap(L.z - d.z), wrap(L.x - d.x)) + 0.45;
      T.x = d.x + cos(a) * L.R;
      T.z = d.z + sin(a) * L.R;
      want = L.h;
    }
    let e = Math.atan2(-wrap(T.x - L.x), -wrap(T.z - L.z)) - L.yaw;
    e -= 2 * PI * Math.round(e / (2 * PI));
    // it gives way to aircraft and to the Drovers
    for (const o of [S.p, ...drovers]) {
      const dx = wrap(o.x - L.x),
        dz = wrap(o.z - L.z),
        D = hypot(dx, dz, (o.y - L.y) * 1.5),
        r = o == S.p ? 170 : 230;
      if (D < r) {
        const side = sin(L.yaw) * dz - cos(L.yaw) * dx;
        e += (side > 0 ? -1 : 1) * 1.6 * (1 - D / r);
        want += 60 * (1 - D / r) * (o.y > L.y ? -1 : 1);
      }
    }
    L.w += (clamp(e * 0.5, -0.24, 0.24) + 0.06 * s * sin(L.s * 2.3) - L.w) * (1 - exp(-dt * 1.2));
    L.yaw += L.w * dt;
    L.v += (v - L.v) * (1 - exp(-dt * 0.4));
    const up = clamp((gAt(L.x, L.z) + want - L.y) * 0.25, -6, 5);
    L.vy += (up - L.vy) * (1 - exp(-dt * 0.8));
    L.x -= sin(L.yaw) * L.v * dt;
    L.z -= cos(L.yaw) * L.v * dt;
    L.y = max(L.y + L.vy * dt, gAt(L.x, L.z) + 25);
    L.ro += (clamp(L.w * L.v * 0.13, -0.9, 0.9) - L.ro) * (1 - exp(-dt * 2));
    // it beats its wings to climb and to go fast, and glides when it can
    L.beat += (clamp(0.25 + L.vy * 0.3 + (v - 38) * 0.05) - L.beat) * (1 - exp(-dt));
    L.flap += dt * (3 + 9 * L.beat);
    // the crew decides
    const t = LC.auto && !d.founder && d.st != 'gone' && !d.yard && d.alert && threat(d);
    if (t && !d.hung && d.trip != 'yard') {
      d.trip = 'yard';
      d.wants = 1;
      d.alarm = 1;
      d.quiet = 100;
      radio(d, `Dredge ${d.i + 1}: we stop the drums. Send a Drover`);
      if (F) F.trip = 'yard';
    }
    if (!threat(d)) d.alert = null;
    if (d.yard || d.st == 'gone') d.trip = '';
  }
}
