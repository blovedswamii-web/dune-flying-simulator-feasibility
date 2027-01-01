/* Moving parts of the helicopters: rotors, tailplane, wheels, gun, sights, sticks */
import { I, S, state } from '../../core/state.js';
import { calm, clamp, exp, lerp, sin, ss } from '../../core/util.js';
import { U } from '../../core/renderer.js';
import { O, TU } from '../sirocco/tuning.js';
import { RO } from './config.js';
import { FOOT6, body6, guns6, levers6, main6, stab6, sticks6, tail6, wheels6 } from '../blackhawk.js';
import {
  FOOT7,
  barrel7,
  body7,
  gun7,
  lever7,
  main7,
  night7,
  rails,
  sight7,
  stab7,
  stick7,
  tail7,
  wheels7,
} from '../apache.js';

let roll = 0;
export function poseHeli(dt, name, mis) {
  const A = name == 'apache';
  if (!state.playing) {
    Object.assign(RO, { om: 1, th: 0.13, a: 0, b: 0, cone: 0.05, stab: 0.2 });
    RO.az = (RO.az + dt * TU.W0) % 6.2832;
    RO.taz = (RO.taz + dt * TU.tail.W) % 6.2832;
    S.gear = 1;
  }
  (A ? main7 : main6).pose(RO.az, RO.om * TU.W0, RO.th, RO.a, RO.b, RO.cone);
  (A ? tail7 : tail6).pose(
    RO.taz,
    RO.om * TU.tail.W,
    0.1 + 0.2 * clamp(RO.tt / TU.tail.max, -0.3, 1),
    0,
    0,
    0.01,
  );
  (A ? stab7 : stab6).rotation.x = RO.stab;
  const foot = A ? FOOT7 : FOOT6,
    k = 1 - exp(-dt * 8),
    T = U.uTime.value;
  if (S.landed) roll += S.v.length() * dt;
  (A ? wheels7 : wheels6).forEach((w, i) => {
    w.position.y = -foot + w.r + clamp((state.playing ? O.comp[i] : 0) - 0.16, -0.16, 0.3);
    w.rotation.x = -roll / w.r;
  });
  const px = clamp(I.pitch + (I.my || 0), -1, 1),
    rx = clamp(I.roll + (I.mx || 0), -1, 1);
  for (const o of A ? [stick7] : sticks6) {
    o.rotation.x = lerp(o.rotation.x, px * 0.22, k);
    o.rotation.z = lerp(o.rotation.z, -rx * 0.22, k);
  }
  for (const o of A ? [lever7] : levers6) o.rotation.x = lerp(o.rotation.x, clamp(RO.th * 1.6, 0, 0.5), k);
  if (A) {
    gun7.rotation.y = lerp(gun7.rotation.y, RO.gun[0], k);
    barrel7.rotation.x = lerp(barrel7.rotation.x, RO.gun[1], k);
    sight7.rotation.y = lerp(sight7.rotation.y, clamp(RO.gun[0], -1.6, 1.6), k);
    night7.rotation.y = lerp(night7.rotation.y, clamp(-rx * 0.5, -1.2, 1.2), k);
    rails.forEach((g, i) => (g.visible = i < mis));
  } else
    guns6.forEach((g, i) => {
      // each gun covers its own side and the front
      g.rotation.y = lerp(g.rotation.y, i ? Math.min(RO.gun[0], 0.06) : Math.max(RO.gun[0], -0.06), k);
      g.rotation.x = lerp(g.rotation.x, RO.gun[1], k);
    });
  const vb = calm ? 0 : clamp(S.amp, 0, 1.3);
  O.vib = vb * 0.8;
  const body = A ? body7 : body6;
  body.position.y = 0.006 * sin(2 * O.phase) * vb;
  body.rotation.z = 0.0008 * sin(T * 71) * vb * ss(0, 0.5, RO.om);
}
