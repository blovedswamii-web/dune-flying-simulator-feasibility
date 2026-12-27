/* Draws the lifters, clamps, cables, larks, sleds and crew, and raises the dust below them. It decides nothing */
import * as THREE from 'three';
import { PI, V3, clamp, cos, hypot, lerp, max, sin, ss } from '../../core/util.js';
import { S, ST, WIND, state } from '../../core/state.js';
import { U, cam } from '../../core/renderer.js';
import { CN, cP, cV } from '../../effects/sand.js';
import { Q } from '../../aircraft/data.js';
import { hAt, solids, windAt, wrap } from '../terrain.js';
import { dredges } from '../dredge.js';
import { many } from '../dredge/kit.js';
import { linkGeo, LUGS, LUGY } from '../dredge/model.js';
import { out } from './body.js';
import { DRUM, LC, WINCH } from './config.js';
import { cabin, sleds } from './crew.js';
import { drovers } from './fleet.js';
import { patrol } from './patrol.js';
import { FOOT } from '../../aircraft/khamsin/config.js';
import { larks } from './larks.js';
import * as G from './model.js';

const P = {},
  SEG = 5, // pieces of each cable
  MEN = 16;
export function buildLift() {
  const n = drovers.length;
  if (!n) return;
  P.drover = many(G.droverGeo(), n);
  P.detail = many(G.droverDetail(), n);
  P.wheel = many(G.paddleGeo(), n * 8);
  P.blade = many(G.bladeGeo(), n * 48);
  P.winch = many(G.winchGeo(), n * 4);
  P.cable = many(linkGeo('cable'), n * 8 * SEG);
  P.clamp = many(G.clampGeo(), n * 4);
  P.jaw = many(G.jawGeo(), n * 8);
  P.socket = many(G.socketGeo(), dredges.length);
  P.cover = many(G.coverGeo(), dredges.length * 8);
  P.lark = many(G.larkGeo(), larks.length);
  P.wing = many(G.wingGeo(), larks.length * 2);
  P.sled = many(G.sledGeo(), dredges.length);
  P.man = many(G.manGeo(), MEN);
  P.limb = many(G.limbGeo(), MEN * 4);
  P.step = many(G.stepGeo(), 3);
  for (const k in P) for (let i = 0; i < P[k].count; i++) P[k].setMatrixAt(i, HIDE);
  for (const F of drovers) {
    F.solids = [];
    const add = (x, z, r, b, t) => {
      const o = { x: 0, z: 0, r, y: -1e4, b: 0, m: 'You hit a Drover', L: [x, z, b, t] };
      F.solids.push(o);
      solids.push(o);
    };
    for (const s of [-1, 1])
      for (const z of DRUM.z) (add(s * DRUM.x, z, 14, -9, 18), add(s * 27, z, 9, -7, 24));
    for (const z of [-64, -40, -16, 8, 32, 56]) add(0, z, 12.5, 26, 46);
  }
}
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0),
  m = new THREE.Matrix4(),
  m1 = new THREE.Matrix4(),
  m2 = new THREE.Matrix4(),
  e0 = new THREE.Euler(0, 0, 0, 'YXZ'),
  q0 = new THREE.Quaternion(),
  s1 = V3(1, 1, 1),
  sc = V3(),
  a0 = V3(),
  a = V3(),
  b = V3(),
  c0 = V3(),
  Zed = V3(0, 0, 1);
const pose = (o, x, y, z, rx, ry, rz) => o.compose(a0.set(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), s1);
export const sand = (x, y, z, vx, vy, vz, l, size) => {
  const n = state.sandNext++ % CN;
  cP.set([x, y, z], n * 3);
  cV[n] = [vx, vy, vz, l, l, size];
};
const X = (x) => cam.position.x + wrap(x - cam.position.x),
  Z = (z) => cam.position.z + wrap(z - cam.position.z);
export let nearF = null,
  nearFD = 1e9; // the nearest Drover, for the shadow and the sound
export function drawLift(dt) {
  if (!P.drover) return;
  nearF = null;
  nearFD = 1e9;
  drovers.forEach((F, i) => drover(F, i, dt));
  dredges.forEach(sockets);
  larks.forEach(lark);
  sled(dt);
  for (const k in P) P[k].flush();
}
const lampOn = () => lerp(1, 0.25, ss(0, 0.25, U.uDay.value.y));
function drover(F, i, dt) {
  const x = X(F.x),
    z = Z(F.z),
    D = hypot(x - cam.position.x, F.y - cam.position.y, z - cam.position.z),
    I = [0, lampOn(), F.st == 'idle' ? 0 : 0.8, 0.5 + 0.5 * (F.effort || 0)],
    show = D < 22000,
    T = U.uTime.value,
    shake = F.hung ? 0.03 * clamp(F.hung.held) : 0;
  if (D < nearFD) {
    nearFD = D;
    nearF = F;
  }
  F.vx1 = x;
  F.vz1 = z;
  pose(m, x, F.y + shake * sin(T * 37), z, F.pi, F.yaw, F.ro);
  P.drover.setMatrixAt(i, show ? m : HIDE);
  P.drover.setInfo(i, ...I);
  P.detail.setMatrixAt(i, D < 900 ? m : HIDE);
  P.detail.setInfo(i, ...I);
  let n = 0;
  for (const s of [-1, 1])
    for (const dz of DRUM.z) {
      const w = i * 8 + n,
        turn = F.ra * -s + n * 0.7;
      pose(m1, s * DRUM.x, DRUM.y, dz, 0, 0, turn).premultiply(m);
      P.wheel.setMatrixAt(w, D < 9000 ? m1 : HIDE);
      P.wheel.setInfo(w, ...I);
      for (let k = 0; k < 6; k++) {
        // each paddle lies flat to the path and tips at the top and at the bottom: that pushes the air down
        const an = turn + (k * PI) / 3,
          R = DRUM.r - 1.6,
          tip = (0.28 + 0.35 * (F.effort || 0)) * sin(an) * -s;
        pose(m2, s * DRUM.x + cos(an) * R, DRUM.y + sin(an) * R, dz, 0, 0, an + PI / 2 + tip).premultiply(m);
        P.blade.setMatrixAt(w * 6 + k, show ? m2 : HIDE);
        P.blade.setInfo(w * 6 + k, ...I);
      }
      n++;
    }
  F.clamps.forEach((c, k) => {
    const w = WINCH[k],
      j = i * 4 + k,
      near = D < 5000;
    P.winch.setMatrixAt(j, near ? pose(m1, w[0], w[1] + 3.3, w[2], c.spin, 0, 0).premultiply(m) : HIDE);
    P.winch.setInfo(j, ...I);
    a.set(...w).applyMatrix4(m);
    b.set(X(c.px), c.py, Z(c.pz));
    if (c.q == 'in') b.set(a.x, a.y - 3, a.z);
    // the bell sits above the pin; its cable ends at the swivel
    const yaw =
        c.q == 'shut' || c.q == 'close'
          ? (F.job?.yaw ?? F.yaw)
          : F.yaw + 0.05 * sin(T * 0.7 + k) * (c.len > 6 ? 1 : 0),
      lean = clamp(c.x / max(c.len, 8), -0.3, 0.3),
      lz = clamp(c.z / max(c.len, 8), -0.3, 0.3),
      bad = c.q == 'fault',
      J = [0, c.q == 'shut' ? 1 : 0.25, bad ? 1 : c.q == 'shut' || c.q == 'in' ? 0 : 0.35, 0];
    pose(m1, b.x, b.y, b.z, c.q == 'shut' ? 0 : -lz, yaw, c.q == 'shut' ? 0 : lean);
    P.clamp.setMatrixAt(j, near ? m1 : HIDE);
    P.clamp.setInfo(j, ...J);
    for (const s of [0, 1]) {
      const open = 0.75 * (1 - c.jaw);
      pose(m2, s ? 1.75 : -1.75, 3.1, 0, 0, s ? PI : 0, 0).multiply(new THREE.Matrix4().makeRotationZ(-open));
      P.jaw.setMatrixAt(j * 2 + s, near ? m2.premultiply(m1) : HIDE);
      P.jaw.setInfo(j * 2 + s, ...J);
    }
    b.y += 7;
    const L = a.distanceTo(b),
      slack = c.q == 'shut' ? max(F.st == 'tensioning' || F.hung ? F.len[k] - c.len : 0.5, 0) : 0,
      dip = Math.sqrt(slack * L * 0.375);
    for (const s of [0, 1])
      for (let g = 0; g < SEG; g++) {
        const id = (j * 2 + s) * SEG + g;
        if (!near || L < 0.6) {
          P.cable.setMatrixAt(id, HIDE);
          continue;
        }
        const at = (t, o) => {
          const sag = 4 * t * (1 - t) * dip;
          return o
            .copy(a)
            .lerp(b, t)
            .add(
              c0.set(
                WIND.x * sag + (s - 0.5) * 0.9 * cos(F.yaw),
                -0.2 * sag,
                WIND.z * sag - (s - 0.5) * 0.9 * sin(F.yaw),
              ),
            );
        };
        const p = at(g / SEG, V3()),
          q = at((g + 1) / SEG, V3()),
          l = p.distanceTo(q);
        m2.compose(
          p.clone().lerp(q, 0.5),
          q0.setFromUnitVectors(Zed, q.sub(p).divideScalar(l)),
          sc.set(1, 1, l),
        );
        P.cable.setMatrixAt(id, m2);
        P.cable.setInfo(id, ...I);
      }
  });
  const cs = cos(F.yaw),
    sn = sin(F.yaw);
  for (const o of F.solids) {
    const [lx, lz, lo, hi] = o.L;
    o.x = F.x + cs * lx + sn * lz;
    o.z = F.z - sn * lx + cs * lz;
    o.b = F.y + lo;
    o.y = F.y + hi;
  }
  if (dt && D < 3600) wash(F, x, z, dt);
}
/* Air from the drums strikes the ground below the two sides and runs outward. Three sizes of dust */
function wash(F, x, z, dt) {
  const g = hAt(F.x, F.z),
    h = F.y - g,
    k = ss(190, 70, h) * (0.35 + 0.65 * (F.hung ? clamp(F.hung.held) : 0.2)) * LC.dust,
    r = Math.random,
    w = windAt(F.x, F.z, 10) * (1 + 2 * ST.near);
  if (k <= 0) return;
  F.em = (F.em || 0) + 105 * k * dt;
  while (F.em > 1) {
    F.em--;
    const s = r() < 0.5 ? -1 : 1,
      lx = s * (DRUM.x + (r() - 0.3) * 34),
      lz = (r() - 0.5) * 165,
      px = x + cos(F.yaw) * lx + sin(F.yaw) * lz,
      pz = z - sin(F.yaw) * lx + cos(F.yaw) * lz,
      out = 9 + r() * 13,
      big = r();
    // most of it leaves to the sides and downwind, so the view of the clamps stays open
    sand(
      px,
      hAt(px, pz) + 1,
      pz,
      cos(F.yaw) * s * out + WIND.x * 5 * w,
      big > 0.75 ? 2.5 + r() * 3 : 0.8 + r() * 1.8,
      -sin(F.yaw) * s * out + WIND.z * 5 * w,
      big > 0.75 ? 6 + r() * 3 : 2.5 + r() * 2.5,
      big > 0.75 ? 17 + r() * 14 : big > 0.35 ? 8 + r() * 6 : 3 + r() * 3,
    );
  }
}
function sockets(d, i) {
  const h = d.hung,
    T = U.uTime.value,
    F = d.drover;
  if (h) pose(m, X(h.x), d.y + d.air, Z(h.z), h.pi, h.yaw, h.ro);
  else pose(m, X(d.x), d.y + d.air, Z(d.z), d.pi, d.yaw, d.ro);
  const shut = F ? F.clamps.filter((c) => c.q == 'shut').length / 4 : 0;
  P.socket.setMatrixAt(i, m);
  P.socket.setInfo(i, 0, shut, d.cover > 0.05 && shut < 1 ? 0.7 : 0, 0);
  LUGS.forEach(([x, z], k) => {
    for (const s of [0, 1]) {
      const n = i * 8 + k * 2 + s;
      pose(m1, x + (s ? 3.2 : -3.2), LUGY + 1.2, z, 0, s ? PI : 0, 0).multiply(
        m2.makeRotationZ(2.3 * ss(0, 1, d.cover || 0)),
      );
      P.cover.setMatrixAt(n, m1.premultiply(m));
      P.cover.setInfo(n, 0, 1, 0, 0);
    }
  });
}
function lark(L, i) {
  const x = X(L.x),
    z = Z(L.z),
    D = hypot(x - cam.position.x, z - cam.position.z);
  pose(m, x, L.y, z, clamp(L.vy * 0.03, -0.25, 0.25), L.yaw, L.ro);
  P.lark.setMatrixAt(i, D < 6000 ? m : HIDE);
  P.lark.setInfo(i, 0, 1, L.eye ? 1 : 0, 0);
  for (const s of [0, 1]) {
    const f = 0.12 + (0.06 + 0.42 * L.beat) * sin(L.flap);
    pose(m1, s ? 0.6 : -0.6, 0.35, -0.9, 0, s ? 0 : PI, 0).multiply(m2.makeRotationZ(f));
    P.wing.setMatrixAt(i * 2 + s, D < 6000 ? m1.premultiply(m) : HIDE);
    P.wing.setInfo(i * 2 + s, 0, 0, 0, 0);
  }
}
const w0 = { x: 0, y: 0, z: 0 };
function sled(dt) {
  let n = 0;
  for (let i = 0; i < dredges.length; i++) {
    const o = sleds[i];
    if (!o) {
      P.sled.setMatrixAt(i, HIDE);
      continue;
    }
    pose(m, X(o.x), o.y, Z(o.z), o.pi, o.yaw, o.ro);
    P.sled.setMatrixAt(i, m);
    P.sled.setInfo(i, 0, 1, o.st == 'wait' || o.st == 'board' ? 1 : 0.3, 0);
    if (dt && o.v > 1 && Math.random() < dt * 22)
      sand(
        X(o.x) + sin(o.yaw) * 5,
        o.y + 0.6,
        Z(o.z) + cos(o.yaw) * 5,
        WIND.x * 4,
        1 + Math.random() * 1.6,
        WIND.z * 4,
        3 + Math.random() * 2,
        3 + Math.random() * 4,
      );
    if (dt && (o.st == 'wait' || o.st == 'board') && Math.random() < dt * 9)
      sand(
        X(o.x),
        o.y + 5,
        Z(o.z),
        WIND.x * 5,
        5 + Math.random() * 2,
        WIND.z * 5,
        6 + Math.random() * 3,
        4 + Math.random() * 5,
      ); // signal smoke
    for (const p of o.men) {
      if (n >= MEN) break;
      const y = hAt(p.x, p.z),
        g = sin(p.p) * 0.55 * clamp(p.v / 2);
      pose(m, X(p.x), y + 0.04 * Math.abs(cos(p.p)), Z(p.z), -0.06 * p.v * 0.4, p.yaw, 0);
      P.man.setMatrixAt(n, m);
      P.man.setInfo(n, 0, 1, 0, 0);
      for (let k = 0; k < 4; k++) {
        const s = k % 2 ? 1 : -1,
          arm = k > 1;
        pose(
          m1,
          s * (arm ? 0.31 : 0.11),
          arm ? 1.42 : 0.86,
          0,
          g * s * (arm ? -0.9 : 1),
          0,
          arm ? s * 0.1 : 0,
        );
        if (arm) m1.scale(sc.set(0.8, 0.75, 0.55));
        P.limb.setMatrixAt(n * 4 + k, m1.premultiply(m));
        P.limb.setInfo(n * 4 + k, 0, 0, 0, 0);
      }
      n++;
    }
  }
  for (; n < MEN; n++) {
    P.man.setMatrixAt(n, HIDE);
    for (let k = 0; k < 4; k++) P.limb.setMatrixAt(n * 4 + k, HIDE);
  }
  // the step of the player's aircraft
  if (cabin.open > 0.01 && Q.heli) {
    m.compose(S.p, S.q, s1);
    pose(m1, Q.step[0], -Q.foot + 1.5, Q.step[1], 0, 0, lerp(-1.45, 0.42, ss(0, 1, cabin.open)));
    P.step.setMatrixAt(0, m1.premultiply(m));
    P.step.setInfo(0, 0, 1, 0, 0);
  } else P.step.setMatrixAt(0, HIDE);
  for (const i of [0, 1]) {
    const e = patrol[i];
    if (e?.open > 0.01) {
      pose(m, X(e.x), e.y, Z(e.z), e.pi, e.yaw, e.ro);
      pose(m1, -2.75, -FOOT + 1.5, 0.3, 0, 0, lerp(-1.45, 0.42, ss(0, 1, e.open)));
      P.step.setMatrixAt(i + 1, m1.premultiply(m));
      P.step.setInfo(i + 1, 0, 1, 0, 0);
    } else P.step.setMatrixAt(i + 1, HIDE);
  }
}
export const liftInfo = () => {
  let t = 0;
  for (const k of ['drover', 'detail']) t += P[k].geometry.attributes.position.count / 3;
  t +=
    (P.wheel.geometry.attributes.position.count / 3) * 8 +
    (P.blade.geometry.attributes.position.count / 3) * 48;
  return {
    drover: Math.round(t),
    clamp: (P.clamp.geometry.attributes.position.count + 2 * P.jaw.geometry.attributes.position.count) / 3,
  };
};
/* Error between each clamp and its socket, for the tests */
export const misfit = (F) =>
  F.job
    ? F.clamps.map((c, k) => {
        out(F.job.hung || F.job, LUGS[k][0], LUGY, LUGS[k][1], w0);
        return +hypot(wrap(c.px - w0.x), c.py - w0.y, wrap(c.pz - w0.z)).toFixed(3);
      })
    : [];
