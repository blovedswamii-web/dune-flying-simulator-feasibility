/* Flight model, landing and crashes */
import * as THREE from 'three';
import {
  $,
  PI,
  V3,
  abs,
  calm,
  clamp,
  cos,
  cp,
  dq,
  eul,
  exp,
  hypot,
  lerp,
  max,
  min,
  qi,
  rnd,
  sin,
  ss,
  tv,
  tw,
} from '../core/util.js';
import { PL, S, ST, WIND, state } from '../core/state.js';
import { say } from '../core/messages.js';
import {
  P,
  arches,
  city,
  gAt,
  groves,
  masts,
  slope,
  solids,
  station,
  towns,
  wet as brine,
  wrap,
} from '../world/terrain.js';
import { U } from '../core/renderer.js';
import { BIG, bigA, bigH, bigU } from '../world/waves.js';
import { onStrip, strip } from '../world/runway.js';
import { hitCarrier } from '../world/carrier.js';
import { onPad, pad, stormEdge } from '../world/landing.js';
import { Q } from '../aircraft/data.js';
import { DN, dP, puff } from '../effects/dust.js';
import { FN, fP } from '../effects/flares.js';
import { ping, thump } from '../core/sound.js';
import { shiftWorld } from '../effects/sand.js';

/* Dry ground, brine, or Orrin's shallow sea, which is deep only under the great wave */
const isWet = (x, z) => (state.sea ? bigH(x, z) > 3 : brine(x, z));
export const G = 9.81,
  VREF = 74; // approach speed of a runway aircraft, m/s
export function spawn() {
  // near the station, facing it, with the ringed planet ahead
  const d = V3(PL.x, 0, PL.z).normalize();
  S.p.set(station.x - d.x * 1500, 0, station.z - d.z * 1500);
  if (state.sea) {
    // west of Vael, with the great wave behind
    const e = strip();
    S.p.set(e.x - 3600, 0, e.z + 1500);
    d.set(1, 0, 0);
    BIG.x0 = S.p.x - 5200 - BIG.v * U.uTime.value;
  }
  S.p.y = state.sea ? 840 : gAt(S.p.x, S.p.z) + (Q.jet ? 260 : 130);
  S.v.copy(d).multiplyScalar(Q.v0);
  S.q.setFromEuler(eul.set(0.03, Math.atan2(-d.x, -d.z), 0));
  S.w.set(0, 0, 0);
  S.pow = Q.jet ? 0.55 : 0.42;
  S.landed = false;
  S.hold = S.hs = S.hy = null;
  S.ps = S.psT = S.flare = S.tuck = S.jt = S.gld = 0;
  S.glide = false;
  S.out = S.mode = S.hm = S.th = 0;
  S.effC = S.pow;
}
export const landMode = () => {
  if (Q.ctol) {
    if (S.landed) return say('Hold ↑ for a runway take-off');
    S.mode = S.mode ? 0 : 1;
    S.wl = S.mode && state.sea && S.p.y < strip().y - 120 ? 1 : 0; // below Vael: land on the water
    if (S.mode) S.ap = 0.3;
    else S.pow = Q.cr + 0.2;
    if (S.wl) {
      S.hold = -clamp((S.p.y - 40) / 5000, 0.03, 0.1);
      return say('Water landing: it descends by itself. Keep the wings level');
    }
    return say(S.mode ? 'Approach mode: follow the squares to the runway' : 'Approach mode off');
  }
  if (S.mode == 1) {
    S.mode = 2;
    say(S.landed ? 'Lifting off' : 'Leaving landing mode');
  } else {
    S.mode = 1;
    say(S.landed ? 'Landing mode. Raise the power to lift off' : 'Landing mode: slowing to a hover');
  }
};
export function step(dt, I) {
  const wind = tw.copy(WIND).multiplyScalar(5 + 3 * sin(U.uTime.value * 0.21)),
    [sx, sz] = slope(S.p.x, S.p.z, 20),
    lo = exp(-S.agl / 170);
  wind.y = clamp(wind.x * sx + wind.z * sz, -5, 6) * lo * 1.1;
  const T = U.uTime.value,
    sn = ST.near,
    tb = (0.5 + 1.2 * lo + sn * 3.2) * (calm ? 0.3 : 1);
  wind.multiplyScalar(1 + sn * (1.5 + 0.5 * sin(T * 0.9)));
  wind.y += 7 * ST.i * exp(-(((stormEdge() - 120) / 260) ** 2)) * (S.p.y < 1150 ? 1 : 0);
  wind.y += tb * 0.7 * sin(T * 2.3 + S.p.x * 0.01) * sin(T * 1.1 + S.p.z * 0.013);
  if (state.sea) {
    // the face of the great wave pushes the air up
    const u = bigU(S.p.x, S.p.z),
      A = bigA(S.p.z);
    wind.y += 13 * (A / 450) * ss(1000, 250, u) * ss(-120, 80, u) * ss(A + 420, A * 0.6, S.p.y);
  }
  if (S.landed) wind.set(0, 0, 0);
  const air = S.v.clone().sub(wind),
    V = air.length();
  qi.copy(S.q).invert();
  const vb = air.clone().applyQuaternion(qi);
  const al = V > 3 ? Math.atan2(-vb.y, max(-vb.z, 0.01)) : 0,
    be = V > 3 ? Math.atan2(vb.x, max(abs(vb.z), 0.01)) : 0,
    fast = Q.jet ? 1 : ss(14, 42, -vb.z),
    MASS = Q.mass,
    A = $('assist').checked;
  S.alpha = al;
  S.ias = V;
  S.fast = fast;
  if (S.landed && S.mode != 2 && S.vc > 0 && Q.ctol) {
    S.mode = 2;
    const e = strip(),
      f = V3(0, 0, -1).applyQuaternion(S.q),
      q = f.x * e.dx + f.z * e.dz > 0 ? 1 : -1,
      along = q * (wrap(S.p.x - e.x) * e.dx + wrap(S.p.z - e.z) * e.dz);
    if (onStrip(S.p.x, S.p.z) && V < 6 && along > -e.L / 2 + 250) {
      // not enough runway ahead: a tug takes the aircraft back to the start
      S.p.x = e.x - q * e.dx * (e.L / 2 - 70);
      S.p.z = e.z - q * e.dz * (e.L / 2 - 70);
      S.p.y = e.y + Q.foot;
      S.q.setFromEuler(eul.set(0, Math.atan2(-q * e.dx, -q * e.dz), 0));
      S.v.set(0, 0, 0);
      cp.copy(S.p);
      say('Towed to the start of the runway. Take-off');
    } else say('Take-off. Steer with Q and E');
    S.wl = 0;
  }
  if (S.landed && S.mode == 0 && S.vc > 0) S.mode = 1;
  // post-stall flight: the jets keep turning when the wings have no more lift
  const psOn = Q.jet && I.fold && !S.mode && !S.landed;
  if (psOn && !S.psK && V > 235) say('Too fast. Slow below 800 km/h for post-stall flight');
  S.psK = psOn;
  S.ps = lerp(S.ps || 0, psOn ? ss(245, 205, V) : 0, 1 - exp(-dt * (psOn ? 9 : 3)));
  S.psT = psOn ? 5 : S.psT > 0 && V < 95 && !S.mode ? max(S.psT - dt, 0.5) : max(0, (S.psT || 0) - dt);
  const rec = S.psT > 0 && !I.fold && !S.mode && V < 95, // slow after a post-stall move: get the speed back
    ff = S.psT > 0 ? ss(0.1, 0.45, -vb.z / max(V, 1)) : 1; // the air turns the nose only when it comes from the front
  if (Q.jet && !Q.ctol && A && !S.mode && !S.landed && V < 68 && !S.psT) {
    S.mode = 1;
    say('Too slow for wing lift: landing mode is on');
  }
  if (S.mode == 2 && V > Q.vout) {
    S.mode = 0;
    S.out = 10;
    S.pow = Q.cr;
    if (!Q.ctol) S.effC = Q.cr;
  }
  const hT = S.mode && V < Q.vconv + (S.hm > 0 ? 25 : 0) ? 1 : 0;
  S.hm += clamp(hT - S.hm, -dt / Q.tOut, dt / Q.tIn);
  const hm = ss(0, 1, S.hm),
    slow = S.mode == 1 && !hT && !Q.ctol,
    flap = Q.ctol ? S.gear * ss(135, 95, V) : 0;
  S.brake = lerp(
    S.brake,
    slow || (Q.ctol && S.mode == 1 && V > VREF + 9) || (!Q.ctol && S.mode == 1 && V > Q.vout) ? 1 : 0,
    1 - exp(-dt * 2),
  );
  // the dive ends by itself while there is still height to pull out
  const deep = A && S.agl < 45 + max(0, -S.v.y) * 0.5 + S.v.y ** 2 / 34;
  S.tuck = lerp(
    S.tuck,
    I.fold && !S.landed && !Q.jet && !S.mode && !(deep && S.v.y < 0) ? 1 : 0,
    1 - exp(-dt * (I.fold ? 5 : 3.2)),
  );
  const tk = S.tuck,
    AREA = Q.area * (1 - 0.72 * tk) * clamp(-vb.z / max(V, 1));
  // terrain look-ahead: the flight-path angle that clears the ground over the next 12 s
  {
    let n = -1;
    const vh = hypot(S.v.x, S.v.z),
      sp = max(vh, 28),
      e = V3(0, 0, -1).applyQuaternion(S.q),
      l = hypot(e.x, e.z) || 1,
      dx = vh > 12 ? S.v.x / vh : e.x / l,
      dz = vh > 12 ? S.v.z / vh : e.z / l,
      cl = S.mode ? 20 : Q.jet ? 40 : 36;
    if (A && !S.landed)
      for (const t of [1, 2, 3.5, 5.5, 8, 12]) {
        const d = sp * t,
          g = gAt(S.p.x + dx * d, S.p.z + dz * d, t) + min(cl, cl * t * 0.4);
        n = max(n, (g - S.p.y) / d);
      }
    S.tfa = Math.atan(n);
  }
  const climb = A && !S.mode && abs(I.pitch) < 0.05 ? clamp(S.tfa, 0, 0.42) : 0;
  // runway aircraft: automatic throttle on approach, and a floor under the speed
  let auto = -1;
  if (Q.ctol) {
    if (S.landed) auto = S.mode == 2 ? 1.3 : 0;
    else if (S.mode == 1) {
      S.ap = clamp(S.ap + (VREF - V) * 0.02 * dt, 0.05, 0.9);
      auto = S.agl < 5 ? 0 : clamp(S.ap + (VREF - V) * 0.06, 0, 1);
    } else if (S.mode == 2) auto = 1.3;
    else if (A && V < 88 && !S.psT) auto = max(S.pow, 1);
  }
  const pw =
    (auto >= 0
      ? auto
      : slow
        ? 0
        : Q.jet
          ? lerp(clamp(S.pow + climb * 1.5, 0, 1.53), 1.53, I.boost) // boost lights the afterburner from any power
          : clamp(S.pow + climb * 1.5 + I.boost * 0.4, 0, 1.25)) *
    (1 - 0.14 * sn);
  if (!Q.heli || S.mode)
    S.effC = lerp(
      S.effC,
      rec && A ? max(pw, 1.53) : pw,
      1 - exp(-dt * Q.spool * (Q.jet && I.boost ? 1.8 : 1)),
    );
  S.eff = lerp(S.effC, S.th / Q.low, hm);
  S.ab = Q.jet ? ss(1.02, 1.45, S.effC) * (1 - hm) : 0;
  // air forces
  const st = Q.st,
    cl =
      abs(al) < st
        ? Q.c0 + 0.38 * flap + Q.ca * al
        : (Q.c0 + 0.38 * flap + Q.ca * st * Math.sign(al)) *
          max(0.35, 1 - (abs(al) - st) * (Q.jet ? 0.6 : 2.2)) *
          (Q.jet ? ss(1.65, 0.95, abs(al)) : 1);
  // the jets stay under control past the stall: only buffet
  S.stall = Q.jet
    ? 0.4 * ss(0.26, 0.6, abs(al)) * ss(40, 90, V) * (1 - hm)
    : ss(st - 0.04, st + 0.04, abs(al)) * ss(10, 22, V) * (1 - hm);
  // thin air at height: less lift, less drag, less thrust. Mach number sets the wave drag
  const rho = Q.jet ? 1.225 * exp(-max(S.p.y, 0) / 9000) : 1.18,
    M = V / (340 - 0.004 * clamp(S.p.y, 0, 11000)),
    thr = Q.jet ? (rho / 1.225) ** 0.75 * (1 + 0.2 * M * M) : 1,
    q0 = 0.5 * rho * V * V,
    qd = q0 * AREA,
    sweep = Q.jet ? 1 : 1 - 0.3 * S.sweep,
    L = clamp(
      qd * cl * sweep * (S.landed && Q.ctol && S.mode != 2 ? 0.15 : 1),
      -3 * MASS * G,
      Q.gmax * MASS * G,
    ),
    cd =
      Q.cd0 +
      Q.k * cl * cl +
      (Q.jet ? 1.75 + 2.6 * S.ps : 0.9) * max(0, abs(al) - st) +
      0.02 * S.gear +
      0.03 * flap +
      Q.hcd * hm +
      0.09 * S.brake +
      (Q.jet ? Q.wd * ss(0.88, 1.08, M) * (1 - 0.72 * ss(1.1, 1.8, M)) : 0),
    drag = q0 * Q.area * (1 - 0.45 * tk) * cd;
  S.mach = M;
  const F = V3(),
    ad = V > 0.1 ? air.clone().divideScalar(V) : V3(),
    rt = V3(1, 0, 0).applyQuaternion(S.q),
    up = V3(0, 1, 0).applyQuaternion(S.q),
    fw = V3(0, 0, -1).applyQuaternion(S.q);
  if (!Q.heli)
    F.addScaledVector(V3().crossVectors(rt, ad).normalize(), L)
      .addScaledVector(ad, -drag)
      .addScaledVector(rt, -qd * be * 0.75 * fast);
  // wingbeat thrust turns from lift at low speed to push at high speed; a jet always pushes along its nose in cruise
  S.phase =
    (S.phase || 0) +
    dt * 2 * PI * (S.hz = lerp(Q.f0, Q.f1, min(S.eff, 1.1)) * (S.landed && S.eff < 0.06 ? 0 : 1));
  S.hov = max(1 - fast, hm * 0.95);
  S.amp = lerp(
    S.amp,
    Q.jet || (S.landed && S.eff < 0.08)
      ? 0
      : ss(0.02, 0.3, S.eff) * lerp(1, 0.5, 1 - S.hov) * (0.6 + 0.4 * S.eff),
    1 - exp(-dt * 3),
  );
  const ang = Q.jet ? 0 : lerp(1.55, 0.06, fast),
    lean = !Q.jet && A ? 1 / clamp(up.y, 0.8, 1) : 1,
    Tm = S.effC * thr * lerp(Q.low * lean, Q.fast, fast) * (1 - tk) * (1 - hm),
    pulse = Q.jet ? 1 : 1 + 0.08 * cos(2 * S.phase) * S.amp; // a stroke lifts twice per beat
  if (!Q.heli) F.addScaledVector(fw, Tm * cos(ang) * pulse).addScaledVector(up, Tm * sin(ang) * pulse);
  eul.setFromQuaternion(S.q);
  const bank = eul.z,
    pit = eul.x,
    yaw = eul.y,
    ga = Math.asin(clamp(S.v.y / max(S.v.length(), 1), -1, 1));
  S.bankC = bank;
  /* The Sirocco in the air: a helicopter. The blades push along the body's own up direction,
     so it must lean to move: nose down to go, nose up to stop, bank to slide or turn. */
  let ha = null;
  const canGlide = Q.heli && !S.mode && !S.landed;
  if (S.glide && (!canGlide || I.boost > 0.3 || S.col > 0 || V < 21)) {
    S.glide = false;
    S.hs = S.hy = null;
    if (canGlide) say('Wings beat again');
  }
  S.gld = lerp(S.gld || 0, S.glide ? 1 : 0, 1 - exp(-dt * 4));
  if (!Q.heli) S.jt = 0;
  if (Q.heli) {
    const sy = sin(yaw),
      cy = cos(yaw),
      vf = -S.v.x * sy - S.v.z * cy, // forward and sideways speed over the ground
      vr = S.v.x * cy - S.v.z * sy,
      af0 = -air.x * sy - air.z * cy,
      free = 1 - hm,
      col = S.col || 0,
      W = MASS * free;
    if (S.hs === null || S.hs === undefined || abs(S.hs - vf) > 30) S.hs = vf;
    if (S.hy === null || S.hy === undefined || abs(S.hy - S.p.y) > 18) S.hy = S.p.y;
    if (S.out > 0) {
      S.out -= dt;
      S.hs = max(S.hs, 52);
      S.hy = S.p.y;
      if (abs(I.pitch) > 0.05 || col || S.mode) S.out = 0;
    }
    // stick: attitude. Hands off: it leans as much as it must to keep the speed
    let pT;
    const top = lerp(0.6, 0.42, I.boost); // the jet does the work: less lean
    if (S.glide && tk < 0.3) {
      // wings locked: nose down for speed, nose up to stretch the flight
      pT = I.pitch * 0.42 - 0.1;
      S.hs = null;
    } else if (tk > 0.3) {
      pT = -0.98 + I.pitch * 0.45;
      S.hs = null;
      S.hy = null;
    } else if (abs(I.pitch) > 0.05) {
      pT = I.pitch > 0 ? I.pitch * 0.62 : I.pitch * top;
      if (vf < -11 && pT > 0) pT = -0.06;
      S.hs = abs(vf) < 5 ? 0 : vf;
    } else {
      const need = clamp((S.hs - vf) * 0.55 + 6.2e-4 * af0 * abs(af0), -5, 5.6);
      pT = -Math.atan(need / G);
      // on the jet it flies almost level, and afterwards it settles at a speed that the wings can hold
      if (I.boost > 0.3) S.hs = min(vf, 72);
      pT = lerp(pT, -0.09, ss(0, 0.5, S.jt || 0));
    }
    // collective: climb and descent. It keeps the height when you let go, and climbs over high ground
    const esc = A ? clamp(Math.tan(clamp(S.tfa, 0, 1.2)) * max(vf, 0), 0, 16) : 0;
    let vt =
      col > 0
        ? 13 * col
        : col < 0
          ? max(15 * col, -(1 + 0.28 * max(S.agl, 0)))
          : clamp((S.hy - S.p.y) * 0.6, -4, 4);
    if (S.glide) {
      vt = clamp(Math.tan(pit) * vf, -30, 12);
      S.hy = S.p.y;
    }
    if (S.out > 0) vt = max(vt, 5);
    if (esc > 0.3 && tk < 0.3) {
      vt = max(vt, esc + 1.5);
      if (esc > 13 && vf > 26) pT = max(pT, 0.3); // too steep for this speed: slow down
    }
    if (col || esc > 0.3) S.hy = S.p.y + S.v.y * 0.65;
    const az = clamp((vt - S.v.y) * 1.5, -7, S.v.y < -18 ? 24 : 7);
    let T = A ? (MASS * (G + az)) / max(up.y, 0.42) : S.pow * 2.3 * MASS * G;
    T = clamp(T, 0, (S.v.y < -14 ? 3.4 : 2.3) * MASS * G * (1 - 0.14 * sn)) * (1 - tk) ** 2;
    if (S.landed && S.mode == 0) T = 0;
    if (!S.mode) S.th = lerp(S.th, T, 1 - exp(-dt * 7)); // landing mode sets its own thrust
    if (hm < 0.02 || S.mode != 1) S.effC = lerp(S.effC, S.th / (2.3 * MASS * G), 1 - exp(-dt * 5));
    F.addScaledVector(up, S.th * free * (1 + (pulse - 1) * (1 - S.gld)));
    // jet boost: pushes along the nose, and cuts out when the ground rises too steeply
    S.jt = lerp(
      S.jt || 0,
      I.boost * (1 - tk) * free * ss(14, 8, esc) * (S.landed ? 0 : 1),
      1 - exp(-dt * 2.6),
    );
    F.addScaledVector(fw, S.jt * 12 * W);
    // the blades' own drag, much less when they are folded back
    F.addScaledVector(air, -W * (lerp(6.2e-4, 1.5e-4, max(tk, S.gld * 0.8)) * V + 0.02 * (1 - 0.6 * S.gld)));
    const rv = 0.32 + 0.9 * fast; // it slides sideways at low speed and tracks its nose at high speed
    F.x -= cy * vr * rv * W;
    F.z += sy * vr * rv * W;
    if (tk > 0.02) F.addScaledVector(V3().copy(fw).multiplyScalar(S.v.length()).sub(S.v), W * tk * 0.9);
    // wings spread wide: braking, or the pull-out of a dive
    const slowing = ss(0.12, 0.4, pit) * ss(5, 16, vf),
      catching = ss(-10, -28, S.v.y) * (1 - tk);
    S.flare = lerp(
      S.flare || 0,
      max(slowing, catching) * (1 - tk) * (S.mode == 1 ? max(free, 0.6) : 1),
      1 - exp(-dt * 6),
    );
    if (S.flare > 0.02) F.addScaledVector(air, (-W * 0.16 * S.flare * min(V, 40)) / max(V, 1));
    const bT = -I.roll * lerp(0.36, 0.95, ss(8, 30, V)) * (1 - 0.4 * tk);
    ha = { pT, bT, slip: clamp(vr / max(V, 16), -0.6, 0.6) };
  } else S.flare = 0;
  // landing mode: hold speed over the ground and rate of descent, as a helicopter pilot does with stick and collective
  let hx = 0,
    hy = 0,
    hz = 0;
  if ((S.mode || hm > 0) && !Q.ctol) {
    const sy = sin(yaw),
      cy = cos(yaw),
      vf = -S.v.x * sy - S.v.z * cy,
      vr = S.v.x * cy - S.v.z * sy,
      dep = S.mode != 1,
      vc = S.vc;
    let vt = dep
        ? S.agl < 70 || S.tfa > 0.04
          ? 4.5 + clamp(S.tfa, 0, 0.3) * (Q.jet ? 17 : 22)
          : 2.5
        : vc > 0
          ? 4.5 * vc
          : vc < 0
            ? max(7 * vc, -(0.8 + Q.snk * max(S.agl, 0)))
            : 0,
      tf = dep ? (S.agl < 9 ? 0 : lerp(Q.vout + 22, 7, ss(0.1, 0.3, S.tfa))) : -I.pitch * 15,
      tr = dep ? 0 : I.roll * 9;
    if (!dep && !vc && V > 12 && S.agl < 8 + V * 0.35) vt = 2.5;
    const kk = 1 - exp(-dt * 2.4);
    S.af = lerp(S.af, clamp((tf - vf) * 0.7, -Q.brk, dep ? Q.acc : Q.brk * 0.9), kk);
    S.ar = lerp(S.ar, clamp((tr - vr) * 0.8, -3, 3), kk);
    const az = clamp((vt - S.v.y) * 1.6, -3, 2.6),
      ge = 1 + 0.16 * exp(-max(S.agl, 0) / 5),
      need =
        S.landed && vt <= 0
          ? 0
          : max(0, MASS * (G + az) - F.y + (Q.heli ? S.th * (1 - hm) * up.y : 0)) / max(up.y, 0.7);
    S.th = lerp(
      S.th,
      min(need, Q.low * ge * (1 - 0.14 * sn)),
      1 - exp(-dt * (S.landed && vt <= 0 ? 1.6 : Q.hsp)),
    );
    F.addScaledVector(up, S.th * hm * pulse);
    if (!S.landed) {
      const ve = dep ? 1.05 : Q.vec;
      F.x += (-sy * S.af + cy * S.ar) * MASS * ve * hm;
      F.z += (-cy * S.af - sy * S.ar) * MASS * ve * hm;
    }
    const cap = q0 > 300 ? ((0.9 * MASS * G) / (q0 * Q.area) - Q.c0) / Q.ca + ga : 9,
      lo2 = lerp(0.35, 1, ss(1, 7, S.agl)),
      pT = min(
        clamp(-Math.atan((S.af * (1 - Q.vec)) / G) * (Q.jet ? 1 : 1.25), -0.38, 0.38) * lo2 + Q.trim,
        max(cap, -0.05),
      ),
      fl = lerp(-0.4, ga - 0.02, ss(9, 24, vf)),
      bT = ((-S.ar * (1 - Q.vec)) / G) * lo2;
    hx = clamp((max(pT, fl) - pit) * 2.8, -0.9, 0.9);
    hz = clamp((bT - bank) * 3, -1.2, 1.2);
    hy = -I.yaw * Q.yr * (S.landed ? 0 : 1);
  } else {
    if (!Q.heli) S.th = S.effC * Q.fast * 0.6;
    S.af = S.ar = 0;
  }
  F.y -= MASS * G;
  const acc = F.divideScalar(MASS);
  S.g =
    acc
      .clone()
      .add(tv.set(0, G, 0))
      .dot(up) / G;
  // cruise attitude; a runway aircraft gets gentler controls on approach
  const soft = Q.ctol && S.mode == 1 ? 0.28 : 1;
  const au = lerp(0.75, 1, fast);
  let wp = Q.jet
      ? I.pitch > 0
        ? I.pitch * min(Q.ctol ? 0.75 : 0.5, ((Q.gmax - 0.6) * G) / max(V, 60))
        : I.pitch * min(0.35, (2.6 * G) / max(V, 60))
      : I.pitch * lerp(0.8, 1.15, fast) * Q.rate,
    wr =
      -I.roll *
      (Q.jet
        ? (Q.rr * ss(40, 150, V) + 0.4) * (1 - 0.6 * ss(0.2, 0.8, al)) * (1 - 0.3 * ss(4, 8, S.g))
        : 2.3 * au * Q.rate),
    wy = -I.yaw * (Q.jet ? 0.16 : lerp(1.1 * Q.rate, 0.45, fast));
  if (S.ps > 0.01) {
    // the nozzles and the tail turn the jet, not the air over the wings
    wp = lerp(wp, I.pitch * Q.ps, S.ps);
    wr = lerp(wr, -I.roll * 1.5, S.ps * ss(0.3, 0.9, abs(al)));
    // pedal turn: the whole jet turns flat about the vertical, with the nose still high
    const u = V3(0, 1, 0)
      .applyQuaternion(qi)
      .multiplyScalar(-I.yaw * Q.psy * S.ps);
    wp += u.x;
    wy = wy * (1 - S.ps) + u.y;
    wr += u.z;
  }
  wp *= soft;
  wr *= 0.4 + 0.6 * soft;
  if (ha) {
    S.hold = null;
    S.stall = 0;
    // a rotorcraft answers the stick softly, then settles on the angle you ask for
    const pr = clamp((ha.pT - pit) * 2.7, -1.15, 1.5),
      level = tv.set(cos(yaw), 0, -sin(yaw)).applyQuaternion(qi); // pitch about the level axis, so a bank does not turn the nose
    wp = pr * level.x;
    const wyp = pr * level.y;
    wr = clamp((ha.bT - bank) * 2.9, -1.7, 1.7);
    wy = wyp - I.yaw * lerp(1.45, 0.45, fast);
    if (cos(bank) > 0.05) {
      const r = ((G * Math.tan(clamp(bank, -1.1, 1.1))) / max(V, 16)) * ss(9, 26, V) - ha.slip * 1.2 * fast,
        u = V3(0, 1, 0).applyQuaternion(qi);
      wp += r * u.x;
      wy += r * u.y;
    }
    if (!S.landed && !calm) {
      wp += 0.018 * sin(T * 1.7) * (1 - fast);
      wr += 0.028 * sin(T * 1.3 + 1) * (1 - fast);
    }
  } else if (A) {
    // fly-by-wire: the jets hold the bank where the pilot leaves it, and settle only when almost level
    if (abs(I.roll) < 0.05)
      wr -= bank * lerp(1.6, Q.lev, fast) * (abs(bank) < (Q.jet && !S.mode ? 0.12 : 1.9) ? 1 : 0);
    if (fast > 0.6) {
      if (abs(I.pitch) > 0.05 || (S.hold === null && !(S.out > 0)) || cos(bank) < 0.25 || S.psT > 4.5 || rec)
        S.hold = clamp(ga, -1.2, 1.2);
      else if (S.hold !== null)
        wp +=
          clamp(
            (max(S.hold, climb > 0 ? climb + 0.03 : -9) - ga) * (climb > 0 ? 2.6 : 1.5),
            -0.4,
            climb > 0 ? 0.7 : 0.4,
          ) *
          cos(bank) *
          (1 - tk);
    } else {
      S.hold = null;
      if (abs(I.pitch) < 0.05) wp -= (pit - 0.02) * 1.3;
    }
    if (S.out > 0) {
      S.out -= dt;
      if (abs(I.pitch) > 0.05 || S.mode) S.out = 0;
      else S.hold = S.out > 0 ? 0.13 : 0;
    } // climb away after a vertical take-off
    if (tk > 0.05) S.hold = 0; // wings open again: pull out to level flight
    if (!Q.jet && fast < 1) {
      const h = (1 - fast) ** 0.6;
      wp = lerp(wp, (I.pitch * (I.pitch < 0 ? 0.46 : 0.32) - pit) * 3.4, h);
      wr = lerp(wr, (-I.roll * 0.46 - bank) * 3.8, h);
    }
    if (
      Q.ctol &&
      S.mode == 1 &&
      !S.landed &&
      S.hold !== null &&
      S.agl < (S.wl ? 26 : 15) &&
      abs(I.pitch) < 0.05
    )
      S.hold = lerp(S.hold, max(S.hold, -(1 + S.agl * 0.24) / V), 1 - exp(-dt * 5)); // flare
    {
      const lim = lerp(Q.alim, Q.psa, S.ps);
      if (al > lim) wp -= min((al - lim) * 9, 1.6 + Q.ps) * fast * (S.psT ? ss(45, 95, V) * ff : 1);
      // stick released after a post-stall move: the nose comes down gently so that speed builds again
      if (rec && abs(I.pitch) < 0.05) {
        const pr = clamp((0.06 - pit) * 1.6, -0.95, 0.95),
          level = tv.set(cos(yaw), 0, -sin(yaw)).applyQuaternion(qi);
        wp += pr * level.x;
        wy += pr * level.y;
      }
    }
    if (al < -0.13) wp -= max((al + 0.13) * 7, -2) * fast * (1 - S.ps) * ff;
    if (bank && cos(bank) > 0.05) {
      const r =
          ((G * Math.tan(clamp(bank, -1.35, 1.35))) / max(V, 26)) * (1 - S.ps) * (Q.jet ? ss(25, 75, V) : 1),
        u = V3(0, 1, 0).applyQuaternion(qi);
      wp += r * u.x;
      wy += r * u.y;
    }
  } else wp -= S.stall * 0.6;
  if (Q.jet) wy -= be * 1.5 * (1 - 0.92 * S.ps) * ss(15, 70, V) * ff;
  wr += S.stall * sin(T * 7) * (Q.jet ? 0.12 : 0.5);
  if (Q.jet && !S.landed && S.ps < 0.5) {
    // roll about the flight path, not about the nose
    const r = wr;
    wr = r * cos(al);
    wy += r * sin(al) * (1 - hm);
  }
  const wt = tv.set(lerp(wp, hx, hm), lerp(wy, hy, hm), lerp(wr, hz, hm)),
    k = 1 - exp(-dt * Q.resp),
    hv = Q.jet ? 0.35 : 1;
  wt.x += tb * 0.02 * hv * sin(T * 3.1);
  wt.z += tb * 0.035 * hv * sin(T * 2.2 + 1);
  const rot = S.landed && Q.ctol && S.mode == 2 && V > 68;
  if (S.landed) wt.set(rot && pit < 0.19 ? 0.16 : 0, -I.yaw * (Q.ctol ? 0.3 : 0.5) * ss(0, 1, V), 0);
  S.ctl.lerp(tw.copy(wt).sub(S.w), 1 - exp(-dt * 14));
  if (Q.jet && hm < 0.5) {
    // each axis answers at its own speed: roll first, then pitch, then yaw
    S.w.x = lerp(S.w.x, wt.x, 1 - exp(-dt * Q.resp));
    S.w.z = lerp(S.w.z, wt.z, 1 - exp(-dt * Q.rollT));
    S.w.y = lerp(S.w.y, wt.y, 1 - exp(-dt * 3.2));
  } else S.w.lerp(wt, k);
  dq.setFromEuler(new THREE.Euler(S.w.x * dt, S.w.y * dt, S.w.z * dt, 'XYZ'));
  S.q.multiply(dq).normalize();
  S.v.addScaledVector(acc, dt);
  S.p.addScaledVector(S.v, dt);
  // ground
  const gy = pad(S.p.x, S.p.z),
    foot = Q.foot * S.gear + 0.9 * (1 - S.gear);
  S.agl = S.p.y - foot - gy;
  // jet wash on the ground or the water in very low, fast flight
  if (Q.jet && S.agl > 0 && S.agl < 16 && V > 110 && rnd() < dt * 50) kick(2);
  if (state.sea && S.landed && !onStrip(S.p.x, S.p.z)) {
    if (bigH(S.p.x, S.p.z) > 3) return crash('The great wave took you');
    const h = hypot(S.v.x, S.v.z),
      f = max(0, h - 2.5 * dt) / max(h, 0.01); // drag of the water on the wheels
    S.v.x *= f;
    S.v.z *= f;
    if (h > 4 && rnd() < dt * h * 2.2) kick(0.8 + h / 45);
  }
  if (S.agl <= 0) {
    const wet = isWet(S.p.x, S.p.z) && !onStrip(S.p.x, S.p.z),
      sl = hypot(...slope(S.p.x, S.p.z)),
      h = hypot(S.v.x, S.v.z),
      sink = -(S.v.y - (S.v.x * sx + S.v.z * sz) * 0.0);
    if (!S.landed && (wet || sink > 6 || h > Q.run || sl > 0.55 || up.y < 0.8))
      return crash(
        wet
          ? !state.sea
            ? 'You ditched in the brine'
            : bigH(S.p.x, S.p.z) > 40
              ? 'The great wave took you'
              : 'The water is too deep here'
          : sink > 6
            ? 'You hit the ground too hard'
            : h > Q.run
              ? 'You touched down too fast'
              : 'The ground is too steep to land',
      );
    if (!S.landed && S.gear > 0.8) {
      S.landed = true;
      S.sink = sink;
      S.cv -= sink * 0.55;
      thump(sink);
      if (!S.mode || Q.ctol) S.pow = S.effC = S.mode = 0;
      say(
        (state.sea && !onStrip(S.p.x, S.p.z)
          ? 'On the water, '
          : sink < 1.5
            ? 'Soft landing, '
            : 'Landed, ') +
          sink.toFixed(1) +
          ' m/s. Hold ↑ to lift off',
      );
      for (let i = 0; i < 40; i++) kick(3);
    }
    S.p.y = gy + foot;
    S.agl = 0;
    S.v.y = max(S.v.y, 0);
    const h0 = hypot(S.v.x, S.v.z),
      fr = Q.ctol
        ? S.mode == 2
          ? 1
          : max(0, h0 - (state.sea && !onStrip(S.p.x, S.p.z) ? 11 : 8) * dt) / max(h0, 0.01)
        : exp(-dt * (Q.jet && !S.mode ? 0.45 : 1.6));
    S.v.x *= fr;
    S.v.z *= fr;
    const n = V3(-sx, 1, -sz).normalize();
    if (onPad() || state.sea) n.set(0, 1, 0);
    dq.setFromUnitVectors(V3(0, 1, 0).applyQuaternion(S.q), n);
    qi.identity().slerp(dq, 1 - exp(-dt * 5));
    if (!rot) S.q.premultiply(qi);
    if (Q.ctol) {
      // tyres: the aircraft rolls where it points
      const f = V3(0, 0, -1).applyQuaternion(S.q).setY(0).normalize(),
        s = S.v.x * f.x + S.v.z * f.z,
        g = 1 - exp(-dt * 6);
      S.v.x = lerp(S.v.x, f.x * s, g);
      S.v.z = lerp(S.v.z, f.z * s, g);
    }
  } else if (S.agl > 0.6) S.landed = false;
  if (state.sea && !S.landed) {
    const hit = hitCarrier(S.p.x, S.p.y, S.p.z);
    if (hit) return crash(hit);
  }
  for (const a of state.sea ? [] : arches) {
    const x = wrap(S.p.x - a.x),
      z = wrap(S.p.z - a.z);
    if (hypot(x, z) < 140 * a.s) {
      const c = cos(a.a),
        s = sin(a.a),
        lx = (x * c - z * s) / a.s,
        lz = (x * s + z * c) / a.s,
        ly = (S.p.y - a.y) / a.s;
      const e = hypot(lx / 78, (ly + 4) / 102);
      if (ly > -10 && abs(e - 1) * 85 < 14 && abs(lz) < 15) return crash('You hit the arch');
    }
  }
  for (const m of state.sea ? [] : masts) {
    const x = wrap(S.p.x - m.x),
      z = wrap(S.p.z - m.z),
      y = S.p.y - m.y;
    if (hypot(x, z) < 2.4 && y < 58) return crash('You hit the mast');
    if (!m.found && hypot(x, z) < 170 && abs(y - 30) < 170) {
      m.found = true;
      const n = masts.filter((q) => q.found).length;
      ping();
      say(
        n == masts.length
          ? 'All masts read. The whole desert is yours'
          : m.name + ' mast read. ' + n + ' of ' + masts.length,
      );
    }
  }
  for (const o of state.sea ? [] : solids)
    if (
      S.p.y < o.y &&
      (o.b === undefined || S.p.y > o.b) &&
      hypot(wrap(S.p.x - o.x), wrap(S.p.z - o.z)) < o.r + 1.5
    )
      return crash(o.m);
  if (!state.sea && !city.seen && state.playing && hypot(wrap(S.p.x - city.x), wrap(S.p.z - city.z)) < 1300) {
    city.seen = true;
    say('Meridane. Fly in through a gate and land on the plaza');
  }
  for (const L of state.sea ? [] : [towns, groves])
    for (const o of L)
      if (
        !o.seen &&
        state.playing &&
        hypot(wrap(S.p.x - o.x), wrap(S.p.z - o.z)) < 650 &&
        S.p.y - o.y < 600
      ) {
        o.seen = true;
        say(L == towns ? o.name + ', a wind-tower town' : 'Glass grove: spires made by lightning');
      }
  // keep coordinates small: the world repeats
  for (const c of ['x', 'z']) {
    const o = S.p[c] < 0 ? P : S.p[c] >= P ? -P : 0;
    if (o) {
      S.p[c] += o;
      cp[c] += o;
      const k = c == 'x' ? 0 : 2;
      for (let i = 0; i < DN; i++) dP[i * 3 + k] += o;
      for (let i = 0; i < FN; i++) fP[i * 3 + k] += o;
      shiftWorld(k, o);
    }
  }
}
export const kick = (k) => {
  const a = rnd() * 6.3,
    r = 3 + rnd() * 8,
    x = S.p.x + cos(a) * r,
    z = S.p.z + sin(a) * r;
  puff(
    x,
    gAt(x, z) + 0.4,
    z,
    (cos(a) * (3 + rnd() * 5) * k) / 2 + S.v.x * 0.25,
    1 + rnd() * 2.4,
    (sin(a) * (3 + rnd() * 5) * k) / 2 + S.v.z * 0.25,
    1.6 + rnd() * 1.8,
    3 + rnd() * 4,
  );
};
export const wash = (k) => {
  const a = rnd() * 6.3,
    r = 5 + rnd() * 7 + S.agl * 0.25,
    x = S.p.x + cos(a) * r,
    z = S.p.z + sin(a) * r,
    v = 9 + rnd() * 9;
  puff(
    x,
    pad(x, z) + 0.5,
    z,
    cos(a) * v * k,
    1.5 + rnd() * 4 * k,
    sin(a) * v * k,
    1.8 + rnd() * 2,
    3.5 + rnd() * 5,
  );
};
function crash(t) {
  say(t);
  S.dead = 1.7;
  for (let i = 0; i < 160; i++) kick(4);
  $('fade').style.opacity = 1;
  S.v.set(0, 0, 0);
  S.mode = S.hm = 0;
}
export function toggleGlide() {
  if (!Q.heli) return say('Only the Sirocco glides with locked wings');
  if (S.glide) {
    S.glide = false;
    S.hs = S.hy = null;
    return say('Wings beat again');
  }
  if (S.landed || S.mode) return say('Fly first, then glide');
  if (S.ias < 28) return say('Too slow to glide. Reach 100 km/h first');
  S.glide = true;
  say('Gliding, wings locked. Push H or ↑ to beat again');
}
