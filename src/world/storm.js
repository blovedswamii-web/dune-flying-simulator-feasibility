/* Sandstorms */
import { calm, clamp, cos, exp, max, rnd, sin, ss } from '../core/util.js';
import { S, ST, WIND, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { wrap } from './terrain.js';
import { U, cam, scene } from '../core/renderer.js';
import { stormEdge } from './landing.js';
import { thunder } from '../core/sound.js';

export function callStorm(gap = 1300) {
  // the front starts upwind of the craft
  const a = ST.first ? 0 : (rnd() - 0.5) * 0.9;
  ST.first = false;
  const c = cos(a),
    s = sin(a),
    dx = WIND.x * c - WIND.z * s,
    dz = WIND.x * s + WIND.z * c;
  ST.r = 3200 + rnd() * 1500;
  ST.x = S.p.x - dx * (ST.r + gap);
  ST.z = S.p.z - dz * (ST.r + gap);
  ST.on = true;
  ST.left = 300;
  ST.warn = false;
}
export const toggleStorm = () => {
  if (state.sea) return; // storms belong to the desert
  if (ST.on) {
    ST.on = false;
    ST.left = 150;
    say('The storm is fading');
  } else {
    callStorm();
    say('Sandstorm rising upwind');
  }
};
export function stormTick(dt) {
  if (state.sea) {
    ST.on = false;
    ST.i = ST.near = ST.fl = 0;
    U.uSt.value.w = U.uFl.value.w = 0;
    scene.environmentIntensity = 1;
    return;
  }
  if (state.playing) {
    ST.left -= dt;
    if (ST.left < 0) {
      if (ST.on) {
        ST.on = false;
        ST.left = 100 + rnd() * 120;
      } else {
        callStorm(2200);
        say('Sandstorm on the horizon');
      }
    }
    ST.x += WIND.x * 19 * dt;
    ST.z += WIND.z * 19 * dt;
  }
  ST.i += clamp((ST.on ? 1 : 0) - ST.i, -dt / 14, dt / 9);
  const e = stormEdge(),
    y = S.p.y / 1500;
  ST.near = ST.i * ss(260, -260, e) * (1 - ss(0.72, 1.05, y / max(ST.i, 0.05)));
  if (state.playing && ST.on && !ST.warn && ST.near > 0.3) {
    ST.warn = true;
    say('You are in the storm. Climb, turn away, or hold on');
  }
  ST.flT -= dt;
  if (ST.flT < 0 && ST.i > 0.6) {
    ST.flT = 5 + rnd() * 9;
    const a = rnd() * 6.3,
      d = max(0, e) + 300 + rnd() * 700,
      b = Math.atan2(wrap(ST.z - S.p.z), wrap(ST.x - S.p.x)) + (rnd() - 0.5) * 1.1;
    U.uFl.value.set(S.p.x + cos(b) * d, 300 + rnd() * 400, S.p.z + sin(b) * d, 0);
    ST.fl = 1;
    if (state.playing) thunder(d);
  }
  ST.fl *= exp(-dt * 3.2);
  U.uFl.value.w = ST.fl * (calm ? 0.3 : 1.3);
  U.uSt.value.set(
    cam.position.x + wrap(ST.x - cam.position.x),
    cam.position.z + wrap(ST.z - cam.position.z),
    ST.r,
    ST.i < 0.01 ? 0 : ST.i,
  );
  scene.environmentIntensity = 1 - 0.5 * ST.near;
  // sand streams along the ground in gusts, and hardest in a storm
  U.uGust.value =
    0.3 + 0.25 * sin(U.uTime.value * 0.37) * sin(U.uTime.value * 0.13) + 1.3 * ST.i * ss(900, 0, e);
}
