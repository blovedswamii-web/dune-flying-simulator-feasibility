/* Patrol: two Khamsins that guard the dredges on their own. Each one is a small rigid body with the settings of the
   player's Khamsin: the wanted speed becomes an attitude and a wing force, and only forces and torques move it */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, exp, hypot, lerp, max, min, sin, ss } from '../../core/util.js';
import { S, WIND, state } from '../../core/state.js';
import { U, cam, scene } from '../../core/renderer.js';
import { P, gAt, hAt, windAt, wrap } from '../terrain.js';
import { dredges } from '../dredge.js';
import { herd } from '../harrow/manager.js';
import { FOOT, KHAMSIN as T, LOAD } from '../../aircraft/khamsin/config.js';
import { makeKhamsin } from '../../aircraft/khamsin.js';
import { LC } from './config.js';
import { drovers, standby, storminess, yards } from './fleet.js';
import { compass, threat } from './threat.js';
import { sleds } from './crew.js';
import { radio } from './radio.js';
import { sand } from './draw.js';

const G = 9.81,
  mod = (v) => ((v % P) + P) % P,
  turn = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  D2 = (a, b) => hypot(wrap(a.x - b.x), wrap(a.z - b.z));
export const patrol = [];
export const root = new THREE.Group();
const wings = () => ({
  boot: 1,
  phase: Math.random() * 6,
  f: T.hz,
  A: T.amp,
  n: 1,
  load: 0.5,
  fast: 0,
  inc: 0.1,
  act: 0,
  comp: [0, 0, 0, 0],
  w: [-1, 1].flatMap((s, j) => [0, 1, 2].map((k) => ({ s, k, i: j * 3 + k, A: 1, sw: 0, lift: 0, tilt: 0 }))),
});
export function resetPatrol() {
  patrol.forEach((e, i) => {
    const d = dredges[i % dredges.length];
    Object.assign(e, {
      x: mod(d.x + 700 + 300 * i),
      z: mod(d.z - 600),
      y: d.base + 160,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: i * 2,
      pi: 0,
      ro: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      kap: 0,
      st: 'patrol',
      d,
      beat: 40 + 60 * i,
      eye: null,
      sure: 0,
      told: 0,
      look: 0,
      sled: null,
      aboard: 0,
      landed: false,
      open: 0,
      gearT: 0,
      t: 0,
      em: 0,
    });
    // the wings and the sound keep this object
    Object.assign(e.s, { fold: 0, tuck: 0, flare: 0, gld: 0, g: 1, ias: 0, agl: 99, gear: 0, jt: 0 });
  });
}
export function buildPatrol() {
  if (!dredges.length) return;
  if (!patrol.length) {
    for (let i = 0; i < 2; i++) {
      const e = { i, o: wings(), s: {}, own: 1 };
      e.m = makeKhamsin(e.o, e.s, T);
      e.m.group.visible = false;
      e.m.group.rotation.order = 'YXZ';
      root.add(e.m.group);
      // the crew of a sled can board it
      e.host = {
        get landed() {
          return e.landed;
        },
        get open() {
          return e.open;
        },
        p: e,
        r: 4.6,
        seats: () => LOAD.seats - e.aboard,
        take: () => e.aboard++,
        door: (o) => {
          o.x = e.x - cos(e.yaw) * 6.3;
          o.z = e.z + sin(e.yaw) * 6.3;
          o.yaw = e.yaw;
          return o;
        },
      };
      patrol.push(e);
    }
    scene.add(root);
  }
  resetPatrol();
}
const say = (e, text, first) => radio(e, `Patrol ${e.i + 1}: ${text}`, first);

/* ---- what to do: decided twice each second ---- */
function see(e) {
  let b = null,
    q = 2600 * (1 - 0.75 * storminess(e)) * (0.55 + 0.45 * ss(-0.05, 0.15, U.uDay.value.y));
  for (const h of herd) {
    let a = 0;
    for (const r of h.ridge) a = max(a, r.a);
    const D = D2(h, e);
    if (a > 0.25 && D < q * clamp(a / 1.2)) {
      q = D;
      b = h;
    }
  }
  return b;
}
const go = (e, st) => {
  if (e.st == st) return;
  e.st = st;
  e.t = 0;
};
const taken = (e, o) => patrol.some((k) => k != e && k.sled == o);
function decide(e) {
  // a crew that waits comes before everything else
  if (/^(fetch|load|carry|drop)$/.test(e.st)) {
    const o = e.sled;
    if (
      (e.st == 'fetch' && !/drive|wait/.test(o.st)) ||
      (e.st == 'load' && !/wait|board/.test(o.st) && !e.aboard)
    ) {
      e.sled = null;
      go(e, 'patrol');
    } else if (e.st == 'load' && (o.st == 'empty' || o.st == 'flee' || (e.aboard && e.t > 90)))
      go(e, 'close');
    return;
  }
  if (e.st == 'close') return;
  if (storminess(e) > 0.45) {
    if (e.st != 'storm') say(e, 'the storm is too strong. We land at the yard');
    return go(e, 'storm');
  }
  if (e.st == 'storm' && storminess(e) > 0.15) return;
  if (LC.rescue)
    for (const o of sleds) {
      // the pilot has the first chance: a patrol comes when the pilot is far away, or after a minute
      const you = D2(o, S.p) < 2500 && !state.sea;
      if (o.st == 'wait' && !taken(e, o) && D2(o, e) < 6000 && (you ? o.t > 60 : o.t > 4)) {
        e.sled = o;
        say(e, 'we see the sled. We come down to take the crew', 1);
        return go(e, 'fetch');
      }
    }
  // moving sand
  const h = see(e);
  e.sure = clamp(e.sure + (h ? 0.12 : -0.04));
  if (h) e.eye = h;
  if (!e.sure) e.eye = null;
  if (e.eye && e.sure > 0.6 && e.told < 0) {
    let near = null,
      q = 1e9;
    for (const d of dredges)
      if (d.st != 'gone' && !d.yard && D2(d, e.eye) < q) {
        q = D2(d, e.eye);
        near = d;
      }
    const t = near && threat(near);
    if (near && q < 5000) {
      const dir = compass(wrap(e.eye.x - near.x), wrap(e.eye.z - near.z));
      if (t?.h == e.eye && !near.founder) {
        e.told = 40;
        near.alert ??= { h: e.eye, by: 'patrol' };
        say(e, `harrow ${(q / 1000).toFixed(1)} km ${dir} of dredge ${near.i + 1}. We follow it`, 1);
      } else {
        e.told = 100;
        if (q < 2600) standby(near); // a Drover comes nearer, before the crew needs it
        say(e, `moving sand ${(q / 1000).toFixed(1)} km ${dir} of dredge ${near.i + 1}. We take a look`);
      }
    }
  }
  // choose the dredge that needs help most, else the next one on the round
  let best = null,
    b = 1e9;
  for (const d of dredges) {
    const t = d.st != 'gone' && !d.yard && threat(d);
    if (t && t.t < b && !patrol.some((k) => k != e && k.d == d && k.i < e.i)) {
      b = t.t;
      best = d;
    }
  }
  if (best) e.d = best;
  else if (e.beat < 0) {
    e.beat = 150 + 60 * Math.random();
    const L = dredges.filter((d) => d.st != 'gone' && !d.yard && patrol.every((k) => k.d != d));
    if (L.length) e.d = L[Math.floor(Math.random() * L.length)];
  }
  const F = e.d.drover;
  if (F && /lifting|departing|transporting|lowering/.test(F.st)) {
    if (e.st != 'escort') say(e, `Drover ${F.id + 1}, we fly beside you`);
    return go(e, 'escort');
  }
  if (F && /aligning|hovering|deploying|docking|verifying|tensioning/.test(F.st)) return go(e, 'guard');
  if (e.eye && e.sure > 0.6) return go(e, 'follow');
  go(e, 'patrol');
}

/* ---- where to: a point, a speed and a height above the ground ---- */
const W = { x: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, down: 0, face: null };
function where(e, dt) {
  const d = e.d,
    ring = (o, R, w) => {
      const a = Math.atan2(wrap(e.z - o.z), wrap(e.x - o.x)) + w;
      W.x = o.x + cos(a) * R;
      W.z = o.z + sin(a) * R;
    };
  Object.assign(W, { h: 130, v: 44, vx: 0, vz: 0, down: 0, face: null });
  e.turn = (e.turn || 0) + dt;
  const n = e.turn + e.i * 200;
  // what it followed can disappear between two decisions
  if (
    (e.st == 'escort' && !d.drover) ||
    (e.st == 'follow' && !e.eye) ||
    (/^(fetch|load|close)$/.test(e.st) && !e.sled)
  )
    go(e, 'patrol');
  if (e.st == 'patrol') {
    // a slow, wide round that never repeats, and now and then a stop in the air to listen
    const listen = sin(n * 0.045) > 0.86;
    ring(d, listen ? 420 : 620 + 220 * sin(n * 0.023), listen ? 0 : 0.55);
    W.h = 105 + 45 * sin(n * 0.031);
    if (listen) {
      W.v = 6;
      W.face = Math.atan2(-wrap(d.x - e.x), -wrap(d.z - e.z));
    } else W.v = 40;
  } else if (e.st == 'follow') {
    ring(e.eye, 260 + 60 * e.eye.k, 0.6);
    W.h = 95;
    W.v = 48;
  } else if (e.st == 'guard') {
    ring(d, 520, 0.4);
    W.h = 85;
    W.v = 34;
  } else if (e.st == 'escort') {
    // beside the Drover, a little behind, and with the same speed
    const F = d.drover,
      s = e.i ? -1 : 1,
      c = cos(F.yaw),
      q = sin(F.yaw);
    W.x = F.x + c * s * 210 + q * 60;
    W.z = F.z - q * s * 210 + c * 60;
    W.vx = F.vx || 0;
    W.vz = F.vz || 0;
    W.v = 60;
    W.y = F.y + 25;
    W.h = 90;
    W.face = F.yaw;
  } else {
    let to = e.goal;
    if (e.st == 'fetch' || e.st == 'load' || e.st == 'close') {
      const o = e.sled;
      if (e.st == 'fetch' && (!to || to.o != o)) {
        // beside the sled, on the side that is away from the dredge
        const a = Math.atan2(wrap(o.to.z - o.d.z), wrap(o.to.x - o.d.x)) + 0.5;
        to = e.goal = { x: o.to.x + cos(a) * 36, z: o.to.z + sin(a) * 36, o };
      }
    } else {
      const y = yards.reduce((a, b) => (D2(a, e) < D2(b, e) ? a : b));
      if (!to || to.yard != y) to = e.goal = { x: y.x + (e.i ? 130 : -130), z: y.z + 110, yard: y };
    }
    if (!to) return;
    W.x = to.x;
    W.z = to.z;
    W.v = 58;
    W.down = 1;
  }
}
function land(e, dt) {
  // events of a flight with passengers
  if (e.st == 'fetch' && e.landed) go(e, 'load');
  if (e.st == 'load') e.open = min(1, e.open + dt / 1.6);
  if (e.st == 'close') {
    e.open = max(0, e.open - dt / 1.6);
    if (!e.open) {
      e.sled = null;
      say(e, e.aboard ? `${e.aboard} people aboard. We fly to the yard` : 'we lift off', 1);
      go(e, e.aboard ? 'carry' : 'patrol');
      e.goal = null;
    }
  }
  if (e.st == 'carry' && e.landed && e.t > 5) go(e, 'drop');
  if (e.st == 'drop') {
    e.open = min(1, e.open + dt / 1.6);
    if (e.t > 14 && e.aboard) {
      say(e, `${e.aboard} people are safe at the yard`);
      e.aboard = 0;
    }
    if (e.t > 17) {
      e.open = 0;
      go(e, 'patrol');
      e.goal = null;
    }
  }
}

/* ---- flight ---- */
const up = V3(),
  fw = V3(),
  eu = new THREE.Euler(0, 0, 0, 'YXZ'),
  qq = new THREE.Quaternion();
function fly(e, dt) {
  const m = T.mass + T.person * e.aboard,
    o = e.o,
    s = e.s,
    g0 = gAt(e.x, e.z),
    agl = e.y - g0 - FOOT,
    sy = sin(e.yaw),
    cy = cos(e.yaw),
    vf = -e.vx * sy - e.vz * cy,
    vr = e.vx * cy - e.vz * sy,
    V = hypot(e.vx, e.vy, e.vz),
    fast = ss(15, 48, vf);
  let dx = wrap(W.x - e.x),
    dz = wrap(W.z - e.z);
  const D = hypot(dx, dz) || 1,
    // it can stop in time: v = sqrt(2 a D)
    stay = e.landed && (W.down || e.st == 'load' || e.st == 'close'),
    hold = W.down || e.st == 'escort',
    v = hold ? min(W.v, Math.sqrt(2 * 1.15 * max(D - 2, 0))) : W.v;
  let wx = W.vx + (dx / D) * v,
    wz = W.vz + (dz / D) * v;
  // room for the other aircraft
  for (const k of [S.p, ...drovers, ...patrol]) {
    if (k == e || (k == S.p && state.sea)) continue;
    const a = wrap(e.x - k.x),
      b = wrap(e.z - k.z),
      R = k.job !== undefined || k.clamps ? 190 : 75,
      q = hypot(a, b, (e.y - k.y) * 1.3);
    if (q < R && agl > 4) {
      const f = 34 * (1 - q / R);
      wx += (a / (hypot(a, b) || 1)) * f;
      wz += (b / (hypot(a, b) || 1)) * f;
    }
  }
  // wanted acceleration, forward and to the right
  const ax = (wx - e.vx) * 0.42,
    az = (wz - e.vz) * 0.42;
  let af = clamp(-ax * sy - az * cy, -T.brake[1], T.fwd[1]),
    ar = clamp(ax * cy - az * sy, -9.5, 9.5);
  // height: over the highest ground of the next seconds
  let top = g0;
  const vh = hypot(e.vx, e.vz);
  for (const t of [1, 2.5, 5, 8, 12]) top = max(top, gAt(e.x + e.vx * t, e.z + e.vz * t) - max(0, t - 5) * 7);
  let want;
  if (W.down) {
    const near = ss(70, 14, D) * ss(12, 3, vh);
    want = lerp(max(top + 26, g0 + FOOT + min(26 + D * 0.12, 120)), g0 + FOOT - 0.5, near);
    if (near < 0.98) want = max(want, g0 + FOOT + 6);
  } else want = max(top + W.h, W.y || 0);
  W.y = 0;
  let vt = clamp((want - e.y) * 0.4, -T.sink * 0.55, T.climb * 0.8);
  if (agl < 30) vt = max(vt, -(0.8 + T.flare * agl));
  if (vh > 20) vt = max(vt, clamp(((top + 30 - e.y) * vh) / 160, -20, T.climb));
  // attitude that gives these accelerations
  const pT = stay ? 0 : -Math.atan(af / G) * 0.74,
    kT = stay ? 0 : Math.atan(af / G) * 0.3,
    bM = lerp(T.slide, T.turn, fast),
    bT = stay ? 0 : clamp(-Math.atan(ar / G), -bM, bM);
  let yT; // rate of turn
  const course = vh > 14 ? Math.atan2(-e.vx, -e.vz) : null,
    face = W.face ?? (D > 30 ? Math.atan2(-dx, -dz) : e.yaw);
  if (course !== null && W.face === null)
    yT =
      ((G * Math.tan(e.ro)) / max(V, 18)) * fast +
      turn(course - e.yaw) * 0.8 +
      (1 - fast) * turn(face - e.yaw) * 0.3;
  else yT = turn(face - e.yaw) * 0.6;
  yT = stay ? 0 : clamp(yT, -T.yawR[0] * 0.75, T.yawR[0] * 0.75);
  const lp = lerp(...T.pitchR, fast),
    lr = lerp(...T.rollR, fast),
    kw = lerp(...T.rotor, fast),
    tx = (clamp((pT - e.pi) * T.att[0], -lp, lp) - e.wx) * kw,
    tz = (clamp((bT - e.ro) * T.att[1], -lr, lr) - e.wz) * kw,
    ty = (yT - e.wy) * kw;
  // the wing system: it needs time to change its beat and its stroke
  let nT = stay ? 0 : (1 + clamp((vt - e.vy) * T.azK, -7, T.azUp) / G) / max(cos(e.pi) * cos(e.ro), 0.6);
  const ge = 1 + 0.18 * exp(-max(agl, 0) / 6); // the ground holds the air below the wings
  nT = clamp(nT / ge, 0, T.maxLift);
  const idle = stay && e.t > 2.5,
    fT = idle ? T.hzIdle : T.hz * clamp(0.62 + 0.38 * nT, 0.6, T.hzMax / T.hz);
  o.f += (fT - o.f) * (1 - exp(-dt * T.spin[fT > o.f ? 0 : 1]));
  const rel = o.f / T.hz,
    aT = stay ? T.amp * 0.45 : clamp((T.amp * Math.sqrt(nT)) / max(rel, 0.08), 0.1, T.amp * 1.45);
  o.A += (aT - o.A) * (1 - exp(-dt * 8));
  o.phase += 2 * PI * o.f * dt;
  o.n += (((rel * o.A) / T.amp) ** 2 * (stay ? 0.12 : 1) - o.n) * (1 - exp(-dt * 14));
  o.load = o.n / T.maxLift;
  o.fast = fast;
  o.inc = lerp(o.inc, clamp(0.32 / max(V * V * 0.0044, 1), 0.02, 0.5) + e.pi * 0.5, 1 - exp(-dt * 5));
  e.kap = lerp(e.kap, kT, 1 - exp(-dt * 6));
  const l0 = clamp((tz * T.iz) / (max(o.n, 0.3) * m * G * T.arm), -0.42, 0.42),
    l1 = clamp((tx * T.ix) / (max(o.n, 0.3) * m * G * T.lever), -0.55, 0.55),
    l2 = clamp((ty * T.iy) / (max(o.n, 0.3) * m * G * T.arm), -0.34, 0.34);
  for (const w of o.w) {
    const q = w.s * l0 + (1 - w.k) * l1 * 0.42;
    w.lift += (q - w.lift) * (1 - exp(-dt * 16));
    w.A = clamp(Math.sqrt(max(0.05, 1 + w.lift)), 0.3, 1.5);
    w.sw = -l1 * 0.3 - w.s * l2 * 0.5;
    w.tilt = w.lift * 0.35 - (e.kap + w.s * l2) * 0.9;
  }
  // forces: wing force, boosters, drag, wind, weight, legs
  eu.set(e.pi, e.yaw, e.ro);
  qq.setFromEuler(eu);
  up.set(0, 1, 0).applyQuaternion(qq);
  fw.set(0, 0, -1).applyQuaternion(qq);
  const L = o.n * G * (T.mass / m) * ge,
    w0 = e.landed
      ? 0
      : (5 + 3 * sin(U.uTime.value * 0.21)) * windAt(e.x, e.z, max(agl, 1)) * (1 + 1.5 * storminess(e)),
    rx = e.vx - WIND.x * w0,
    rz = e.vz - WIND.z * w0,
    R = hypot(rx, e.vy, rz),
    dr = (0.59 * T.cda * R) / m;
  s.jt += ((e.st != 'patrol' && af > 1.6 && fast > 0.4 ? 0.7 : 0) - s.jt) * (1 - exp(-dt * 1.5));
  let fx = up.x * L * cos(e.kap) + fw.x * (L * sin(e.kap) + s.jt * T.aux) - rx * dr,
    fy = up.y * L * cos(e.kap) + fw.y * L * sin(e.kap) - G - e.vy * dr,
    fz = up.z * L * cos(e.kap) + fw.z * (L * sin(e.kap) + s.jt * T.aux) - rz * dr;
  // broad body and blades carry it at speed, as on the player's aircraft
  const h = 0.2 - agl, // how far the legs are pressed in
    down = e.gearT && s.gear > 0.9;
  if (h > 0) {
    const c = clamp(h, 0, 0.8);
    fy += max(0, (G / 0.2) * c - 9 * e.vy);
    const k = exp(-dt * 5);
    e.vx *= k;
    e.vz *= k;
    if (down && !e.landed && W.down && abs(e.vy) < 1.2 && vh < 2) {
      e.landed = true;
      e.t = 0;
    }
    const f = 6,
      ft = Math.atan((gAt(e.x - sy * f, e.z - cy * f) - gAt(e.x + sy * f, e.z + cy * f)) / (2 * f)),
      fr = Math.atan((gAt(e.x + cy * 3, e.z - sy * 3) - gAt(e.x - cy * 3, e.z + sy * 3)) / 6);
    e.wx += ((ft - e.pi) * 14 - e.wx * 5) * dt;
    e.wz += ((fr - e.ro) * 14 - e.wz * 5) * dt;
  } else if (agl > 1.5) e.landed = false;
  o.comp.fill(clamp(h, 0, 0.6));
  e.wx += tx * dt;
  e.wy += ty * dt;
  e.wz += tz * dt;
  e.vx += fx * dt;
  e.vy += fy * dt;
  e.vz += fz * dt;
  e.x = mod(e.x + e.vx * dt);
  e.y += e.vy * dt;
  e.z = mod(e.z + e.vz * dt);
  e.pi += e.wx * dt;
  e.ro += e.wz * dt;
  e.yaw = turn(e.yaw + e.wy * dt);
  if (e.y < g0 + FOOT - 0.9) {
    e.y = g0 + FOOT - 0.9;
    e.vy = max(0, e.vy);
  }
  e.gearT = W.down && (D < 260 || e.landed) ? 1 : 0;
  s.gear = clamp(s.gear + clamp(e.gearT - s.gear, -dt / T.gearT, dt / T.gearT));
  s.fold = clamp(s.fold + (e.st == 'storm' && e.landed && e.t > 4 ? dt : -dt) / 5);
  s.flare = lerp(s.flare, clamp(-af / 3) * ss(6, 20, vf), 1 - exp(-dt * 1.5));
  s.ias = V;
  s.agl = max(agl, 0);
  s.g = clamp(L / G, 0, 2.5);
}
export function stepPatrol(dt) {
  for (const e of patrol) {
    e.t += dt;
    e.beat -= dt;
    e.told -= dt;
    if ((e.look -= dt) < 0) {
      e.look = 0.5;
      decide(e);
    }
    where(e, dt);
    // several small steps when the picture rate is low
    const n = Math.ceil(dt / (1 / 60));
    for (let i = 0; i < n; i++) {
      const y = W.y;
      fly(e, dt / n);
      W.y = y;
    }
    W.y = 0;
    land(e, dt);
  }
}
/* ---- picture: also the nearest one, for the sound ---- */
export const near = { e: null, D: 1e9, side: 0 };
export function drawPatrol(dt) {
  near.e = null;
  near.D = 1e9;
  for (const e of patrol) {
    const g = e.m.group,
      x = cam.position.x + wrap(e.x - cam.position.x),
      z = cam.position.z + wrap(e.z - cam.position.z),
      D = hypot(x - cam.position.x, e.y - cam.position.y, z - cam.position.z);
    g.visible = D < 7000;
    if (D < near.D) {
      const r = cam.matrixWorld.elements;
      near.e = e;
      near.D = D;
      near.side = clamp(((x - cam.position.x) * r[0] + (z - cam.position.z) * r[2]) / (D + 30), -0.8, 0.8);
    }
    if (!g.visible) continue;
    g.position.set(x, e.y, z);
    g.rotation.set(e.pi, e.yaw, e.ro);
    e.m.wings.pose(max(dt, 1e-3), D < 420);
    e.m.gear.group.visible = D < 1800;
    if (D < 1800) e.m.gear.pose(ss(0, 1, e.s.gear), FOOT, dt);
    const a = e.s.agl,
      k = clamp(e.o.n) * ss(36, 2, a) * (e.landed ? 0.6 : 1);
    if (dt && k > 0.02 && D < 2200) {
      e.em += 62 * k * dt;
      while (e.em > 1) {
        e.em--;
        const q = Math.random() * 2 * PI,
          R = 6 + Math.random() * 12,
          px = x + cos(q) * R,
          pz = z + sin(q) * R,
          v = 9 + Math.random() * 14,
          b = Math.random();
        sand(px, hAt(px, pz) + 0.5, pz, cos(q) * v, 0.8 + b * 3, sin(q) * v, 2 + b * 2.5, 3 + b * 7);
      }
    }
  }
}
export const patrolPlaces = () =>
  patrol.map((e) => ({ x: e.x, y: e.y + 12, z: e.z, n: `Patrol ${e.i + 1}`, m: 160, far: 6000 }));
