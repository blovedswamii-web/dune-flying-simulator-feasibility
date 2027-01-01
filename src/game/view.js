/* Aircraft pose, camera and display */
import {
  $,
  PI,
  V3,
  abs,
  calm,
  clamp,
  cos,
  cp,
  cq,
  dq,
  eul,
  exp,
  hypot,
  lerp,
  max,
  min,
  rnd,
  sin,
  ss,
  tv,
} from '../core/util.js';
import { I, S, ST, WIND, look, mouse, state } from '../core/state.js';
import { CELL, H, N, at, city, gAt, masts, slope, station, wet, wrap } from '../world/terrain.js';
import { U, cam, shTex } from '../core/renderer.js';
import { bigH, nextRoller } from '../world/waves.js';
import { RIG } from '../world/rig/plan.js';
import { onPad, pad, stormEdge } from '../world/landing.js';
import { onStrip, strip } from '../world/runway.js';
import { rings } from '../world/ground.js';
import { NAV, craft, pilots, sunL } from '../aircraft/parts.js';
import { body2 } from '../aircraft/sirocco.js';
import { fins, setBoost } from '../aircraft/sirocco/hull.js';
import { cabin, canopy, lever, panel, pedals, stick } from '../aircraft/sirocco/cabin.js';
import { poseGear } from '../aircraft/sirocco/gear.js';
import { poseWings } from '../aircraft/sirocco/wings.js';
import { O, TU } from '../aircraft/sirocco/tuning.js';
import { fins5, gear5, tint5, wings5 } from '../aircraft/khamsin.js';
import { setBoost as boost5 } from '../aircraft/khamsin/hull.js';
import * as C5 from '../aircraft/khamsin/cabin.js';
import { drawPanel as panel5 } from '../aircraft/khamsin/panel.js';
import { drawPanel } from './instruments.js';
import { drawGlass } from '../aircraft/heli/panel.js';
import { poseHeli } from '../aircraft/heli/pose.js';
import { tuningTick } from './tuning-panel.js';
import { fan, fanB, fanDoor, flame, hotM, jet, noz } from '../aircraft/f35.js';
import { jet4 } from '../aircraft/f22.js';
import { poseB2 } from '../aircraft/b2.js';
import { Q, cock, dashT, dg, kind } from '../aircraft/data.js';
import { DN, SN, dA, dGeo, dMat, dP, dV, puff, sGeo, sMat, sO, sP } from '../effects/dust.js';
import { WP, armsHud } from './weapons.js';
import { rumble } from '../core/sound-dredge.js';
import { placesHud } from '../world/dredge.js';
import { Hh, hc } from '../core/post.js';
import { G, VREF, kick, wash } from './flight.js';
import { liftShake } from '../core/sound-lift.js';
import { liftCam, liftHud, liftPlaces, opsTick } from './lift-study.js';
import { extra } from '../world/dredge.js';
import { harrowShake } from '../world/harrow/manager.js';
import { thick } from '../effects/harrow-sand.js';
import { studyHud, studyTick, watch, watchCam } from './harrow-study.js';
import { zoom } from './input.js';
import { cabin as cabin6 } from '../world/lift/crew.js';

export function pose(dt) {
  craft.position.copy(S.p);
  craft.quaternion.copy(S.q);
  const V = S.ias;
  if (Q.heli)
    S.gear = clamp(S.gear + clamp((S.landed ? 1 : O.gearT) - S.gear, -dt / TU.gearT, dt / TU.gearT));
  else {
    S.gear = lerp(
      S.gear,
      S.landed || (S.mode == 1 && V < (Q.ctol ? 125 : 90)) || (S.agl < 45 && V < 95) ? 1 : 0,
      1 - exp(-dt * 2.2),
    );
    // legs: a damped spring takes the touchdown
    S.cv += (-(S.cy + (S.landed ? 0.07 * (1 - min(S.eff * 1.6, 1)) : 0)) * 110 - S.cv * 9) * dt;
    S.cy = clamp(S.cy + S.cv * dt, -0.42, 0.1);
    Q.legs.forEach((l, i) => {
      l.rotation.x = (1 - S.gear) * (i == 2 ? 1.45 : -1.45);
      l.visible = S.gear > 0.04;
      l.position.y = -0.45 - S.cy;
    });
  }
  Q.own
    ? poseB2(dt, S, I)
    : Q.ctol
      ? poseF22(dt)
      : Q.jet
        ? poseJet(dt)
        : Q.rotor
          ? poseHeli(dt, kind, WP.mis)
          : Q.heavy
            ? poseKhamsin(dt)
            : poseSirocco(dt);
  if (Q.jet) Q.body.position.y += S.cy;
  for (const n of NAV) {
    const t = U.uTime.value % 1.4,
      k =
        n.mode == 1
          ? t < 0.06 || (t > 0.16 && t < 0.22)
            ? 2.2
            : 0.05
          : n.mode == 2
            ? ss(0.4, 0.1, U.uSun.value.y) * 0.9 + 0.12
            : 1;
    n.m.material.color.copy(n.c).multiplyScalar(k);
  }
  const lit = state.sea
    ? 9
    : S.p.y -
      H[(Math.round(S.p.z / CELL) & (N - 1)) * N + (Math.round(S.p.x / CELL) & (N - 1))] -
      600 *
        (shTex.image.data[
          ((Math.round(S.p.z / CELL) & (N - 1)) * N + (Math.round(S.p.x / CELL) & (N - 1))) * 2 + 1
        ] /
          255) **
          2;
  sunL.intensity = sunL.base * ss(-3, 2, lit) * (1 - 0.9 * ST.near);
  sunL.position.copy(S.p).addScaledVector(U.uSun.value, 45);
  sunL.target.position.copy(S.p);
  if (!S.dead && state.playing && (state.sea || !wet(S.p.x, S.p.z))) {
    if (Q.heli) downwash(dt);
    else {
      const hm = S.hm * min(1, S.eff * 1.7);
      if (S.agl < 32 && hm > 0.08) {
        S.wd = (S.wd || 0) + (1 - S.agl / 32) ** 1.3 * hm * (onPad() ? 0.7 : 5.5) * dt * 60;
        while (S.wd > 1) {
          S.wd--;
          wash(0.6 + 0.5 * hm);
        }
      }
      if (S.agl < 26 && hm < 0.5 && V > 25) {
        const n = (1 - S.agl / 26) * V * 0.02;
        for (let i = 0; i < n; i++) if (rnd() < 0.75) kick(1.6);
      }
    }
  } else S.haze = 0;
  for (let i = 0; i < DN; i++) {
    const v = dV[i];
    if (v[3] <= 0) {
      dA[i * 2] = 0;
      continue;
    }
    v[3] -= dt;
    const t = 1 - v[3] / v[4],
      d = exp(-dt * 1.4);
    v[0] = v[0] * d + WIND.x * 3 * dt;
    v[1] *= d;
    v[2] = v[2] * d + WIND.z * 3 * dt;
    for (let c = 0; c < 3; c++) dP[i * 3 + c] += v[c] * dt;
    dA[i * 2] = (Q.heli ? 0.3 : 0.2) * ss(0, 0.12, t) * (1 - t);
    dA[i * 2 + 1] = v[5] * (0.6 + 2.2 * t);
  }
  dGeo.attributes.position.needsUpdate = dGeo.attributes.aA.needsUpdate = true;
}
/* The beating wings push the air down and out: a ring of dust, loose grains, and a haze that builds up in a long hover */
function downwash(dt) {
  const k = clamp(O.n) * ss(34, 2, S.agl) ** 1.2 * (S.landed ? 0.75 : 1),
    soft = onPad() || onStrip(S.p.x, S.p.z) ? 0.22 : 1;
  S.haze = clamp((S.haze || 0) + ((k * soft * (state.sea ? 0 : 1) > 0.25 ? k * 0.16 : -0.22) - 0.02) * dt);
  S.wd = (S.wd || 0) + k * soft * 7.5 * Q.size * dt * 60;
  const V = 1 + S.haze * 0.5;
  while (S.wd > 1) {
    S.wd--;
    const a = rnd() * 6.283,
      r = (4 + rnd() * 9) * Q.size + S.agl * 0.22,
      x = S.p.x + cos(a) * r,
      z = S.p.z + sin(a) * r,
      v = (8 + rnd() * 13) * (0.5 + 0.6 * k) * Q.size,
      sw = 0.35; // the ring also turns a little
    if (rnd() < 0.3)
      puff(
        x,
        pad(x, z) + 0.15,
        z,
        cos(a) * v * 1.5,
        1 + rnd() * 3.5,
        sin(a) * v * 1.5,
        0.5 + rnd() * 0.7,
        0.22 + rnd() * 0.35,
      ); // grains
    else
      puff(
        x,
        pad(x, z) + 0.5,
        z,
        (cos(a) - sin(a) * sw) * v,
        0.6 + rnd() * 3.4 * k,
        (sin(a) + cos(a) * sw) * v,
        (1.8 + rnd() * 2.4) * V,
        (3 + rnd() * 5) * V,
      );
  }
  if (S.agl < 26 && S.ias > 25 && rnd() < dt * S.ias * 0.7) kick(1.6);
}
let js = { p: 0, r: 0, y: 0 };
function poseF22(dt) {
  const c = S.ctl,
    k = 1 - exp(-dt * 12),
    J = jet4,
    T = U.uTime.value,
    ld = S.gear * ss(150, 100, S.ias),
    ro = (g, x) => g.quaternion.setFromAxisAngle(g.ax, x),
    bz = calm ? 0 : 0.01 * ss(60, 160, S.ias) + 0.02 * ss(0.2, 0.5, S.alpha),
    fl = (n) => bz * sin(T * 47 + n * 2);
  js.p = lerp(js.p, clamp(c.x * 1.1 + I.pitch * 0.2, -0.5, 0.5), k);
  js.r = lerp(js.r, clamp(-c.z * 0.28, -0.4, 0.4), k);
  js.y = lerp(js.y, clamp(-c.y * 0.8 + I.yaw * 0.25, -0.4, 0.4), k);
  J.slat.forEach((g) => ro(g, -(0.45 * ss(0.05, 0.3, S.alpha) + 0.3 * ld)));
  J.flap.forEach(([f, q], i) => ro(f, 0.55 * ld - js.r * q * 0.45 - S.brake * 0.5 * (1 - ld) + fl(i)));
  J.ail.forEach(([f, q], i) => ro(f, 0.25 * ld - js.r * q * 0.9 + S.brake * 0.6 * (1 - ld) + fl(i + 2)));
  J.stab.forEach(([f, q], i) => (f.rotation.x = js.p * -0.85 - js.r * q * 0.4 + fl(i + 4)));
  J.rud.forEach((f, i) => ro(f, js.y + (i ? 1 : -1) * S.brake * 0.45));
  // both flat nozzles turn together, up to 20 degrees, and open for the afterburner
  const vec = clamp(js.p * 0.8, -0.35, 0.35),
    open = 0.12 - 0.09 * S.ab;
  for (const n of J.noz) {
    n.up.rotation.x = vec + open;
    n.lo.rotation.x = vec - open;
    n.fl.parent.rotation.x = vec;
    n.fl.set(S.ab);
  }
  J.bay.forEach(([d, q]) => (d.rotation.z = q * 1.45 * WP.door));
  J.gd.forEach(([d, q]) => (d.rotation.z = q * ss(0.05, 0.6, S.gear) * 1.5));
  J.side.forEach(([d, q, e]) => (d.rotation.z = d.base + (e ? -1 : 1) * q * 1.5 * WP.door));
  J.aux.forEach(([d, q]) => (d.rotation.x = -0.45 * S.gear));
  J.fan.forEach((f) => (f.rotation.z += dt * (6 + 30 * S.eff)));
  hotM.color.setRGB(0.25 + 3 * S.eff, 0.06 + 0.8 * S.eff * S.eff, 0.02 + 0.3 * S.eff ** 3);
  const m = ss(4, 7.5, S.g) * 0.75 + ss(285, 320, S.ias) * (1 - ss(338, 350, S.ias)) * 0.4;
  J.vap.forEach((p, i) => (p.material.opacity = m * (0.8 + 0.2 * sin(T * 23 + i))));
  Q.body.position.y = 0;
}
function poseJet(dt) {
  const c = S.ctl,
    k = 1 - exp(-dt * 12),
    h = ss(0, 0.45, S.hm),
    v = ss(0.3, 1, S.hm);
  js.p = lerp(js.p, clamp(c.x * 1.1 + I.pitch * 0.16, -0.45, 0.45), k);
  js.r = lerp(js.r, clamp(-c.z * 0.28, -0.4, 0.4), k);
  js.y = lerp(js.y, clamp(-c.y * 0.8 + I.yaw * 0.25, -0.4, 0.4), k);
  const T = U.uTime.value,
    bz = calm ? 0 : 0.012 * ss(60, 160, S.ias) + 0.02 * ss(0.15, 0.35, S.alpha),
    fl = (k) => bz * sin(T * 47 + k * 2),
    ro = (g, x) => g.quaternion.setFromAxisAngle(g.ax, x);
  jet.slat.forEach((g, i) => ro(g, -(0.42 * ss(0.05, 0.26, S.alpha) + 0.3 * h) * 1));
  jet.flap.forEach(([f, q], i) =>
    ro(
      f,
      0.62 * h +
        0.2 * S.gear * (1 - h) +
        0.12 * ss(0.08, 0.3, S.alpha) -
        js.p * 0.22 -
        js.r * q * 0.8 +
        (i ? -1 : 1) * 0 -
        S.brake * 0.35 +
        fl(i),
    ),
  );
  jet.stab.forEach(([f, q], i) => (f.rotation.x = js.p * -0.8 - js.r * q * 0.45 - 0.1 * h + fl(i + 3)));
  jet.rud.forEach((f, i) => ro(f, js.y + (i ? 1 : -1) * S.brake * 0.45 + fl(i + 5) * 0.5));
  const nzl = v * (1.62 - clamp((S.af * Q.vec) / G, -0.25, 0.45));
  noz.seg.forEach((g) => {
    g.rotation.x = nzl / 3;
    g.rotation.y = js.y * 0.12 * v;
  });
  noz.tip.children.forEach((p) =>
    p.children.forEach?.((b) => {
      if (b.petal) b.rotation.x = 0.27 - 0.2 * S.ab - 0.08 * h;
    }),
  );
  fanDoor.rotation.x = -0.02 + h * 1.2;
  fan.visible = S.hm > 0.02;
  fanB.rotation.y -= dt * (10 + S.eff * 46) * v;
  jet.door.forEach(([d, q]) => (d.rotation.z = q * h * 1.5));
  jet.aux.forEach(([d, q]) => (d.rotation.z = -q * (0.27 + h)));
  jet.bay.forEach(([d, q]) => (d.rotation.z = q * (0.1 + 1.45 * WP.door)));
  jet.gd.forEach(([d, q]) => (d.rotation.z = q * ss(0.05, 0.6, S.gear) * 1.5));
  jet.post.forEach((m) => m.material.color.setRGB(1.6 * v, 0.6 * v, 0.25 * v));
  flame.set(S.ab);
  hotM.color.setRGB(0.25 + 3 * S.eff, 0.06 + 0.8 * S.eff * S.eff, 0.02 + 0.3 * S.eff ** 3);
  const m = ss(3.8, 6.5, S.g) * 0.75 + ss(285, 320, S.ias) * (1 - ss(338, 350, S.ias)) * 0.4;
  jet.vap.forEach((p, i) => (p.material.opacity = m * (0.8 + 0.2 * sin(U.uTime.value * 23 + i))));
  Q.body.position.y = 0;
}
/* Animation of the Sirocco. The wings read the commands that the physics worked out */
function poseSirocco(dt) {
  if (!state.playing) {
    // behind the menu
    Object.assign(O, { f: 3.2, A: 0.42, n: 1, fast: 0.15, inc: 0.12, boot: 1 });
    S.fold = 0;
    S.gear = 1;
    S.g = 1;
  }
  poseWings(dt);
  poseGear(ss(0, 1, S.gear), Q.foot, dt);
  setBoost(S.jt || 0, O.load);
  fins.forEach((g, i) =>
    g.quaternion.setFromAxisAngle(g.ax, clamp((i ? 1 : -1) * O.ang[2] * 0.9 - O.ang[1] * 0.7, -0.45, 0.45)),
  );
  const T = U.uTime.value,
    k = 1 - exp(-dt * 9),
    out = O.f / TU.hz,
    // the frame trembles with the beat, more when the wings work hard
    vb = calm ? 0 : clamp(S.amp, 0, 1.4) * (0.35 + 0.65 * ss(0.4, 1.05, O.load)) * min(1, out);
  O.vib = vb;
  body2.position.y = 0.012 * cos(2 * O.phase) * vb;
  body2.rotation.x = 0.0016 * sin(2 * O.phase + 1) * vb;
  panel.position.y = 0.08 + (0.0012 * sin(T * 151) + 0.0016 * cos(2 * O.phase)) * vb;
  panel.position.x = 0.0008 * sin(T * 173) * vb;
  cabin.position.x = 0.0008 * sin(T * 129) * vb;
  const o = state.playing && O.sys == 0 && S.landed && state.view != 1 ? 0.95 : 0;
  canopy.rotation.x = lerp(canopy.rotation.x, o, 1 - exp(-dt * 1.3));
  // stick, power lever and pedals follow the pilot
  stick.rotation.x = lerp(stick.rotation.x, clamp(I.pitch + I.my, -1, 1) * 0.32, k);
  stick.rotation.z = lerp(stick.rotation.z, -clamp(I.roll + I.mx, -1, 1) * 0.32, k);
  lever.rotation.x = lerp(lever.rotation.x, 0.1 + 0.55 * clamp(O.load) + 0.12 * (S.col || 0), k);
  pedals.forEach((p, i) => (p.position.z = lerp(p.position.z, -4.02 + (i ? -1 : 1) * I.yaw * 0.06, k)));
}
function poseKhamsin(dt) {
  if (!state.playing) {
    Object.assign(O, { f: 3.4, A: 0.42, n: 1, fast: 0.1, inc: 0.12, boot: 1 });
    S.fold = 0;
    S.gear = 1;
    S.g = 1;
  }
  wings5.pose(dt);
  gear5.pose(ss(0, 1, S.gear), Q.foot, dt);
  boost5(S.jt || 0, O.load);
  fins5.forEach((g, i) =>
    g.quaternion.setFromAxisAngle(g.ax, clamp((i ? 1 : -1) * O.ang[2] * 0.9 - O.ang[1] * 0.7, -0.4, 0.4)),
  );
  const T = U.uTime.value,
    k = 1 - exp(-dt * 7),
    vb = calm ? 0 : clamp(S.amp, 0, 1.4) * (0.45 + 0.65 * ss(0.4, 1.05, O.load)) * min(1, O.f / TU.hz);
  O.vib = vb;
  // a heavy frame: the whole body moves with each stroke
  Q.body.position.y = 0.019 * cos(2 * O.phase) * vb;
  Q.body.rotation.x = 0.0014 * sin(2 * O.phase + 1) * vb;
  C5.panel.position.y = 0.62 + (0.001 * sin(T * 131) + 0.0018 * cos(2 * O.phase)) * vb;
  C5.cabin.position.x = 0.0009 * sin(T * 111) * vb;
  for (const o of C5.sticks) {
    o.rotation.x = lerp(o.rotation.x, clamp(I.pitch + I.my, -1, 1) * 0.24, k);
    o.rotation.z = lerp(o.rotation.z, -clamp(I.roll + I.mx, -1, 1) * 0.24, k);
  }
  for (const o of C5.levers)
    o.rotation.x = lerp(o.rotation.x, 0.05 + 0.4 * clamp(O.load) + 0.12 * (S.col || 0), k);
  for (const o of C5.pedals) o.position.z = lerp(o.position.z, -5.72 - o.h * I.yaw * 0.08, k);
  tint5.visible = state.view == 1 && state.playing;
}
let menuA = 0;
const camV = V3(),
  camA = V3(),
  head = V3();
let cYaw = null,
  cPit = 0,
  cBank = 0;
export function camera(dt) {
  const V = S.ias;
  if (!look.on) {
    look.t += dt;
    if (look.t > 1.6 && !(Q.heli && state.view == 2 && state.playing)) {
      const d = exp(-dt * 2.5);
      look.x = wrapA(look.x) * d;
      look.y *= d;
    }
  }
  // load on the pilot: smoothed g, and a grey edge of vision after a few seconds of hard turning
  S.gs = lerp(S.gs ?? 1, clamp(S.g, -3, 10), 1 - exp(-dt * 7));
  S.gl = clamp((S.gl || 0) + (Q.jet && S.gs > 6 ? (S.gs - 5.6) * 0.09 : -0.4) * dt);
  $('grey').style.opacity = state.playing ? (S.gl * (state.view == 1 ? 0.85 : 0.4)).toFixed(2) : 0;
  const T = U.uTime.value,
    sh =
      calm || (Q.heli && state.view == 2)
        ? 0
        : ss(70, 140, V / Q.vs) * 0.05 +
          S.ab * 0.03 +
          S.stall * 0.12 +
          ST.near * 0.07 +
          rumble() * 0.045 +
          harrowShake() * 0.11 +
          liftShake() * 0.05 +
          (S.agl < 30 ? ss(40, 90, V / Q.vs) * 0.05 : 0);
  let fov = 62,
    near = 0.8;
  Q.glass.visible = state.view != 1 || !state.playing;
  cock.visible = Q.jet && !Q.own && !Q.glass.visible;
  const far = zoom * (Q.size || 1); // large aircraft need more distance
  pilots.forEach((p) => (p.visible = Q.glass.visible));
  if (!state.playing) {
    menuA += dt * (calm ? 0.02 : 0.07);
    const a = menuA + 0.9,
      r = Q.heli ? 25 * Q.size : 21 * (Q.size || 1);
    cam.position
      .set(sin(a) * r, 2.6 + 2 * sin(a * 0.7), cos(a) * r)
      .applyAxisAngle(V3(0, 1, 0), eul.setFromQuaternion(S.q).y)
      .add(S.p);
    cp.copy(cam.position);
    cam.up.set(0, 1, 0);
    cam.lookAt(S.p);
    const rr = V3(1, 0, 0).applyQuaternion(cam.quaternion);
    if (innerWidth > 700) cam.position.addScaledVector(rr, -6.5);
    fov = 48;
    cq.copy(S.q);
  } else if (state.view == 1) {
    near = 0.08;
    cam.position
      .set(...Q.cam)
      .applyQuaternion(S.q)
      .add(S.p);
    cam.position.y += Q.body.position.y * 0.35;
    if (Q.heli) {
      // the head moves softly against the acceleration, and trembles a little with the wings
      const ac = tv.copy(S.v).sub(camV).divideScalar(max(dt, 1e-3)).clampLength(0, 30);
      camV.copy(S.v);
      head.lerp(ac.applyQuaternion(dq.copy(S.q).invert()).multiplyScalar(-0.0045), 1 - exp(-dt * 5));
      if (!calm) {
        const v = O.vib || 0;
        cam.position.add(
          tv
            .copy(head)
            .add(
              cp
                .set(0.0009 * sin(T * 97), 0.0022 * cos(2 * O.phase - 0.6) + 0.0008 * sin(T * 141), 0)
                .multiplyScalar(v),
            )
            .applyQuaternion(S.q),
        );
      }
    } else if (!calm)
      cam.position.add(
        tv
          .set(
            clamp(S.w.z * 0.02, -0.05, 0.05),
            -0.011 * clamp(S.gs - 1, -2, 8),
            0.006 * clamp(S.gs - 1, 0, 8),
          )
          .applyQuaternion(S.q),
      );
    cam.quaternion
      .copy(S.q)
      .multiply(dq.setFromEuler(eul.set(-look.y * 0.9 - (Q.heli ? 0.13 : 0.06), look.x, 0, 'YXZ')));
    fov = Q.heli ? 78 : 74;
    cp.copy(cam.position);
    cq.copy(S.q);
  } else if (Q.heli && state.view == 2) {
    // free orbit around the aircraft, level with the ground
    const r = 24 * Q.size * zoom,
      p = clamp(look.y + 0.18, -1.35, 1.45),
      a = look.x + eul.setFromQuaternion(S.q).y + 0.7;
    cam.position.set(sin(a) * cos(p) * r, sin(p) * r, cos(a) * cos(p) * r).add(S.p);
    cam.up.set(0, 1, 0);
    cam.lookAt(S.p);
    fov = 46;
    cq.copy(S.q);
  } else if (Q.heli) {
    chase(dt);
    fov = lerp(57, 76, ss(15, 115, V));
  } else if (state.view == 2) {
    cam.position
      .set(-9.5 * far, 2.6 * far, 9 * far)
      .applyAxisAngle(V3(0, 1, 0), look.x)
      .applyQuaternion(S.q)
      .add(S.p);
    cam.up.set(0, 1, 0).applyQuaternion(S.q);
    cam.lookAt(tv.set(3, 0, -14).applyQuaternion(S.q).add(S.p));
    fov = 66;
    cq.copy(S.q);
  } else {
    cq.slerp(S.q, 1 - exp(-dt * 4.2));
    const b = V3(
      0,
      (3.7 + look.y * 7) * (Q.size || 1),
      (20 + ss(20, 120, V / Q.vs) * 5 + S.hm * 2) * far,
    ).applyAxisAngle(V3(0, 1, 0), look.x);
    b.applyQuaternion(cq);
    cam.position.copy(S.p).add(b);
    cam.up.set(0, 1, 0).applyQuaternion(cq);
    cam.lookAt(
      tv
        .set(0, 1.4, look.x ** 2 > 0.02 ? 0 : -16)
        .applyQuaternion(cq)
        .add(S.p),
    );
    fov = lerp(58, 74, ss(30, 130, V / Q.vs));
  }
  if (state.view != 1 || !state.playing) {
    const g = pad(cam.position.x, cam.position.z) + 1.6;
    if (cam.position.y < g) {
      cam.position.y = g;
      if (!state.playing) cam.lookAt(S.p);
    }
  }
  if (state.playing && watchCam(cam, dt, zoom)) {
    fov = 52;
    near = 1.5;
  }
  const lift = state.playing && liftCam(cam, dt, zoom);
  if (lift) {
    fov = lift;
    near = 1;
  }
  const still = watch.on || lift;
  cam.rotateX((still ? 0 : sh) * 0.12 * sin(T * 31));
  cam.rotateZ((still ? 0 : sh) * 0.16 * sin(T * 27 + 2));
  cam.fov += (fov - cam.fov) * (1 - exp(-dt * 3));
  cam.near = near;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  U.uCam.value.copy(cam.position);
  dMat.uniforms.uPx.value = Hh / (2 * Math.tan((cam.fov * PI) / 360));
  const cloud = state.sea ? 0 : 0.8 * thick(cam.position.x, cam.position.y, cam.position.z);
  $('dustveil').style.opacity =
    state.playing && Q.heli && cloud < 0.02
      ? ((S.haze || 0) * 0.26 * ss(60, 10, cam.position.y - pad(cam.position.x, cam.position.z))).toFixed(2)
      : cloud.toFixed(2);
  rings.forEach((b) => {
    const s = b.step * 2;
    b.material.uniforms.uLev.value.set(
      Math.round(cam.position.x / s) * s,
      Math.round(cam.position.z / s) * s,
      b.step,
    );
  });
  const m = (a, b) => ((((a - b) % 90) + 90) % 90) - 45,
    c = cam.position;
  for (let i = 0; i < SN; i++) {
    const o = sO[i],
      x = c.x + m(o[0], c.x),
      y = c.y + m(o[1], c.y),
      z = c.z + m(o[2], c.z);
    sP.set([x, y, z, x + S.v.x * 0.014, y + S.v.y * 0.014, z + S.v.z * 0.014], i * 6);
  }
  sGeo.attributes.position.needsUpdate = true;
  sMat.opacity = max(0.13 * ss(35, 110, V), 0.3 * ST.near) * (state.playing ? 1 : 0);
}
/* Chase camera: it follows late, so that you feel the weight. It leans a little in a turn and ignores the wingbeat */
function chase(dt) {
  eul.setFromQuaternion(S.q);
  const V = S.v.length(),
    vh = hypot(S.v.x, S.v.z);
  if (cYaw === null || cp.distanceToSquared(S.p) > 4e4) cYaw = eul.y;
  // behind the nose at low speed, behind the flight path at high speed
  const path = Math.atan2(-S.v.x, -S.v.z),
    goal = eul.y + wrapA(path - eul.y) * 0.45 * ss(25, 60, vh) * (cos(path - eul.y) > 0 ? 1 : 0);
  cYaw += wrapA(goal - cYaw) * (1 - exp(-dt * 2.6));
  cPit = lerp(cPit, clamp(Math.atan2(S.v.y, max(vh, 14)) * 0.75, -0.9, 0.7), 1 - exp(-dt * 1.8));
  cBank = lerp(cBank, eul.z * 0.28, 1 - exp(-dt * 2.5));
  const ac = tv.copy(S.v).sub(camV).divideScalar(max(dt, 1e-3)).clampLength(0, 25);
  camV.copy(S.v);
  camA.lerp(ac, 1 - exp(-dt * 1.6));
  const d = (21 + 6 * ss(10, 110, V)) * Q.size * zoom,
    a = cYaw + look.x,
    e = clamp(0.2 + look.y - cPit, -1.2, 1.4);
  cam.position
    .set(sin(a) * cos(e) * d, sin(e) * d + 0.6, cos(a) * cos(e) * d)
    .add(S.p)
    .addScaledVector(camA, -0.22);
  cam.up.set(0, 1, 0).applyAxisAngle(tv.set(-sin(a), 0, -cos(a)), -cBank);
  const f = abs(look.x) + abs(look.y) > 0.15 ? 0 : 9;
  cam.lookAt(tv.set(S.p.x - sin(cYaw) * f, S.p.y + 0.8 + f * Math.tan(cPit) * 0.8, S.p.z - cos(cYaw) * f));
  cp.copy(S.p);
  cq.copy(S.q);
}
const wrapA = (a) => a - 2 * PI * Math.round(a / (2 * PI));
let hudT = 0;
/* Systems page of the helicopters */
const rotorRows = () => ({
  name: Q.name,
  rows: [
    ['Engines', S.glide ? 'Idle' : O.sys == 2 ? 'Flight' : O.sys == 0 ? 'Off' : 'Start', S.glide],
    ['Hover hold', O.hover ? 'On' : 'Off'],
    ['Lift', O.n.toFixed(2)],
    ['Condition', Math.round(O.cond * 100) + ' %', O.cond < 0.6],
    ['Gun', WP.gun],
    ['Missiles', WP.mis],
    ['Crew aboard', cabin6.aboard],
  ],
});
const wingRows = () => ({
  name: 'FLIGHT SYSTEMS',
  rows: [
    ['Bombs', WP.mis],
    ['Bay doors', WP.door > 0.1 ? 'Open' : 'Closed', WP.door > 0.1],
    ['Gear', S.gear > 0.9 ? 'Down' : S.gear < 0.1 ? 'Up' : 'Moving'],
    ['Drag rudders', S.brake > 0.3 ? 'Open' : 'Closed'],
    ['Mode', S.landed ? 'Ground' : S.mode == 1 ? 'Approach' : 'Cruise'],
    ['Height', Math.round(S.p.y) + ' m'],
  ],
});
export function drawHud(dt) {
  const w = innerWidth,
    h = innerHeight,
    g = hc;
  g.clearRect(0, 0, w, h);
  if (!state.playing) return;
  g.lineWidth = 1.6;
  g.strokeStyle = g.fillStyle = '#fff6ea';
  g.shadowColor = '#2a1205aa';
  g.shadowBlur = 4;
  g.font = '500 14px "Saira Semi Condensed",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  eul.setFromQuaternion(S.q);
  const hd = ((((-eul.y * 180) / PI) % 360) + 360) % 360,
    pr = (v) => {
      const q = v.clone().project(cam),
        f = v.clone().sub(cam.position).dot(cam.getWorldDirection(tv)) > 0;
      return { x: (q.x * 0.5 + 0.5) * w, y: (0.5 - q.y * 0.5) * h, f };
    };
  const cx = w / 2,
    tw = min(w * 0.42, 440),
    ty = innerWidth < 1040 ? (innerWidth < 600 ? 130 : 78) : 26;
  for (let d = -45; d <= 45; d += 5) {
    const a = Math.round(hd / 5) * 5 + d,
      x = cx + ((a - hd) * tw) / 90;
    if (abs(x - cx) > tw / 2) continue;
    g.globalAlpha = 1 - (abs(x - cx) / (tw / 2)) ** 2 * 0.85;
    const q = (a + 360) % 360;
    g.beginPath();
    g.moveTo(x, ty + 16);
    g.lineTo(x, ty + (q % 15 ? 21 : 26));
    g.stroke();
    if (q % 30 == 0) g.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[q] ?? q, x, ty + 4);
  }
  g.globalAlpha = 1;
  g.beginPath();
  g.moveTo(cx, ty + 30);
  g.lineTo(cx - 5, ty + 38);
  g.lineTo(cx + 5, ty + 38);
  g.fill();
  if (ST.i > 0.15) {
    const e = stormEdge(),
      b = (Math.atan2(wrap(ST.x - S.p.x), -wrap(ST.z - S.p.z)) * 180) / PI,
      o = ((((b - hd) % 360) + 540) % 360) - 180;
    if (e < 7000) {
      const x = cx + (clamp(o, -45, 45) * tw) / 90;
      g.fillStyle = '#ffc58f';
      if (ST.near < 0.3) {
        g.beginPath();
        g.arc(x, ty + 34, 5, 0, 7);
        g.fill();
      }
      g.fillText(
        ST.near > 0.3 ? 'In the storm' : 'Storm ' + (max(e, 0) / 1000).toFixed(1) + ' km',
        ST.near > 0.3 ? cx : x,
        ty + 54,
      );
      g.fillStyle = '#fff6ea';
    }
  }
  if (Q.ctol) approachHud(g, cx, h, pr);
  else if (S.mode || (S.landed && S.hm > 0.1) || (Q.heli && S.hm > 0.5 && S.agl < 90 && state.view != 1))
    hoverHud(g, cx, h);
  if (Q.heli) wingHud(g, cx, w, h);
  if (S.ias > 12 && state.view < 2 && !(S.mode && S.ias < 25)) {
    const q = pr(S.p.clone().addScaledVector(S.v, 8));
    if (q.f) {
      g.beginPath();
      g.arc(q.x, q.y, 7, 0, 7);
      g.moveTo(q.x - 19, q.y);
      g.lineTo(q.x - 7, q.y);
      g.moveTo(q.x + 7, q.y);
      g.lineTo(q.x + 19, q.y);
      g.moveTo(q.x, q.y - 7);
      g.lineTo(q.x, q.y - 14);
      g.stroke();
    }
  }
  armsHud(g, w, h, pr);
  placesHud(g, w, h, pr);
  studyHud(g, pr);
  liftHud(g, pr);
  let B = null,
    bd = 1e9;
  for (const m of masts) {
    if (m.found || state.sea) continue;
    const x = S.p.x + wrap(m.x - S.p.x),
      z = S.p.z + wrap(m.z - S.p.z),
      d = hypot(x - S.p.x, z - S.p.z);
    if (d < bd) {
      bd = d;
      B = { m, v: V3(x, m.y + 62, z) };
    }
  }
  if (B) {
    const q = pr(B.v),
      e = 46;
    let x = q.x,
      y = q.y;
    if (!q.f) {
      x = w - x;
      y = h * 0.6;
    }
    const off = !q.f || x < e || x > w - e;
    if (!q.f) x = x < cx ? e : w - e;
    x = clamp(x, e, w - e);
    y = clamp(y, 100, h - 130);
    g.fillStyle = g.strokeStyle = '#a9f3e8';
    g.beginPath();
    g.moveTo(x, y - 9);
    g.lineTo(x + 7, y);
    g.lineTo(x, y + 9);
    g.lineTo(x - 7, y);
    g.closePath();
    off ? g.fill() : g.stroke();
    g.textAlign = x > w - 120 ? 'right' : x < 120 ? 'left' : 'center';
    g.fillText(B.m.name + '  ' + (bd / 1000).toFixed(1) + ' km', x, y - 22);
  }
  if (Q.jet && !S.landed) {
    g.textAlign = 'center';
    g.fillStyle = '#fff6ea';
    g.fillText(
      `M ${(S.mach || 0).toFixed(2)}    ${S.gs.toFixed(1)} g    α ${Math.round(S.alpha * 57.3 * (1 - S.hm))}°`,
      cx,
      h - 50,
    );
  }
  if (S.stall > 0.5) {
    g.textAlign = 'center';
    g.fillStyle = '#fff6ea';
    g.font = '600 20px "Saira Semi Condensed",sans-serif';
    g.fillText('Stall: lower the nose', cx, h * 0.68);
  }
  g.shadowBlur = 0;
  hudT -= dt;
  if (hudT < 0) {
    hudT = 0.1;
    $('spd').textContent = Math.round(S.v.length() * 3.6);
    $('pwr').textContent = Math.round((S.mode || Q.heli ? S.eff : I.boost > 0.5 ? S.effC : S.pow) * 100);
    const v = S.v.y;
    $('vs').textContent = (v > 0.05 ? '+' : '') + v.toFixed(1).replace('-0.0', '0.0').replace('-', '−');
    $('agl').textContent = Math.round(max(S.agl, 0));
    if (state.view == 1)
      Q.rotor
        ? drawGlass(hd, true, rotorRows())
        : Q.heavy
          ? panel5(hd)
          : Q.heli
            ? drawPanel(hd)
            : Q.own
              ? drawGlass(hd, false, wingRows())
              : panorama(hd);
    tuningTick();
    studyTick(0.1);
    opsTick();
  }
}
function approachHud(g, cx, h, pr) {
  // squares along a 3.5 degree path to the near end of the runway
  if (S.landed || S.mode != 1) return;
  if (S.wl) {
    g.textAlign = 'center';
    g.fillStyle = '#a9f3e8';
    g.fillText(
      S.ias > VREF + 20 && S.agl < 60 ? 'Slowing down' : 'Water landing: wings level, hands off',
      cx,
      h * 0.8,
    );
    g.fillStyle = '#fff6ea';
    return;
  }
  const e = strip(),
    X = wrap(S.p.x - e.x),
    Z = wrap(S.p.z - e.z),
    q = X * e.dx + Z * e.dz > 0 ? 1 : -1,
    al = q * (X * e.dx + Z * e.dz) - e.L / 2,
    off = X * e.dz - Z * e.dx;
  g.strokeStyle = '#a9f3e8';
  for (let d = 200; d <= 4200; d += 400) {
    if (d > al - 60) break;
    const k = q * (e.L / 2 - 170 + d),
      v = pr(V3(S.p.x - X + e.dx * k, e.y + 3 + d * 0.061, S.p.z - Z + e.dz * k));
    if (!v.f) continue;
    const r = clamp(26000 / (al - d + 200), 5, 130);
    g.globalAlpha = 0.85;
    g.strokeRect(v.x - r * 1.4, v.y - r, r * 2.8, r * 2);
  }
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.fillStyle = '#a9f3e8';
  const V = S.ias,
    far = al > 0 && (Math.abs(off) > 900 || al > 9000);
  g.fillText(
    V > VREF + 14
      ? 'Slowing for the approach'
      : al < 0 && al > -e.L && Math.abs(off) < e.W / 2
        ? 'Over the runway: let it settle'
        : far
          ? 'Turn toward the end of the ' + e.n.toLowerCase()
          : 'Fly through the squares. Path −3.5°',
    cx,
    h * 0.8,
  );
  g.fillStyle = g.strokeStyle = '#fff6ea';
}
function hoverHud(g, cx, h) {
  // circle = craft, line = drift over the ground, bar = rate of descent
  const y = h * 0.77,
    R = 44,
    sy = sin(eul.y),
    cy = cos(eul.y),
    vf = -S.v.x * sy - S.v.z * cy,
    vr = S.v.x * cy - S.v.z * sy,
    l = hypot(vf, vr),
    k = (min(1, 12 / max(l, 0.01)) * R) / 12,
    sl = onPad() ? 0 : hypot(...slope(S.p.x, S.p.z)),
    sea = (state.sea ? bigH(S.p.x, S.p.z) > 3 : wet(S.p.x, S.p.z)) && !onPad(),
    roller = state.sea && !onPad() && S.agl < 160 ? nextRoller(S.p.x, S.p.z) : null,
    ok = !sea && sl < 0.5 && !(roller < 25 && roller != null);
  g.strokeStyle = g.fillStyle = '#fff6ea';
  g.beginPath();
  g.arc(cx, y, R, 0, 7);
  g.moveTo(cx - 6, y);
  g.lineTo(cx + 6, y);
  g.moveTo(cx, y - 6);
  g.lineTo(cx, y + 6);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, y);
  g.lineTo(cx + vr * k, y - vf * k);
  g.stroke();
  const v = clamp(-S.v.y / 6, -1, 1) * R;
  g.strokeStyle = S.v.y < -5 ? '#ff9b7a' : '#a9f3e8';
  g.beginPath();
  g.moveTo(cx + R + 16, y);
  g.lineTo(cx + R + 16, y + v);
  g.stroke();
  g.lineWidth = 1.6;
  g.textAlign = 'center';
  g.fillStyle = ok ? '#a9f3e8' : '#ff9b7a';
  g.fillText(
    roller != null && roller < 25
      ? S.landed
        ? 'WAVE IN ' + Math.ceil(roller) + ' s: TAKE OFF'
        : 'Wave in ' + Math.ceil(roller) + ' s'
      : S.landed
        ? 'On the ground'
        : sea
          ? 'Water below'
          : !ok
            ? 'Too steep to land'
            : S.mode == 2
              ? 'Leaving landing mode'
              : S.hm < 0.98 && Q.jet
                ? 'Opening lift fan ' + Math.round(S.hm * 100) + '%'
                : 'Clear to land',
    cx,
    y + R + 18,
  );
  g.fillStyle = '#fff6ea';
}
/* Flight mode, wing load and the mouse stick */
extra.push(liftPlaces);
function wingHud(g, cx, w, h) {
  g.textAlign = 'center';
  g.fillStyle = '#f0c27a';
  g.fillText(O.mode + (O.hover && O.mode != 'Hover hold' ? ', hover assistance on' : ''), cx, h - 50);
  if (O.sys == 1 || O.sys == 3) {
    g.fillStyle = '#ffffff40';
    g.fillRect(cx - 90, h - 36, 180, 5);
    g.fillStyle = '#f0c27a';
    g.fillRect(cx - 90, h - 36, 180 * O.boot, 5);
  }
  if (mouse.live && $('mouse').checked && !look.on) {
    const r = min(w, h) * 0.42;
    g.globalAlpha = 0.75;
    g.beginPath();
    g.arc(cx, h / 2, r * 0.1, 0, 7);
    g.moveTo(cx, h / 2);
    g.lineTo(cx + mouse.x * r, h / 2 + mouse.y * r);
    g.stroke();
    g.globalAlpha = 1;
  }
  g.fillStyle = '#fff6ea';
}
const mapC = document.createElement('canvas');
mapC.width = mapC.height = 40;
const mg = mapC.getContext('2d');
function panorama(hd) {
  const g = dg,
    W = 1024,
    a = (hd * PI) / 180,
    c = cos(a),
    s = sin(a),
    T = (t, x, y, f = 26, col = '#d6ffe6', al = 'left') => {
      g.font = `600 ${f}px "Saira Condensed",sans-serif`;
      g.fillStyle = col;
      g.textAlign = al;
      g.fillText(t, x, y);
    };
  g.fillStyle = '#06100d';
  g.fillRect(0, 0, W, 320);
  const im = mg.createImageData(40, 40),
    D = 9000; // left: moving map from the real terrain, heading up
  for (let j = 0; j < 40; j++)
    for (let i = 0; i < 40; i++) {
      const r = (((i - 19.5) / 20) * D) / 2,
        f = (((27 - j) / 20) * D) / 2,
        h = state.sea
          ? gAt(S.p.x + r * c + f * s, S.p.z + r * s - f * c)
          : at(H, ((S.p.x + r * c + f * s) / CELL) | 0, ((S.p.z + r * s - f * c) / CELL) | 0),
        k = (j * 40 + i) * 4,
        q = clamp(h / 900),
        dg2 = h > S.p.y - 30;
      im.data.set(
        state.sea
          ? h > 60
            ? [214, 92, 60, 255]
            : [10, 58 + h * 2, 74 + h * 2, 255]
          : h < 0
            ? [14, 92, 98, 255]
            : dg2
              ? [190, 52, 34, 255]
              : [24 + q * 120, 62 + q * 96, 40 + q * 50, 255],
        k,
      );
    }
  mg.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(mapC, 12, 12, 296, 296);
  g.save();
  g.beginPath();
  g.rect(12, 12, 296, 296);
  g.clip();
  const pt = (x, z) => {
    const dx = wrap(x - S.p.x),
      dz = wrap(z - S.p.z);
    return [160 + ((dx * c + dz * s) / D) * 2 * 148, 212 - ((dx * s - dz * c) / D) * 2 * 148];
  };
  for (const m of state.sea ? [] : masts) {
    const [x, y] = pt(m.x, m.z);
    g.fillStyle = m.found ? '#6d8' : '#7ff3ff';
    g.beginPath();
    g.moveTo(x, y - 9);
    g.lineTo(x + 7, y);
    g.lineTo(x, y + 9);
    g.lineTo(x - 7, y);
    g.fill();
  }
  {
    const [x, y] = pt(station.x, station.z);
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.strokeRect(x - 7, y - 7, 14, 14);
  }
  if (state.sea) {
    const [x, y] = pt(RIG.x, RIG.z);
    g.strokeStyle = '#ffcf8f';
    g.lineWidth = 4;
    g.strokeRect(x - 10, y - 7, 20, 14);
  } else {
    const [x, y] = pt(city.x, city.z);
    g.strokeStyle = '#ffcf8f';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, (1700 / D) * 296, 0, 7);
    g.stroke();
  }
  if (ST.i > 0.1) {
    const [x, y] = pt(ST.x, ST.z);
    g.strokeStyle = '#ffb070';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, (ST.r / D) * 296, 0, 7);
    g.stroke();
  }
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(160, 198);
  g.lineTo(170, 226);
  g.lineTo(160, 219);
  g.lineTo(150, 226);
  g.fill();
  g.restore();
  eul.setFromQuaternion(S.q);
  g.save();
  g.beginPath();
  g.rect(324, 12, 376, 296);
  g.clip();
  g.translate(512, 160);
  g.rotate(eul.z);
  const y0 = eul.x * 430;
  g.fillStyle = '#1d5f88';
  g.fillRect(-400, -900, 800, 1800);
  g.fillStyle = state.sea ? '#0e3a44' : '#6d4a2b';
  g.fillRect(-400, y0, 800, 900);
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineWidth = 2.5;
  for (let p = -80; p <= 80; p += 10) {
    const y = y0 - p * 7.5,
      w = p ? (p % 20 ? 38 : 62) : 190;
    g.beginPath();
    g.moveTo(-w, y);
    g.lineTo(w, y);
    g.stroke();
    if (p && p % 20 == 0) T(abs(p), w + 8, y + 8, 22, '#fff');
  }
  g.restore();
  g.strokeStyle = '#ffd34d';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(432, 160);
  g.lineTo(482, 160);
  g.lineTo(497, 174);
  g.moveTo(592, 160);
  g.lineTo(542, 160);
  g.lineTo(527, 174);
  g.stroke();
  g.fillStyle = '#06100dcc';
  g.fillRect(328, 136, 92, 46);
  g.fillRect(604, 136, 92, 46);
  T(Math.round(S.v.length() * 3.6), 374, 170, 34, '#fff', 'center');
  T(Math.round(S.p.y), 650, 170, 34, '#fff', 'center');
  T(String(Math.round(hd) % 360).padStart(3, '0'), 512, 42, 30, '#fff', 'center');
  const th = S.mode ? S.eff : S.effC,
    bar = (y, l, v, f, col = '#58e08a') => {
      T(l, 718, y, 24, '#9fc9b2');
      T(v, 1008, y, 28, '#fff', 'right');
      g.fillStyle = '#17332a';
      g.fillRect(718, y + 8, 290, 9);
      g.fillStyle = col;
      g.fillRect(718, y + 8, 290 * clamp(f), 9);
    };
  bar(44, 'Thrust', Math.round(th * 100) + '%', th / 1.5, S.ab > 0.1 ? '#ff9a3c' : '#58e08a');
  bar(96, 'Mach', (S.ias / 340).toFixed(2), S.ias / 370);
  bar(148, 'Load', S.g.toFixed(1) + ' g', S.g / 7, S.g > 6.3 ? '#ff5a3c' : '#58e08a');
  bar(200, 'Angle of attack', (S.alpha * 57.3).toFixed(0) + '°', max(0, S.alpha * 57.3) / 30);
  const tg = (x, y, w, l, on) => {
    g.fillStyle = on ? '#1f8f55' : '#122a22';
    g.fillRect(x, y, w, 34);
    T(l, x + w / 2, y + 25, 21, on ? '#fff' : '#5d8572', 'center');
  };
  Q.ctol ? tg(718, 234, 140, 'Approach', S.mode == 1) : tg(718, 234, 140, 'Lift fan', S.hm > 0.9);
  tg(868, 234, 140, 'Gear down', S.gear > 0.9);
  tg(718, 274, 140, 'Afterburner', S.ab > 0.1);
  tg(868, 274, 140, 'Speed brake', S.brake > 0.2);
  dashT.needsUpdate = true;
}
