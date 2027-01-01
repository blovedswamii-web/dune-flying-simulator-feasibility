/* Flight physics of the ornithopters, the Sirocco and the Khamsin: a rigid body that only forces and torques move.
   The wing forces are averages over a wingbeat. The same six wing commands drive the physics and the animation. */
import * as THREE from 'three';
import { topAt, wayOut } from './avoid.js';
import {
  $,
  PI,
  V3,
  abs,
  calm,
  clamp,
  cos,
  eul,
  exp,
  hypot,
  lerp,
  max,
  min,
  rnd,
  sin,
  ss,
} from '../core/util.js';
import { S, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { gAt, wet as brine } from '../world/terrain.js';
import { bigH, rollH } from '../world/waves.js';
import { onDeck, onPad, pad } from '../world/landing.js';
import { Q } from '../aircraft/data.js';
import { O, TU } from '../aircraft/sirocco/tuning.js';
import { thump, whine } from '../core/sound.js';
import { cabin } from '../world/lift/crew.js';
import { autorotate, resetHeli, stepHeli } from './helicopter.js';

const G = 9.81;
const F = V3(),
  Tq = V3(), // torque in body axes
  up = V3(),
  fw = V3(),
  rt = V3(),
  air = V3(),
  vb = V3(),
  r = V3(),
  v = V3(),
  a = V3(),
  Yw = V3(),
  wt = V3(),
  Iw = V3(),
  qi = new THREE.Quaternion(),
  dq = new THREE.Quaternion(),
  gust = V3(),
  anchor = V3();
let offT = 0,
  downT = 0,
  idleT = 0,
  gUse = 0,
  anchored = false,
  warned = 0;

export function resetOrni(cold = false) {
  Object.assign(O, {
    sys: cold ? 0 : 2,
    boot: cold ? 0 : 1,
    f: cold ? 0 : TU.hz,
    A: cold ? 0 : TU.amp * 0.9,
  });
  Object.assign(O, {
    n: cold ? 0 : 1,
    hover: false,
    gearT: cold ? 1 : 0,
    cond: 1,
    inc: 0.1,
    kap: 0,
    rel: 9,
    air: 1,
  });
  O.comp.fill(0);
  O.ang.fill(0);
  S.fold = S.gear = cold ? 1 : 0;
  S.glide = false;
  S.mode = S.hm = S.tuck = S.flare = S.jt = S.gld = 0;
  S.hs = S.hy = null;
  offT = downT = idleT = 0;
  anchored = false;
  gust.set(0, 0, 0);
  if (Q.rotor) {
    O.gearT = 1;
    resetHeli(cold);
  }
}
export const toggleHover = () => {
  if (S.landed) return say('Hover assistance works in the air');
  O.hover = !O.hover;
  S.glide = false;
  S.hs = S.hy = null;
  anchored = false;
  say(O.hover ? 'Hover assistance on: slowing to a hover' : 'Hover assistance off');
};
export const toggleGear = () => {
  if (S.landed) return say('The landing gear is locked on the ground');
  if (Q.rotor) return say('The wheels of this helicopter do not fold');
  O.gearT = O.gearT ? 0 : 1;
  O.gearHand = true;
  whine(O.gearT ? 0.7 : 1);
  say(O.gearT ? 'Landing gear down' : 'Landing gear up');
};
export const toggleWingLock = () => {
  if (Q.rotor) return autorotate();
  if (S.glide) {
    S.glide = false;
    S.hs = S.hy = null;
    return say('Wings unlocked: building up the beat');
  }
  if (S.landed) return say('Fly first, then glide');
  if (S.ias < TU.vGlide)
    return say(`Too slow to glide. Reach ${Math.round(TU.vGlide * 0.36) * 10} km/h first`);
  S.glide = true;
  O.hover = false;
  say('Gliding: wings locked. Push F or Space to beat again');
};
/* Prepare the approach: hover assistance and wheels down, or leave again */
export const landHeli = () => {
  if (S.landed) return say('Hold Space to lift off');
  const on = !O.hover;
  O.hover = on;
  O.gearT = on ? 1 : 0;
  S.glide = false;
  anchored = false;
  S.hy = null;
  S.hs = on ? null : 30;
  O.away = on ? 0 : 9;
  say(on ? 'Slowing to a hover. Hold Ctrl or ↓ to descend' : 'Leaving the hover');
};

/* Power system: cold, start, run, shut down */
/* Messages during the start */
const START = ['Hydraulic pressure: wing locks open', 'Wings unfold', 'Wingbeat starts'];
const START_H = [
  'Battery and auxiliary power',
  'Engine 1 and engine 2 start',
  'Rotor brake off: the rotor turns',
];
function systems(dt, col) {
  const words = Q.rotor ? START_H : START;
  const was = O.boot;
  if (!S.landed) {
    if (O.sys != 2) O.sys = 2;
    O.boot = min(1, O.boot + dt);
    downT = idleT = 0;
    return;
  }
  if (O.sys == 0 && col > 0.2) {
    O.sys = 1;
    say('Starting: electrical power');
    whine(1.4);
  } else if (O.sys == 3 && col > 0.2) O.sys = 1;
  if (O.sys == 1) {
    O.boot += dt / TU.boot[0];
    const pass = (t) => was < t && O.boot >= t;
    if (pass(0.17)) (say(words[0]), thump(1.2));
    if (pass(0.34)) (say(words[1]), whine(0.6));
    if (pass(0.62)) (say(words[2]), thump(Q.rotor ? 0.7 : 2));
    if (O.boot >= 1) {
      O.boot = 1;
      O.sys = 2;
      idleT = 0;
      say('Ready. Hold Space to lift off');
    }
  }
  if (O.sys == 2) {
    downT = col < -0.3 ? downT + dt : 0;
    idleT = col > 0.05 ? 0 : idleT + dt;
    if (downT > 1.2 || idleT > 45) {
      O.sys = 3;
      say('Shutting down');
    }
  }
  if (O.sys == 3) {
    O.boot -= dt / TU.boot[1];
    if (O.boot <= 0) {
      O.boot = 0;
      O.sys = 0;
      thump(1);
    }
  }
  // the crew repairs the aircraft on a pad
  if (onPad()) O.cond = min(1, O.cond + dt * 0.04);
}

/* env: wind, turbulence, storm. crash and kick come from the common flight file */
let brushed = 0; // time of the last light touch
const tookBy = () =>
  bigH(S.p.x, S.p.z) - rollH(S.p.x, S.p.z) > 40 ? 'The great wave took you' : 'A wave took you';
export function stepOrni(dt, I, env, crash, kick) {
  if (S.mode == 1) O.hover = true; // older name for the landing mode
  S.mode = 0;
  const assist = $('assist').checked,
    m = TU.mass + TU.person * cabin.aboard,
    W = m * G,
    T = env.T,
    col = S.col || 0,
    boost = S.landed ? 0 : I.boost;
  systems(dt, col);
  if (Q.rotor) return stepHeli(dt, I, env, crash, kick);
  const run = O.sys == 2;
  S.fold = 1 - ss(0.3, 0.62, O.boot);
  up.set(0, 1, 0).applyQuaternion(S.q);
  fw.set(0, 0, -1).applyQuaternion(S.q);
  rt.set(1, 0, 0).applyQuaternion(S.q);
  qi.copy(S.q).invert();
  // random gusts, slow and fast
  const k = exp(-dt * 0.9),
    ga = env.tb * TU.turb * 1.5 * Math.sqrt(1 - k * k);
  if (!S.landed)
    gust.set(
      gust.x * k + (rnd() - 0.5) * 3.4 * ga,
      gust.y * k + (rnd() - 0.5) * 2.2 * ga,
      gust.z * k + (rnd() - 0.5) * 3.4 * ga,
    );
  else gust.set(0, 0, 0);
  air.copy(S.v).sub(env.wind).sub(gust);
  const V = air.length();
  vb.copy(air).applyQuaternion(qi);
  const al = V > 4 ? Math.atan2(-vb.y, max(-vb.z, 0.5)) : 0,
    be = V > 4 ? Math.atan2(vb.x, max(abs(vb.z), 2)) : 0,
    fast = ss(15, 48, -vb.z),
    q = 0.5 * 1.18 * V * V;
  O.fast = fast;
  S.alpha = al;
  S.ias = V;
  S.fast = fast;
  eul.setFromQuaternion(S.q);
  const pit = eul.x,
    yaw = eul.y,
    bank = eul.z,
    sy = sin(yaw),
    cy = cos(yaw),
    vf = -S.v.x * sy - S.v.z * cy, // speed over the ground: forward and to the right
    vr = S.v.x * cy - S.v.z * sy;
  S.bankC = bank;

  /* ---- pilot and flight computer: which attitude and how much lift ---- */
  const my = I.my || 0,
    mx = I.mx || 0,
    push = abs(I.pitch) > 0.05,
    side = clamp(I.roll + mx, -1, 1),
    slide = abs(side) > 0.05;
  O.rel = push || slide || abs(my) > 0.05 ? 0 : O.rel + dt;
  if (S.glide && (S.landed || V < TU.vGlide * 0.75 || col > 0.2 || (boost > 0.4 && S.gld > 0.6))) {
    S.glide = false;
    S.hs = S.hy = null;
    if (!S.landed) say('Wings unlocked: building up the beat');
  }
  S.gld = lerp(S.gld || 0, S.glide ? 1 : 0, 1 - exp(-dt * 2.6));
  if (O.hover && push && I.pitch < 0 && vf > 23) O.hover = false; // it flies on: hover becomes forward flight
  O.away = max(0, (O.away || 0) - dt);
  if (push || col || S.landed) O.away = 0;
  // ground ahead
  let esc = 0,
    pull = false;
  const agl = max(S.agl, 0),
    nMax =
      TU.maxLift *
      (1 + TU.power * boost) *
      (0.75 + 0.25 * O.cond) *
      (1 - 0.14 * env.sn) *
      (1 - 0.35 * S.tuck);
  if (assist && !S.landed) {
    const vh = hypot(S.v.x, S.v.z);
    if (vh > 1.2 && vh <= 6 && col >= 0) {
      // slow: only the few metres in front, so that it does not drift into a slope
      for (const t of [0.7, 1.5, 3])
        esc = max(esc, (gAt(S.p.x + S.v.x * t, S.p.z + S.v.z * t, t) + Q.foot + 2.5 - S.p.y) / t);
      esc = clamp(esc, 0, 5);
    }
    if (vh > 6) {
      let n = -1;
      for (const t of [1, 2, 3.5, 5.5, 8, 12]) {
        const d = max(vh, 28) * t,
          g =
            (t > 3.6 || vh < 14 ? gAt : topAt)(S.p.x + (S.v.x / vh) * d, S.p.z + (S.v.z / vh) * d, t) +
            min(38, 15 * t) * ss(8, 24, vh);
        n = max(n, (g - S.p.y) / d);
      }
      esc = clamp(n * vh, 0, 17);
    }
    // height needed to stop the descent, with the lift that it really has
    const sink = max(0, -S.v.y);
    pull = sink > 9 && agl < 26 + sink * 1.5 + (sink * sink) / (2 * G * max(0.45, nMax * 0.9 - 1));
  }
  const gm = pull ? max(0, my) : my * (S.glide ? 0.55 : lerp(0.42, my < 0 ? 1.12 : 0.75, fast)); // flight path that the pilot points at
  const cda = lerp(TU.cda, TU.cdaGlide, max(S.gld, S.tuck * 0.8)),
    dragA = (0.5 * 1.18 * cda) / m;
  let pT = 0, // wanted attitude: positive is nose up, and left bank
    bT = 0,
    kT = 0,
    nT = 0; // wanted lift, in weights
  if (assist) {
    if (S.glide) {
      pT = -0.05 + I.pitch * 0.3 + gm;
      S.hs = S.hy = null;
    } else {
      let need; // forward acceleration
      if (push) {
        need = -I.pitch * (I.pitch < 0 ? lerp(...TU.fwd, fast) : vf < -13 ? 0 : lerp(...TU.brake, fast));
        S.hs = null;
      } else {
        // momentum lasts for a moment, then the stabilisation works
        const ease = ss(0.1, 1.3, O.rel);
        if (S.hs === null || S.hs === undefined || O.rel < 0.3) S.hs = O.hover ? 0 : vf;
        if (O.away > 0) S.hs = max(S.hs, 45);
        if (O.hover) need = clamp(-vf * 0.42 * TU.hold, -4.4, 4.4);
        else if (abs(S.hs) < 11 && !O.away) need = -vf * 0.05;
        else need = clamp((S.hs - vf) * 0.5, -4, 3.2);
        need = need * ease + dragA * vb.z * -abs(vb.z) * (O.hover || abs(S.hs) > 11 ? 1 : 0.4);
      }
      if (boost > 0.3 && !push && !O.hover) S.hs = max(S.hs || 0, vf);
      need -= S.jt * TU.aux * (push || O.hover ? 0 : 1);
      const lean = Math.atan(clamp(need / G / clamp(1 - (S.lw || 0), 0.55, 1.2), -0.66, 0.66));
      pT = -lean * 0.74 + gm * lerp(0.75, 0.85, fast);
      kT = lean * 0.3;
    }
    // sideways: slide at low speed, a leaning turn at high speed
    const vh = hypot(S.v.x, S.v.z),
      av = !slide && !S.landed && vh > 25 ? wayOut(dt, S.v.x / vh, S.v.z / vh, vh, S.glide ? 0.02 : 0.2) : 0;
    if (slide)
      bT =
        -side *
        lerp(
          TU.slide * clamp((1 - (Math.sign(side) * vr) / TU.vSide) * 3, -1, 1),
          S.glide ? 0.75 : TU.turn,
          fast,
        );
    else if (av) bT = -av * 0.8;
    else {
      const hold = O.hover ? 0.5 * TU.hold : 0.24;
      bT = (-clamp(-vr * hold, -3.2, 3.2) / G) * (1 - fast) * ss(0.1, 1.1, O.rel);
    }
    // hover: come back softly to the same place
    if (O.hover && !push && !slide && hypot(S.v.x, S.v.z) < 2.5 && O.rel > 2) {
      if (!anchored) (anchor.copy(S.p), (anchored = true));
      const ex = anchor.x - S.p.x,
        ez = anchor.z - S.p.z;
      if (hypot(ex, ez) > 60) anchored = false;
      else {
        const ef = clamp(-ex * sy - ez * cy, -9, 9),
          er = clamp(ex * cy - ez * sy, -9, 9);
        pT -= ef * 0.0065 * TU.hold;
        bT -= er * 0.0065 * TU.hold;
      }
    } else anchored = false;
    // height
    let vt;
    if (S.hy === null || S.hy === undefined || abs(S.hy - S.p.y) > 25)
      S.hy = S.p.y + clamp(S.v.y, -12, 9) * 0.9;
    if (col > 0) vt = TU.climb * col * (1 + TU.climbB * boost);
    else if (col < 0) vt = max(TU.sink * col, -(0.75 + TU.flare * agl));
    else if (abs(gm) > 0.04 && vf > 8) vt = clamp(vf * Math.tan(clamp(gm, -1.15, 0.9)), -75, TU.vyMax);
    else vt = clamp((S.hy - S.p.y) * 0.55, -3.5, 3.5);
    if (O.away > 0) vt = max(vt, 4);
    if (esc > 0.3) {
      vt = max(vt, esc + 1.5);
      if (esc > 11 && vf > 24) pT = max(pT, 0.22); // too steep for this speed: slow down
    }
    if (pull) vt = max(vt, 2);
    if (col || abs(gm) > 0.04 || esc > 0.3 || pull) S.hy = S.p.y + S.v.y * 0.7;
    const az = clamp(
      (vt - S.v.y) * TU.azK,
      -7.5,
      S.v.y < -7 || esc > 0.3 ? 11 : S.landed || agl < 3 ? 2.6 : TU.azUp,
    );
    nT = (1 + az / G) / max(up.y, 0.45);
    if (S.landed && col <= 0) nT = 0;
    S.pow = clamp(O.n / TU.maxLift);
  } else {
    // simulation mode: the pilot holds the power, and the stick asks for a rate of turn
    if (!S.landed || col > 0) S.pow = clamp(S.pow + col * dt * 0.42);
    else if (S.landed) S.pow = max(0, S.pow - dt * 0.5);
    nT = S.pow * TU.maxLift * (1 + TU.power * boost);
    kT = -I.pitch * 0.13;
    if (S.landed && S.pow < 0.05) nT = 0;
  }
  if (S.glide || !run) nT = 0;
  // lift that the moving air already gives
  const lUp = S.lw || 0;
  const ge = 1 + 0.18 * exp(-agl / 6); // the ground holds the air below the wings
  nT = clamp((nT - lUp) / ge, S.glide ? 0 : S.landed ? 0 : 0.12, nMax);

  /* ---- wing system: the beat has inertia, the stroke answers faster ---- */
  const spin = ss(0.6, 1, O.boot);
  let fT = S.glide
    ? 0
    : S.landed && nT < 0.05
      ? TU.hzIdle * spin
      : TU.hz * clamp(0.62 + 0.38 * nT, 0.6, TU.hzMax / TU.hz);
  fT = max(fT, boost > 0.2 && !S.glide ? lerp(fT, TU.hzMax, 0.75) : 0);
  if (!run) fT = TU.hzIdle * spin * spin;
  O.f += (fT - O.f) * (1 - exp(-dt * TU.spin[fT > O.f ? 0 : 1]));
  O.f = max(O.f, 0);
  const rel = O.f / TU.hz,
    aT =
      S.glide || rel < 0.02
        ? 0
        : S.landed && nT < 0.05
          ? TU.amp * 0.6 * spin
          : clamp((TU.amp * Math.sqrt(max(nT, 0))) / max(rel, 0.08), 0.1, TU.amp * 1.45);
  O.A += (aT - O.A) * (1 - exp(-dt * 8));
  O.phase += 2 * PI * O.f * dt;
  const flat = S.landed && nT < 0.05; // idle on the ground: blades at flat pitch
  const n = ((rel * O.A) / TU.amp) ** 2 * (flat ? 0.12 : 1);
  O.n += (n - O.n) * (1 - exp(-dt * 14));
  O.load = O.n / TU.maxLift;
  // wear: long overload and hard loads
  if (!S.landed && O.load > 1.02) O.cond = max(0.2, O.cond - dt * 0.006 * (O.load - 1) * 10);
  if (O.cond < 0.5 && T > warned) {
    warned = T + 25;
    say('Wing system worn: land on a pad for repairs');
  }
  S.phase = O.phase;
  S.hz = O.f;
  S.amp = O.A / TU.amp;
  S.hov = 1 - fast;
  S.eff = S.effC = O.load * 1.05;
  S.th = O.n * W;

  /* ---- forces ---- */
  F.set(0, 0, 0);
  const lift = O.n * W * ge;
  O.kap = lerp(O.kap, kT, 1 - exp(-dt * 6));
  F.addScaledVector(up, lift * cos(O.kap) * (1 + 0.045 * cos(2 * O.phase) * min(1, S.amp)));
  F.addScaledVector(fw, lift * sin(O.kap));
  // the wings as fixed wings: the joints set the blade angle, and in a glide the attitude sets it
  const dv = S.tuck,
    share = lerp(0.5, 1, S.gld),
    want = min(0.75, (0.32 * W) / max(q * TU.area * share, 1)) / 4.6,
    incT = S.glide ? 0.1 : clamp(want - al, -0.4, 0.55);
  O.inc = lerp(O.inc, incT, 1 - exp(-dt * 5));
  const aw = al + O.inc,
    st = 0.31,
    cl = 4.6 * clamp(aw, -st, st) * (abs(aw) > st ? max(0.3, 1 - (abs(aw) - st) * 2) : 1) * (1 - 0.55 * dv),
    L = S.landed ? 0 : clamp(q * TU.area * share * cl, -1.2 * W, 3.4 * W);
  S.stall = 0.8 * S.gld * ss(st - 0.03, st + 0.05, aw);
  if (V > 4) {
    a.copy(air).divideScalar(V);
    v.crossVectors(rt, a).normalize();
    F.addScaledVector(v, L);
    S.lw = clamp((L * v.y) / W, -0.6, 1.2);
    const cd =
      cda +
      0.052 * TU.area * share * cl * cl +
      1.5 * S.gear +
      8 * (S.flare || 0) +
      2.2 * max(0, abs(al) - 0.35) * 10;
    F.addScaledVector(a, -q * cd);
    F.addScaledVector(rt, -q * 9 * be);
    F.addScaledVector(up, clamp(q * 5 * al * (S.glide ? 0 : 1), -0.35 * W, 0.35 * W)); // broad body
  } else S.lw = 0;
  S.jt = lerp(S.jt || 0, boost * (S.glide ? 0 : 1) * ss(17, 9, esc), 1 - exp(-dt * 1.8));
  F.addScaledVector(fw, S.jt * TU.aux * m);
  F.y -= W;
  if (!S.landed) {
    // beating wings never push quite evenly: it floats and drifts a little, more in rough air
    const j = m * (0.22 + 0.1 * env.tb) * TU.turb * (calm ? 0.3 : 1) * (1 - 0.6 * fast) * (1 - S.gld * 0.8);
    F.x += j * (sin(T * 0.71) + 0.7 * sin(T * 1.63 + 2));
    F.z += j * (sin(T * 0.59 + 1) + 0.7 * sin(T * 1.37));
    F.y += j * 1.5 * lerp(0.4, 1, ss(1, 12, agl)) * (sin(T * 1.13 + 0.5) + 0.6 * sin(T * 2.41));
  }

  /* ---- control torque ---- */
  const lvl = V3(cos(yaw), 0, -sin(yaw)).applyQuaternion(qi); // level axis: pitch without a turn
  Yw.set(0, 1, 0).applyQuaternion(qi);
  if (assist) {
    const lp = lerp(...TU.pitchR, fast), // it answers more slowly at high speed
      lr = lerp(...TU.rollR, fast),
      pr = clamp((pT - pit) * TU.att[0], -lp, lp);
    wt.copy(lvl).multiplyScalar(pr);
    wt.z += clamp((bT - bank) * TU.att[1], -lr, lr);
    let yr = -I.yaw * lerp(...TU.yawR, fast);
    if (cos(bank) > 0.1) yr += ((G * Math.tan(clamp(bank, -1.15, 1.15))) / max(V, 18)) * ss(12, 32, V);
    yr -= clamp(be, -0.5, 0.5) * 1.3 * fast;
    wt.addScaledVector(Yw, yr);
  } else {
    wt.set((I.pitch * 0.9 + my * 1.1) * lerp(1, 0.7, fast), 0, -side * lerp(1.7, 1.2, fast));
    wt.addScaledVector(lvl, -(pit + 0.02) * 0.35).addScaledVector(
      Yw,
      -I.yaw * lerp(1.4, 0.4, fast) - be * 0.7 * fast,
    );
    wt.z -= bank * 0.3 * (slide ? 0 : 1);
    if (abs(bank) > 0.03)
      wt.addScaledVector(Yw, ((G * Math.tan(clamp(bank, -1, 1))) / max(V, 22)) * 0.8 * ss(16, 40, V));
  }
  if (!calm && !S.landed) {
    // small, restless corrections
    const j = 0.03 * (1 - 0.6 * fast) * TU.turb;
    wt.x += j * (sin(T * 1.9) + 0.6 * sin(T * 4.3 + 1));
    wt.z += j * 1.2 * (sin(T * 1.45 + 2) + 0.6 * sin(T * 3.7));
    wt.y += j * 0.6 * sin(T * 0.83);
  }
  const kw = TU.stab * lerp(...TU.rotor, fast) * (assist ? 1 : 0.55),
    Tx = TU.ix * (wt.x - S.w.x) * kw,
    Ty = TU.iy * (wt.y - S.w.y) * kw,
    Tz = TU.iz * (wt.z - S.w.z) * kw,
    auth = O.n * W + min(q * TU.area * 0.3, W * 0.9); // beating wings, or the air over them
  // share the wanted torque between the six wings, within their limits
  const s = O.ang,
    kr = 1 - exp(-dt * 16),
    au = max(auth, 0.02 * W),
    lim = S.landed ? 0.12 : 1;
  s[0] = lerp(s[0], clamp(Tz / (au * TU.arm), -0.42, 0.42) * lim, kr); // left and right lift
  s[1] = lerp(s[1], clamp(Tx / (au * TU.lever), -0.55, 0.55) * lim, kr); // front and rear lift, and wings forward or back
  s[2] = lerp(s[2], clamp(Ty / (au * TU.arm), -0.34, 0.34) * lim, kr); // stroke tilted forward on one side
  let ac = 0;
  for (const w of O.w) {
    const e = w.s * s[0] + (1 - w.k) * s[1] * 0.42;
    w.j += (rnd() - 0.5) * dt * 6 * env.tb * TU.turb - w.j * dt * 5;
    ac += abs(e - w.lift);
    w.lift = e;
    w.A = clamp(Math.sqrt(max(0.05, 1 + e)) + w.j * 0.25, 0.3, 1.5);
    w.sw = -s[1] * 0.3 - w.s * s[2] * 0.5;
    w.tilt = e * 0.35 - (O.kap + w.s * s[2]) * 0.9;
  }
  O.act = lerp(O.act, min(1, (ac / max(dt, 1e-3)) * 0.12 + abs(S.fold - (S.foldL ?? S.fold)) * 200), 0.05);
  S.foldL = S.fold;
  Tq.set(s[1] * auth * TU.lever, s[2] * auth * TU.arm, s[0] * auth * TU.arm);
  // the air damps the rotation, and the tail turns the nose into the wind
  Tq.x -=
    S.w.x * (TU.damp[0] + q * TU.dampQ[0]) + q * TU.tail[0] * clamp(al, -0.6, 0.6) * (S.glide ? 1 : 0.2);
  Tq.y -= S.w.y * (TU.damp[1] + q * TU.dampQ[1]) + q * TU.tail[1] * clamp(be, -0.6, 0.6);
  Tq.z -= S.w.z * (TU.damp[2] + q * TU.dampQ[2]);
  if (!S.landed) {
    const t = env.tb * TU.turb * 2600 * (1 + V / 60);
    Tq.x += t * sin(T * 3.1 + S.p.x * 0.02);
    Tq.z += t * 1.2 * sin(T * 2.2 + 1 + S.p.z * 0.02);
  }

  /* ---- legs: four springs with dampers ---- */
  const gear = S.gear,
    reach = lerp(TU.reach, Q.foot + 0.2, gear),
    kS = W / 4 / 0.2,
    cS = 2 * 0.62 * Math.sqrt((kS * m) / 4);
  let touch = 0,
    legF = 0;
  for (let i = 0; i < 4; i++) {
    const [fx, fz] = TU.feet[i],
      kx = gear > 0.5 ? 1 : 0.5;
    r.set(fx * kx, -reach, fz * kx).applyQuaternion(S.q);
    const h = pad(S.p.x + r.x, S.p.z + r.z),
      pen = h - (S.p.y + r.y);
    O.comp[i] = max(0, pen);
    if (pen <= 0) continue;
    v.copy(S.w).applyQuaternion(S.q).cross(r).add(S.v); // speed of the foot
    const N = clamp(kS * pen + (pen > 0.5 ? kS * 7 * (pen - 0.5) : 0) - cS * v.y, 0, 7 * W);
    touch++;
    legF += N;
    const hs = hypot(v.x, v.z),
      fr = min((state.sea && !onDeck() ? 0.35 : 0.75) * N, (hs * m * 3) / 4) / max(hs, 1e-3);
    a.set(-v.x * fr, N, -v.z * fr);
    F.add(a);
    Tq.add(r.cross(a).applyQuaternion(qi));
  }

  /* ---- motion ---- */
  const was = S.v.y;
  F.divideScalar(m);
  S.v.addScaledVector(F, dt);
  gUse = lerp(gUse, (F.x * up.x + (F.y + G) * up.y + F.z * up.z) / G, 1 - exp(-dt * 30));
  S.g = gUse;
  Iw.set(TU.ix * S.w.x, TU.iy * S.w.y, TU.iz * S.w.z);
  a.copy(S.w).cross(Iw);
  S.w.x += ((Tq.x - a.x) / TU.ix) * dt;
  S.w.y += ((Tq.y - a.y) / TU.iy) * dt;
  S.w.z += ((Tq.z - a.z) / TU.iz) * dt;
  S.ctl.set(s[1], s[2], s[0]).multiplyScalar(2);
  // at rest: the claws grip, so that it does not creep down a slope
  if (touch > 2 && O.n < 0.35 && hypot(S.v.x, S.v.z) < 0.3) S.v.x = S.v.z = 0;
  dq.setFromEuler(new THREE.Euler(S.w.x * dt, S.w.y * dt, S.w.z * dt, 'XYZ'));
  S.q.multiply(dq).normalize();
  S.p.addScaledVector(S.v, dt);
  const gy = pad(S.p.x, S.p.z);
  S.agl = max(0, S.p.y - Q.foot - gy);

  /* ---- flight shape for the wings and the display ---- */
  const dive = !S.landed && !S.glide ? ss(-0.42, -0.85, pit) * ss(22, 42, V) * (pull ? 0 : 1) : 0;
  S.tuck = lerp(S.tuck || 0, dive, 1 - exp(-dt * 2.4));
  const brake =
    !S.landed && !S.glide && vf > 7
      ? ss(0.13, 0.36, pit) * ss(6, 18, vf) * (I.pitch > 0.3 || O.hover ? 1 : 0.4)
      : 0;
  S.flare = lerp(
    S.flare || 0,
    max(brake, ss(-14, -30, S.v.y) * (1 - S.tuck) * (S.glide ? 0 : 1)),
    1 - exp(-dt * 4),
  );
  const hv = (O.hover || abs(vf) < 14) && V < 18 && !S.landed ? 1 : 0;
  S.hm = clamp((S.hm || 0) + clamp(hv - (S.hm || 0), -dt / 0.8, dt / 0.8));
  O.mode = S.landed
    ? ['Cold', 'Starting', touch && O.n > 0.4 ? 'Lift-off' : 'Idle', 'Shut down'][O.sys]
    : S.glide
      ? 'Glide'
      : dive > 0.4
        ? 'Dive'
        : boost > 0.4
          ? 'High power'
          : hv && O.hover
            ? agl < 25 && col < 0
              ? 'Landing'
              : 'Hover hold'
            : hv
              ? 'Hover'
              : fast > 0.9
                ? 'Cruise'
                : 'Forward flight';
  // landing gear: automatic with assistance, until the pilot uses the lever
  if (assist && !S.landed) {
    if (agl < 32 && vf < 20) {
      if (!O.gearT && !O.gearHand) ((O.gearT = 1), whine(0.7));
    } else if (agl > 45 || vf > 30) {
      if (O.gearT && !O.gearHand && !O.hover) ((O.gearT = 0), whine(1));
      if (agl > 60) O.gearHand = false;
    }
  }

  /* ---- contact ---- */
  if (touch) {
    O.air = 0;
    offT = 0;
    if (!S.landed) {
      const sink = max(0, -was),
        h = hypot(S.v.x, S.v.z),
        strip = onDeck(),
        deep = state.sea ? bigH(S.p.x, S.p.z) > 3 : brine(S.p.x, S.p.z) && !onPad();
      if (deep && !strip) return crash(!state.sea ? 'You ditched in the brine' : tookBy());
      if (sink > (gear > 0.6 ? 6.5 : 3))
        return crash(gear > 0.6 ? 'You hit the ground too hard' : 'You landed without wheels, too hard');
      if (h > (gear > 0.6 ? 20 : 8)) return crash('You touched down too fast');
      if (up.y < 0.78) return crash('It rolled over: the ground is too steep');
      if (assist && !S.glide && col >= 0 && (h > 5 || I.pitch < -0.3) && O.cond > 0.3) {
        // the legs only brush the sand while it flies on: this is no landing
        S.hy = S.p.y + 4;
        S.v.y = max(S.v.y, 1.2);
        if (T > brushed) (thump(sink + 0.3), kick(2.6));
        brushed = T + 0.4;
        return;
      }
      S.landed = true;
      S.sink = sink;
      S.pow = min(S.pow, 0.3);
      O.gearHand = false;
      O.cond = max(0.2, O.cond - max(0, sink - 2.2) * 0.07);
      thump(sink + 0.6);
      say(
        (state.sea && !strip ? 'On the water, ' : sink < 1.6 ? 'Soft landing, ' : 'Landed, ') +
          sink.toFixed(1) +
          ' m/s. Hold Ctrl to shut down, Space to lift off',
      );
      for (let i = 0; i < 46; i++) kick(2.6);
    } else if (up.y < 0.6) return crash('It rolled over');
  } else {
    offT += dt;
    O.air += dt;
    if (offT > 0.15 && S.landed) {
      S.landed = false;
      O.hover = true;
      S.hy = null;
      S.hs = null;
    }
    // hull against the ground
    if (gy > S.p.y - TU.belly) return crash('You hit the ground');
  }
  if (state.sea && S.landed && !onDeck() && bigH(S.p.x, S.p.z) > 3) return crash(tookBy());
  O.legs = legF / W;
}
