/* Flight physics of the helicopters. One rigid body; the main rotor comes from momentum and blade-element theory:
   the collective sets the blade angle, the air that the rotor pushes down lags behind, and the rotor speed is the
   balance between the engines and the power that the blades take. Lift in forward flight, ground effect, settling in
   its own downwash, blade stall and autorotation all come from that one balance. */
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
  sqrt,
  ss,
} from '../core/util.js';
import { S, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { gAt, wet as brine } from '../world/terrain.js';
import { bigH, rollH } from '../world/waves.js';
import { onDeck, onPad, pad } from '../world/landing.js';
import { Q } from '../aircraft/data.js';
import { O, TU } from '../aircraft/sirocco/tuning.js';
import { RO } from '../aircraft/heli/config.js';
import { thump } from '../core/sound.js';
import { cabin } from '../world/lift/crew.js';

const G = 9.81,
  RHO = 1.16,
  SL = 5.73; // lift slope of a blade
const F = V3(),
  M = V3(),
  up = V3(),
  fw = V3(),
  rt = V3(),
  n = V3(),
  air = V3(),
  vb = V3(),
  r = V3(),
  v = V3(),
  a = V3(),
  wt = V3(),
  Yw = V3(),
  lvl = V3(),
  Iw = V3(),
  gust = V3(),
  anchor = V3(),
  eu = new THREE.Euler(),
  qi = new THREE.Quaternion(),
  dq = new THREE.Quaternion();
let anchored = false,
  offT = 0,
  gUse = 1,
  brushed = 0,
  hs = null,
  warnT = 0;
export function resetHeli(cold = false) {
  Object.assign(RO, {
    om: cold ? 0 : 1,
    th: cold ? 0.02 : 0.13,
    a: 0,
    b: 0,
    vi: cold ? 0 : 9,
    T: 0,
    pw: cold ? 0 : 1e6,
    pe: cold ? 0 : 1.2e6,
    tt: 0,
    vrs: 0,
    brs: 0,
    lim: 1,
    stab: 0.68,
  });
  RO.i.fill(0);
  S.gear = 1;
  S.fold = 0;
  anchored = false;
  hs = null;
  offT = 0;
  gust.set(0, 0, 0);
}
/* F: the engines go to idle, and the air that flows up through the rotor keeps it turning */
export function autorotate() {
  if (S.glide) {
    S.glide = false;
    S.hy = null;
    return say('Engines back to flight power');
  }
  if (S.landed) return say('Fly first, then try an engine-off descent');
  if (S.agl < 60) return say('Too low for an engine-off descent. Climb above 60 m');
  S.glide = true;
  S.lowG = false;
  O.hover = false;
  hs = null;
  say('Engines idle: autorotation. Keep about 130 km/h. Push F for power');
}
const tookBy = () =>
  bigH(S.p.x, S.p.z) - rollH(S.p.x, S.p.z) > 40 ? 'The great wave took you' : 'A wave took you';
const ease = (x, y, dt, t) => x + (y - x) * (1 - exp(-dt / t));

export function stepHeli(dt, I, env, crash, kick) {
  const assist = $('assist').checked,
    m = TU.mass + TU.person * cabin.aboard,
    W = m * G,
    T = env.T,
    col = S.col || 0,
    boost = S.landed ? 0 : I.boost,
    run = O.sys == 2;
  S.mode = 0;
  S.fold = S.jt = S.tuck = S.flare = 0;
  S.gear = 1;
  up.set(0, 1, 0).applyQuaternion(S.q);
  fw.set(0, 0, -1).applyQuaternion(S.q);
  rt.set(1, 0, 0).applyQuaternion(S.q);
  qi.copy(S.q).invert();
  const k0 = exp(-dt * 0.9),
    ga = env.tb * TU.turb * 1.5 * sqrt(1 - k0 * k0);
  if (S.landed) gust.set(0, 0, 0);
  else
    gust.set(
      gust.x * k0 + (rnd() - 0.5) * 3.4 * ga,
      gust.y * k0 + (rnd() - 0.5) * 2.2 * ga,
      gust.z * k0 + (rnd() - 0.5) * 3.4 * ga,
    );
  air.copy(S.v).sub(env.wind).sub(gust);
  const V = air.length();
  vb.copy(air).applyQuaternion(qi);
  const al = V > 4 ? Math.atan2(-vb.y, max(-vb.z, 0.5)) : 0,
    be = V > 4 ? Math.atan2(vb.x, max(abs(vb.z), 3)) : 0,
    q = 0.5 * RHO * V * V,
    fast = ss(12, 42, -vb.z),
    agl = max(S.agl, 0);
  O.fast = S.fast = fast;
  S.alpha = al;
  S.ias = V;
  eul.setFromQuaternion(S.q);
  const pit = eul.x,
    yaw = eul.y,
    bank = eul.z,
    sy = sin(yaw),
    cy = cos(yaw),
    vf = -S.v.x * sy - S.v.z * cy,
    vr = S.v.x * cy - S.v.z * sy,
    vh = hypot(S.v.x, S.v.z);
  S.bankC = bank;

  /* ---- pilot and flight computer: wanted attitude, and wanted thrust in weights ---- */
  const my = I.my || 0,
    push = abs(I.pitch) > 0.05,
    side = clamp(I.roll + (I.mx || 0), -1, 1),
    slide = abs(side) > 0.05;
  O.rel = push || slide || abs(my) > 0.05 ? 0 : O.rel + dt;
  if (S.glide && S.landed) S.glide = false;
  S.gld = ease(S.gld || 0, S.glide ? 1 : 0, dt, 0.5);
  if (O.hover && push && I.pitch < 0 && vf > 20) O.hover = false;
  O.away = max(0, (O.away || 0) - dt);
  if (push || col || S.landed) O.away = 0;
  let esc = 0,
    pull = false;
  if (assist && !S.landed && !S.glide) {
    if (vh > 1.2 && vh <= 6 && col >= 0) {
      for (const t of [0.7, 1.5, 3])
        esc = max(esc, (gAt(S.p.x + S.v.x * t, S.p.z + S.v.z * t, t) + Q.foot + 2.5 - S.p.y) / t);
      esc = clamp(esc, 0, 5);
    }
    if (vh > 6) {
      let k = -1;
      for (const t of [1, 2, 3.5, 5.5, 8, 12]) {
        const d = max(vh, 28) * t,
          g =
            (t > 3.6 || vh < 14 ? gAt : topAt)(S.p.x + (S.v.x / vh) * d, S.p.z + (S.v.z / vh) * d, t) +
            min(38, 15 * t) * ss(8, 24, vh);
        k = max(k, (g - S.p.y) / d);
      }
      esc = clamp(k * vh, 0, 14);
    }
    const sink = max(0, -S.v.y);
    pull = sink > 9 && agl < 30 + sink * 2 + (sink * sink) / (2 * G * 0.4);
  }
  const gm = pull ? max(0, my) : my * lerp(0.42, my < 0 ? 0.8 : 0.6, fast);
  const TR = TU.tail,
    lt = TR.p[2],
    dragF = q * TU.fe;
  let pT = 0,
    bT = 0,
    nT = 0;
  // the body hangs under the disc: in still air the nose is a few degrees up and the left side is low
  const pTrim = clamp(TU.shaft + RO.a, -0.1, 0.14),
    bTrim =
      clamp(Math.atan((RO.tt * cos(TR.cant)) / max(RO.T, W * 0.5)) + RO.b, -0.12, 0.12) * (S.landed ? 0 : 1);
  const load1 = W / (RHO * PI * TU.R * (TU.W0 * TU.R) ** 2 * TU.N * TU.c),
    bankMax =
      Math.acos(clamp(load1 / (0.93 * (0.165 - 0.16 * max(0, V / (TU.W0 * TU.R) - 0.1))), 0.3, 0.95)) *
      lerp(0.6, 1, RO.lim);
  // engine-off landing: height above the ground that it reaches in a moment
  const hl = S.glide ? min(agl, S.p.y - Q.foot - gAt(S.p.x + S.v.x * 1.4, S.p.z + S.v.z * 1.4)) : agl,
    low = S.glide && (S.lowG = S.lowG ? hl < 75 : hl < 44); // the last part of an engine-off landing
  if (assist) {
    let need;
    if (push && !low) {
      need = -I.pitch * (I.pitch < 0 ? lerp(...TU.fwd, fast) : vf < -14 ? 0 : lerp(...TU.brake, fast));
      if (I.pitch < 0) need *= clamp((TU.vmax * (1 + 0.04 * boost) - vf) / 6, 0, 1);
      if (I.pitch < 0) need = (need + dragF / m) * RO.lim; // lift comes first, then speed
      hs = null;
    } else {
      const e = ss(0.1, 1.2, O.rel);
      if (hs === null || O.rel < 0.3) hs = O.hover ? 0 : vf;
      if (S.glide) hs = low ? 2 : clamp(hs, 30, 44);
      if (O.away > 0) hs = max(hs, 40);
      if (boost > 0.3 && !O.hover) hs = max(hs, vf);
      need =
        O.hover || hs < 9
          ? clamp(((O.hover ? 0 : O.away ? hs : 0) - vf) * 0.4, -3.4, 3.4)
          : clamp((hs - vf) * 0.45, -3, 2.6);
      if (low) need = clamp((lerp(3, 31, ss(5, 38, hl)) - vf) * 0.55, -4.8, 1.5) * (agl < 2.5 ? 0.4 : 1); // the speed falls with the height
      need = need * e + (dragF / m) * Math.sign(-vb.z);
    }
    if (need > 0) need *= 0.25 + 0.75 * RO.lim;
    const lean = Math.atan(clamp(need / G, -0.52, 0.52));
    pT = pTrim - lean + gm * 0.9;
    const av = !slide && !S.landed && vh > 25 ? wayOut(dt, S.v.x / vh, S.v.z / vh, vh, 0.16) : 0;
    if (slide)
      bT =
        -side * lerp(TU.slide * clamp((1 - (Math.sign(side) * vr) / TU.vSide) * 3, -1, 1), TU.turn, fast) +
        bTrim * (1 - fast);
    else if (av) bT = -av * 0.8;
    else
      bT =
        bTrim * (1 - 0.6 * fast) +
        (-clamp(-vr * (O.hover ? 0.5 : 0.26), -3, 3) / G) * (1 - fast) * ss(0.1, 1, O.rel);
    // no steeper than the blades and the engines can carry
    if (slide && fast > 0.5) bT = clamp(bT, -bankMax, bankMax);
    if (O.hover && !push && !slide && vh < 2.5 && O.rel > 2) {
      if (!anchored) (anchor.copy(S.p), (anchored = true));
      const ex = anchor.x - S.p.x,
        ez = anchor.z - S.p.z;
      if (hypot(ex, ez) > 60) anchored = false;
      else {
        pT -= clamp(-ex * sy - ez * cy, -9, 9) * 0.0065;
        bT -= clamp(ex * cy - ez * sy, -9, 9) * 0.0065;
      }
    } else anchored = false;
    let vt;
    if (S.hy === null || S.hy === undefined || abs(S.hy - S.p.y) > 25)
      S.hy = S.p.y + clamp(S.v.y, -10, 8) * 0.9;
    // straight down it stays slower than its own downwash
    const sinkMax = lerp(4.2, TU.sink, ss(7, 18, V));
    if (col > 0) vt = TU.climb * col * (1 + TU.climbB * boost);
    else if (col < 0) vt = max(sinkMax * col, -(0.6 + TU.flare * agl));
    else if (abs(gm) > 0.04 && vf > 8) vt = clamp(vf * Math.tan(gm), -45, TU.vyMax);
    else vt = clamp((S.hy - S.p.y) * 0.55, -3.5, 3.5);
    if (O.away > 0) vt = max(vt, 4);
    if (esc > 0.3) {
      vt = max(vt, esc + 1.5);
      if (esc > 9 && vf > 22) pT = max(pT, 0.24);
    }
    if (pull) vt = max(vt, 2);
    if (col || abs(gm) > 0.04 || esc > 0.3 || pull) S.hy = S.p.y + S.v.y * 0.7;
    const az = clamp(
      (vt - S.v.y) * TU.azK,
      -5.5,
      S.v.y < -7 || esc > 0.3 ? 8 : S.landed || agl < 3 ? 2 : TU.azUp,
    );
    nT = (1 + (az > 0 ? az * max(0.15, RO.lim) : az) / G) / max(up.y, 0.5);
    if (S.landed && col <= 0) nT = 0.06;
  } else {
    if (!S.landed || col > 0) S.pow = clamp(S.pow + col * dt * 0.35);
    else S.pow = max(0, S.pow - dt * 0.4);
  }

  /* ---- main rotor ---- */
  const A = PI * TU.R ** 2,
    sg = (TU.N * TU.c) / (PI * TU.R),
    Om = max(RO.om, 0.02) * TU.W0,
    Vt = Om * TU.R;
  // the thrust points along the shaft plus the tilt of the disc
  n.set(sin(RO.b), cos(RO.b) * cos(TU.shaft + RO.a), -sin(TU.shaft + RO.a))
    .normalize()
    .applyQuaternion(S.q);
  const Vc = air.dot(n),
    Vx = sqrt(max(0, V * V - Vc * Vc)),
    mu = Vx / max(Vt, 20),
    lam = (Vc + RO.vi) / max(Vt, 20),
    half = 0.5 * sg * SL * RHO * A * Vt * Vt,
    f1 = (1 + 1.5 * mu * mu) / 3,
    ge = agl < 2 * TU.R && mu < 0.12 ? 1 / (1 - 0.055 * (TU.R / (agl + Q.foot + TU.hub[1])) ** 2) : 1,
    ctm = 0.165 - 0.16 * max(0, mu - 0.1), // where the blades begin to stall
    wMax = 0.97 * ctm * RHO * A * Vt * Vt * sg,
    angle = (w) => (min(w / ge, wMax) / max(half, 1) + lam / 2) / f1, // blade angle for a thrust
    vh0 = sqrt(W / (2 * RHO * A));
  let thT;
  if (!run) thT = 0.02;
  else if (S.glide) {
    // low pitch keeps the rotor turning; near the ground the stored energy stops the descent
    const keep = 0.055 + clamp((RO.om - 1) * 1.6, -0.06, 0.1);
    thT =
      low && assist
        ? angle(clamp(1 + (-clamp(0.6 + max(0, hl) * 0.25, 0.7, 11.5) - S.v.y) * 0.28, 0.15, 1.7) * W)
        : keep + max(0, col) * 0.16;
  } else thT = assist ? angle(nT * W * lerp(0.82, 1, ss(0, 0.2, RO.lim))) : 0.015 + 0.27 * S.pow;
  thT = clamp(thT, 0.005, 0.33);
  RO.th += clamp(thT - RO.th, -0.4 * dt, 0.4 * dt);
  let Th = half * (RO.th * f1 - lam / 2);
  const ct = Th / max(RHO * A * Vt * Vt * sg, 1),
    over = max(0, abs(ct) - ctm);
  RO.brs = ease(RO.brs, ss(0.9, 1.08, abs(ct) / ctm), dt, 0.15);
  if (over > 0) Th = Math.sign(Th) * (abs(Th) - over * 0.75 * RHO * A * Vt * Vt * sg);
  // a fast vertical descent into its own downwash
  const u = -Vc / vh0,
    vr1 = ss(0.45, 0.8, u) * ss(1.9, 1.3, u) * ss(1.1, 0.6, Vx / vh0) * (S.landed ? 0 : 1);
  RO.vrs = ease(RO.vrs, vr1, dt, 0.5);
  Th *= (1 - 0.32 * RO.vrs * (1 + 0.35 * sin(T * 5.3) + 0.3 * sin(T * 8.9))) * ge;
  Th = max(Th, -0.3 * W);
  RO.T = Th;
  RO.vi = clamp(ease(RO.vi, Th / (2 * RHO * A * max(hypot(Vx, Vc + RO.vi), 0.45 * vh0)), dt, 0.13), -4, 30);
  const Pm =
      Th * (Vc + 1.13 * RO.vi) +
      ((RHO * A * Vt ** 3 * sg) / 8) *
        (0.0095 + 0.9 * max(0, abs(ct) - 0.09) ** 2 + over * 2.5) *
        (1 + 4.65 * mu * mu),
    Pt = abs(RO.tt) * sqrt(abs(RO.tt) / (2 * RHO * PI * TR.R ** 2)) * 1.25 + 30e3 * RO.om ** 3,
    Pn = Pm + Pt;
  RO.Q = Pm / Om;
  RO.pw = Pn;
  // engines: the governor keeps the rotor speed; the power needs a moment to build up
  const spool = ss(0.3, 0.98, O.boot),
    Pmax = TU.P * (1 - 0.1 * env.sn) * (0.75 + 0.25 * O.cond),
    Plim = lerp(TU.Pc, Pmax, max(boost, S.landed || agl < 12 ? 1 : 0.3));
  let want;
  if (S.glide) want = 0;
  else if (!run) want = RO.om < spool * 1.0 ? 5e5 * spool : 0;
  else want = clamp(Pn + (1 - RO.om) * 9e6, 0, Pmax);
  RO.pe = ease(RO.pe, want, dt, want > RO.pe ? 0.35 : 0.5);
  RO.eng = RO.pe / TU.P;
  if (!run) RO.om = ease(RO.om, O.sys == 0 ? 0 : spool, dt, O.sys == 1 ? 0.9 : 1.6);
  else RO.om = clamp(RO.om + ((RO.pe - Pn) / (TU.J * Om * TU.W0)) * dt, 0.3, 1.13);
  // the flight computer never asks for more than the engines can give
  RO.lim = clamp(RO.lim + (Pn > Plim * 0.97 || (RO.om < 0.972 && !S.glide) ? -0.9 : 0.3) * dt, 0, 1);

  /* ---- forces ---- */
  F.copy(n).multiplyScalar(Th);
  F.y -= W;
  // body drag: small from the front, large from the side and from above
  F.addScaledVector(rt, -0.5 * RHO * TU.side * vb.x * abs(vb.x));
  F.addScaledVector(up, -0.5 * RHO * 17 * vb.y * abs(vb.y) * 0.6);
  F.addScaledVector(fw, 0.5 * RHO * TU.fe * vb.z * abs(vb.z) * (1 + 1.5 * min(1, abs(al))));
  /* ---- torque, in body axes ---- */
  M.set(0, 0, 0);
  const auth = max(Th, 0.15 * W) * TU.hub[1] + TU.Kb * RO.om ** 2;
  M.y -= RO.Q; // the body wants to turn against the rotor
  // tailplane: slow down 39 degrees, fast about level, as its computer does
  const sT = lerp(0.68, 0.0, ss(15, 42, V)) - clamp((RO.th - 0.17) * -0.3, -0.05, 0.08);
  RO.stab = ease(RO.stab, clamp(sT, -0.157, 0.68), dt, 0.6);
  const wash = ss(8, 20, Vx) * ss(34, 20, Vx), // the downwash of the rotor strikes the tail at low speed
    aS = clamp(al + RO.stab - 0.02, -0.35, 0.35),
    Ls = q * TU.stab * 3.4 * aS * 0.8;
  F.addScaledVector(up, Ls);
  M.x -= Ls * TU.stabZ;
  M.x += wash * 2600 * (assist ? 0.4 : 1);
  const Lf = -q * 5.2 * 2.2 * clamp(be, -0.4, 0.4); // fin
  M.y += Lf * lt * 0.8;
  M.x -= S.w.x * (q * 26 + 9000);
  M.y -= S.w.y * (q * 32 + 9000);
  M.z -= S.w.z * (q * 9 + 5000);
  /* wanted rates */
  lvl.set(cy, 0, -sy).applyQuaternion(qi);
  Yw.set(0, 1, 0).applyQuaternion(qi);
  if (assist) {
    const lp = lerp(...TU.pitchR, fast),
      lr = lerp(...TU.rollR, fast);
    wt.copy(lvl).multiplyScalar(clamp((clamp(pT, -0.62, 0.55) - pit) * 2.1, -lp, lp));
    wt.z += clamp((bT - bank) * 2.5, -lr, lr);
    let yr = -I.yaw * lerp(...TU.yawR, fast);
    if (cos(bank) > 0.1)
      yr += ((G * Math.tan(clamp(bank - bTrim * 0.4, -1.1, 1.1))) / max(V, 18)) * ss(10, 30, V);
    yr -= clamp(be, -0.5, 0.5) * 1.2 * fast;
    wt.addScaledVector(Yw, yr);
  } else {
    wt.set((I.pitch * 0.8 + my * 1.0) * lerp(1, 0.75, fast), 0, -side * lerp(1.3, 1.1, fast));
    wt.addScaledVector(lvl, (TU.shaft - pit) * 0.25);
    wt.addScaledVector(Yw, -I.yaw * lerp(1, 0.3, fast) - be * 0.8 * fast);
    wt.z -= (bank - bTrim) * 0.2 * (slide ? 0 : 1);
    wt.addScaledVector(Yw, ((G * Math.tan(clamp(bank, -1, 1))) / max(V, 22)) * 0.8 * ss(14, 36, V));
  }
  if (!calm && !S.landed) {
    const j = 0.014 * TU.turb * (1 - 0.5 * fast) + 0.05 * RO.vrs + 0.03 * RO.brs;
    wt.x += j * (sin(T * 1.7) + 0.6 * sin(T * 3.9 + 1));
    wt.z += j * 1.4 * (sin(T * 1.3 + 2) + 0.6 * sin(T * 3.3));
    wt.y += j * sin(T * 0.9);
  }
  // cyclic stick: the disc tilts first, and then it pulls the body along. Small integrals remove steady errors
  const gate = S.landed ? 0 : 1,
    kw = assist ? 5.2 : 3.4;
  for (const [i, ax] of ['x', 'y', 'z'].entries())
    RO.i[i] = gate ? clamp(RO.i[i] + (wt[ax] - S.w[ax]) * dt * 2.2, -1.2, 1.2) : 0;
  const Mx = TU.ix * ((wt.x - S.w.x) * kw + RO.i[0]) - M.x + RO.tt * sin(TR.cant) * lt,
    Mz = TU.iz * ((wt.z - S.w.z) * kw * 1.25 + RO.i[2]) - M.z + RO.tt * cos(TR.cant) * (TR.p[1] - 0.2),
    hz = TU.hub[2] * Th * cos(TU.shaft + RO.a); // lift ahead of the centre raises the nose
  const aT =
      clamp((-(Mx + hz) / auth) * 1 - (Th * TU.shaft * TU.hub[1]) / auth, -0.21, 0.21) *
      (S.landed ? 0.12 : 1),
    bC = clamp(-Mz / auth, -0.16, 0.16) * (S.landed ? 0.12 : 1);
  RO.a = ease(RO.a, run ? aT : 0, dt, 0.075);
  RO.b = ease(RO.b, run ? bC : 0, dt, 0.075);
  RO.cone = ease(
    RO.cone,
    clamp((Th / W) * 0.052 - 0.05 * (1 - RO.om) ** 2 * (RO.om < 0.6 ? 1 : 0), -0.06, 0.13),
    dt,
    0.15,
  );
  M.x -= RO.a * auth + Th * TU.shaft * TU.hub[1] + hz;
  M.z -= RO.b * auth;
  // tail rotor: holds the torque, and the pedals ask for more or less of it
  const My = TU.iy * ((wt.y - S.w.y) * 3.6 + RO.i[1]) - M.y,
    tT =
      run || RO.om > 0.5
        ? clamp(My / (lt * cos(TR.cant)), -0.35 * TR.max, TR.max * RO.om ** 2) *
          (S.landed && Th < 0.3 * W ? 0.15 : 1)
        : 0;
  RO.tt = ease(RO.tt, tT, dt, 0.09);
  const fx = RO.tt * cos(TR.cant),
    fy = RO.tt * sin(TR.cant);
  F.addScaledVector(rt, fx).addScaledVector(up, fy);
  M.y += fx * lt;
  M.x -= fy * lt;
  M.z -= fx * (TR.p[1] - 0.2) * (S.landed ? 0 : 1);
  if (!S.landed) {
    const t = env.tb * TU.turb * 1500 * (1 + V / 60);
    M.x += t * sin(T * 3.1 + S.p.x * 0.02);
    M.z += t * 0.35 * sin(T * 2.2 + 1 + S.p.z * 0.02);
  }

  /* ---- wheels ---- */
  let touch = 0,
    legF = 0;
  for (let i = 0; i < 3; i++) {
    const w = TU.share[i],
      kS = (w * W) / 0.16,
      cS = 2 * 0.65 * sqrt(kS * m * w);
    r.set(TU.feet[i][0], -Q.foot - 0.16, TU.feet[i][1]).applyQuaternion(S.q);
    const pen = pad(S.p.x + r.x, S.p.z + r.z) - (S.p.y + r.y);
    O.comp[i] = max(0, pen);
    if (pen <= 0) continue;
    v.copy(S.w).applyQuaternion(S.q).cross(r).add(S.v);
    const N = clamp(kS * pen + (pen > 0.42 ? kS * 7 * (pen - 0.42) : 0) - cS * v.y, 0, 7 * W);
    touch++;
    legF += N;
    // tyres: they roll forward, and grip to the side
    const sF = v.x * fw.x + v.z * fw.z,
      sR = v.x * rt.x + v.z * rt.z,
      br = push && I.pitch < 0 && assist && S.landed && Th > 0.25 * W ? 0.05 : 0.45,
      cap = (x, g) => clamp(-x * m * w * 9, -g * N, g * N),
      aF = cap(sF, br),
      aR = cap(sR, 0.7);
    a.set(fw.x * aF + rt.x * aR, N, fw.z * aF + rt.z * aR);
    F.add(a);
    M.add(r.cross(a).applyQuaternion(qi));
  }
  O.comp[3] = 0;

  /* ---- motion ---- */
  const was = S.v.y;
  F.divideScalar(m);
  S.v.addScaledVector(F, dt);
  gUse = ease(gUse, (F.x * up.x + (F.y + G) * up.y + F.z * up.z) / G, dt, 0.04);
  S.g = gUse;
  Iw.set(TU.ix * S.w.x, TU.iy * S.w.y, TU.iz * S.w.z);
  a.copy(S.w).cross(Iw);
  S.w.x += ((M.x - a.x) / TU.ix) * dt;
  S.w.y += ((M.y - a.y) / TU.iy) * dt;
  S.w.z += ((M.z - a.z) / TU.iz) * dt;
  S.w.clampLength(0, 4);
  S.ctl.set(-RO.a * 5, RO.tt / TR.max, -RO.b * 5);
  if (touch > 2 && Th < 0.3 * W && hypot(S.v.x, S.v.z) < 0.3) S.v.x = S.v.z = 0;
  dq.setFromEuler(eu.set(S.w.x * dt, S.w.y * dt, S.w.z * dt, 'XYZ'));
  S.q.multiply(dq).normalize();
  S.p.addScaledVector(S.v, dt);
  const gy = pad(S.p.x, S.p.z);
  S.agl = max(0, S.p.y - Q.foot - gy);
  RO.az = (RO.az + RO.om * TU.W0 * dt) % (2 * PI);
  RO.taz = (RO.taz + RO.om * TR.W * dt) % (2 * PI);

  /* ---- shared values for the display, the dust and the sound ---- */
  O.n += (Th / W - O.n) * (1 - exp(-dt * 12));
  O.load = max(0, RO.pw / TU.Pc);
  O.f = RO.om * 8;
  S.hz = RO.om * 8;
  O.phase += RO.om * TU.W0 * 2 * dt; // the camera trembles four times in each turn of the rotor
  O.A = TU.amp;
  S.amp = RO.om * (0.2 + 0.25 * ss(50, 85, V) + 0.35 * ss(10, 16, V) * ss(26, 18, V) + RO.vrs + RO.brs * 0.7);
  S.hov = 1 - fast;
  S.eff = S.effC = O.load;
  S.th = Th;
  S.stall = 0;
  if (assist) S.pow = clamp((RO.th - 0.015) / 0.27);
  const hv = (O.hover || abs(vf) < 14) && V < 18 && !S.landed ? 1 : 0;
  S.hm = clamp((S.hm || 0) + clamp(hv - (S.hm || 0), -dt / 0.8, dt / 0.8));
  O.mode = S.landed
    ? ['Cold', 'Starting', touch && Th > 0.4 * W ? 'Lift-off' : 'Flat pitch', 'Shut down'][O.sys]
    : S.glide
      ? 'Autorotation'
      : RO.vrs > 0.4
        ? 'Settling in its own downwash'
        : O.hover && hv
          ? agl < 25 && col < 0
            ? 'Landing'
            : 'Hover hold'
          : hv
            ? 'Hover'
            : fast > 0.9
              ? 'Cruise'
              : 'Forward flight';
  if (T > warnT && !S.landed) {
    const t =
      RO.vrs > 0.6
        ? 'Settling in your own downwash: fly forward'
        : RO.brs > 0.75
          ? 'Rotor blades stall: ease the turn'
          : S.glide && RO.om < 0.8
            ? 'Low rotor speed: lower the collective'
            : 0;
    if (t) (say(t), (warnT = T + 6));
  }

  /* ---- contact ---- */
  if (touch) {
    offT = 0;
    if (!S.landed) {
      const sink = max(0, -was),
        h = hypot(S.v.x, S.v.z),
        strip = onDeck(),
        deep = state.sea ? bigH(S.p.x, S.p.z) > 3 : brine(S.p.x, S.p.z) && !onPad();
      if (deep && !strip) return crash(!state.sea ? 'You ditched in the brine' : tookBy());
      if (sink > 6) return crash('You hit the ground too hard');
      if (h > 24) return crash('You touched down too fast');
      if (up.y < 0.8) return crash('It rolled over: the ground is too steep');
      if (assist && !S.glide && col >= 0 && (h > 5 || I.pitch < -0.3)) {
        S.hy = S.p.y + 4;
        S.v.y = max(S.v.y, 1);
        if (T > brushed) (thump(sink + 0.3), kick(2.6));
        brushed = T + 0.4;
        return;
      }
      if (touch > 1 || sink > 1.2 || Th < 0.8 * W) {
        const auto = S.glide;
        S.landed = true;
        S.glide = false;
        S.sink = sink;
        S.pow = min(S.pow, 0.3);
        thump(sink + 0.6);
        say(
          (auto
            ? 'Engine-off landing, '
            : state.sea && !strip
              ? 'On the water, '
              : sink < 1.6
                ? 'Soft landing, '
                : 'Landed, ') +
            sink.toFixed(1) +
            ' m/s. Hold Ctrl to shut down, Space to lift off',
        );
        for (let i = 0; i < 46; i++) kick(2.6);
      }
    } else if (up.y < 0.6) return crash('It rolled over');
  } else {
    offT += dt;
    if (offT > 0.15 && S.landed) {
      S.landed = false;
      O.hover = true;
      S.hy = null;
      hs = null;
    }
    if (gy > S.p.y - TU.belly) return crash('You hit the ground');
  }
  if (state.sea && S.landed && !onDeck() && bigH(S.p.x, S.p.z) > 3) return crash(tookBy());
  O.legs = legF / W;
}
