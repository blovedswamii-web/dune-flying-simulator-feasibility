/* Cannon, guided missiles and practice targets */
import * as THREE from 'three';
import { PI, V3, clamp, cos, exp, hypot, lerp, max, min, rnd, sin, sqrt, tv } from '../core/util.js';
import { K, S, WIND, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { CELL, ROCK, at, city, gAt, hAt, slope, station, wrap } from '../world/terrain.js';
import { cam, scene } from '../core/renderer.js';
import { onPad } from '../world/landing.js';
import { hitRig } from '../world/rig/plan.js';
import { add, canv, mDark, mat, noMask, plate } from '../aircraft/parts.js';
import { mGun } from '../aircraft/sirocco.js';
import { ARMS, Q, kind } from '../aircraft/data.js';
import { RO } from '../aircraft/heli/config.js';
import { dMat, puff } from '../effects/dust.js';
import { FN, fP, fV } from '../effects/flares.js';
import { gunSound, noiseHit, ping } from '../core/sound.js';

export const WP = {
  gun: 0,
  mis: 0,
  fire: 0,
  acc: 0,
  n: 0,
  door: 0,
  doorT: 0,
  lock: 0,
  tgt: null,
  q: 0,
  hits: 0,
  flash: 0,
  dry: 0,
  touch: 0,
  pad: 0,
};
const rearm = () => {
  WP.gun = ARMS[kind].gun;
  WP.mis = ARMS[kind].mis;
};
export const smG = new THREE.BufferGeometry(),
  SMN = 1100,
  smP = new Float32Array(SMN * 3).fill(-1e5),
  smA = new Float32Array(SMN * 2),
  smV = [...Array(SMN)].map(() => [0, 0, 0, 0, 1, 1, 0.6]);
let smi = 0;
smG.setAttribute('position', new THREE.BufferAttribute(smP, 3));
smG.setAttribute('aA', new THREE.BufferAttribute(smA, 2));
const smM = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: dMat.uniforms,
  vertexShader: dMat.vertexShader,
  fragmentShader: dMat.fragmentShader.replace('vec3(.72,.48,.31)', 'vec3(.40,.385,.37)'),
});
const smoke = new THREE.Points(smG, smM);
smoke.frustumCulled = false;
smoke.renderOrder = 14;
scene.add(smoke);
const smk = (x, y, z, vx, vy, vz, life, size, a = 0.6) => {
  smP.set([x, y, z], smi * 3);
  smV[smi] = [vx, vy, vz, life, life, size, a];
  smi = (smi + 1) % SMN;
};
export const BN = 260,
  bul = [...Array(BN)].map(() => ({ t: 0, p: V3(), v: V3(), o: V3(), k: 0 })),
  bP = new Float32Array(BN * 6),
  bC = new Float32Array(BN * 6),
  bG = new THREE.BufferGeometry();
let bi = 0;
bG.setAttribute('position', new THREE.BufferAttribute(bP, 3));
bG.setAttribute('color', new THREE.BufferAttribute(bC, 3));
const tracers = new THREE.LineSegments(
  bG,
  new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
tracers.frustumCulled = false;
tracers.renderOrder = 15;
scene.add(tracers);
export const blM = () =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(9, 5, 2),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  glowT = canv(256, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 46; k++) {
      const a = rnd() * 7,
        d = rnd() ** 0.7 * 62,
        x = 128 + cos(a) * d,
        y = 128 + sin(a) * d,
        R = 22 + rnd() * 40,
        q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, 'rgba(255,190,110,.20)');
      q.addColorStop(0.5, 'rgba(230,90,30,.09)');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, 256, 256);
    }
  }),
  blasts = [0, 1, 2, 3].map(() => {
    const m = noMask(
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowT,
          color: new THREE.Color(5, 2.6, 1.1),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          rotation: rnd() * 6,
        }),
      ),
    );
    m.renderOrder = 17;
    scene.add(m);
    return { m, t: 9, s: 1 };
  });
let bli = 0;
const muzF = noMask(new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 10).rotateX(-PI / 2), blM()));
scene.add(muzF);
export const mMis = mat(0xc9ccce, 0.45, 0.2),
  missiles = [0, 1, 2, 3, 4, 5].map(() => {
    const g = new THREE.Group(),
      b = new THREE.CylinderGeometry(0.09, 0.09, 2.9, 16);
    b.rotateX(PI / 2);
    add(g, b, mMis);
    const n = new THREE.ConeGeometry(0.09, 0.55, 16);
    n.rotateX(-PI / 2);
    add(g, n, mDark, 0, 0, -1.72);
    for (let k = 0; k < 4; k++)
      for (const [z, h] of [
        [0.1, 0.24],
        [1.28, 0.2],
      ]) {
        const f = add(
          g,
          new THREE.BoxGeometry(h, 0.012, 0.26),
          mGun,
          cos((k * PI) / 2 + PI / 4) * (0.09 + h / 2),
          sin((k * PI) / 2 + PI / 4) * (0.09 + h / 2),
          z,
        );
        f.rotation.z = (k * PI) / 2 + PI / 4;
      }
    const f = noMask(
      add(
        g,
        new THREE.ConeGeometry(0.1, 1.6, 12).rotateX(PI / 2),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(8, 4.5, 1.6),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        0,
        0,
        2.2,
      ),
    );
    g.visible = false;
    scene.add(g);
    return { g, f, on: 0, t: 0, p: V3(), v: V3(), d: V3(), tg: null };
  });

// targets: unmanned drones on circuits, and old vehicle hulks marked for practice
export const targets = [];
function initTargets() {
  const mO = mat(0xd8641e, 0.6, 0.05),
    mH = mat(0x5d5346, 0.8, 0.25),
    mW = mat(0xd9d5ca, 0.6, 0.1);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(),
      b = new THREE.CapsuleGeometry(0.45, 3.6, 6, 16);
    b.rotateX(PI / 2);
    add(g, b, mO);
    plate(
      g,
      [
        [0, -0.8],
        [4.2, 1.1],
        [4.2, 1.8],
        [0, 1.2],
        [-4.2, 1.8],
        [-4.2, 1.1],
      ],
      0.09,
      mW,
      0,
      0.05,
      0,
    );
    plate(
      g,
      [
        [0, 1.4],
        [1.4, 2.1],
        [1.4, 2.5],
        [0, 2.2],
        [-1.4, 2.5],
        [-1.4, 2.1],
      ],
      0.06,
      mO,
      0,
      0.5,
      0,
    );
    const j = new THREE.CylinderGeometry(0.24, 0.2, 1.6, 14);
    j.rotateX(PI / 2);
    add(g, j, mDark, 0, 0.62, 1);
    scene.add(g);
    const a = i * 2.4 + 0.6,
      R = 1700 + i * 420;
    targets.push({
      g,
      air: 1,
      name: i < 5 ? 'Drone ' + (i + 1) : 'Chaser',
      chase: i == 5,
      off: i == 5,
      cx: station.x + sin(a) * R,
      cz: station.z - cos(a) * R,
      h: 260 + i * 70,
      r: 420 + i * 60,
      a: i,
      p: V3(),
      v: V3(),
      hp: 5,
      H: 5,
      dead: 0,
      rad: 7,
    });
  }
  let n = 0;
  for (let k = 1; k < 900 && n < 6; k++) {
    const a = k * 2.399,
      R = 900 + k * 7,
      x = station.x + sin(a) * R,
      z = station.z - cos(a) * R,
      h = hAt(x, z);
    if (
      h < 3 ||
      hypot(wrap(x - city.x), wrap(z - city.z)) < 900 ||
      hypot(...slope(x, z)) > 0.16 ||
      at(ROCK, (x / CELL) | 0, (z / CELL) | 0) > 0.05 ||
      targets.some((t) => !t.air && hypot(t.cx - x, t.cz - z) < 420)
    )
      continue;
    n++;
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(3.2, 1.1, 6.4), mH, 0, 1.2, 0);
    add(g, new THREE.BoxGeometry(2.4, 0.9, 2.6), mH, 0, 2.1, 0.3);
    for (const q of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.6, 1, 6.8), mDark, q * 1.7, 0.55, 0);
      add(g, new THREE.BoxGeometry(0.05, 0.8, 2.2), mO, q * 1.63, 1.35, 0);
    }
    add(g, new THREE.BoxGeometry(1.8, 0.04, 1.8), mO, 0, 2.58, 0.3);
    g.rotation.y = k;
    scene.add(g);
    targets.push({
      g,
      air: 0,
      name: 'Hulk ' + n,
      cx: x,
      cz: z,
      h,
      p: V3(),
      v: V3(),
      hp: 9,
      H: 9,
      dead: 0,
      rad: 6,
    });
  }
}
/* The chase drone: it comes in behind you and follows. It turns and brakes worse than you, so make it fly past. */
export function callBandit() {
  if (!state.playing || S.dead) return;
  if (S.landed) return say('Take off first');
  const t = targets.find((t) => t.chase),
    f = V3(0, 0, -1).applyQuaternion(S.q).setY(0).normalize();
  if (!t.off && !t.dead) {
    t.off = true;
    return say('The chase drone leaves');
  }
  Object.assign(t, { off: false, dead: 0, hp: t.H, st: 0, tm: 0, run: 0, bk: 0 });
  t.p.copy(S.p).addScaledVector(f, -750);
  t.p.y = max(S.p.y + 40, gAt(t.p.x, t.p.z) + 80);
  t.v.copy(f).multiplyScalar(max(S.v.length(), 70) + 25);
  say('Chase drone behind you, 750 m. Slow down hard and let it fly past');
}
function flyBandit(t, dt) {
  const me = S.v.length(),
    lo = Q.heli ? 34 : 95, // slowest speed of the drone
    r = V3().copy(S.p).sub(t.p),
    d = r.length(),
    f = V3(0, 0, -1).applyQuaternion(S.q),
    ahead = -r.dot(f), // positive: the drone is in front of you
    v = max(t.v.length(), 1),
    u = V3().copy(t.v).divideScalar(v);
  t.tm += dt;
  let want, sp;
  if (t.run > 0) {
    // it flew past: it runs and weaves, then comes back
    t.run -= dt;
    want = V3(u.x + 0.5 * cos(t.tm * 0.9) * -u.z, 0.12 * sin(t.tm * 0.7), u.z + 0.5 * cos(t.tm * 0.9) * u.x);
    sp = max(lo + 25, Q.heli ? 58 : 150);
    if (t.run <= 0) say('The chase drone turns back to you');
  } else {
    want = r.clone().addScaledVector(f, -140).addScaledVector(S.v, 0.6);
    sp = clamp(me + (d - 260) * 0.09, lo, me + 60);
    if (d < 900 && ahead > 30 && u.dot(f) > -0.2) {
      t.run = 22;
      t.passed = (t.passed || 0) + 1;
      say('It flew past you. It is in front now');
      WP.tgt = t;
      WP.lock = 0;
      WP.hold = 15;
    }
  }
  // stay above the ground, and do not touch the player
  const g = gAt(t.p.x + u.x * v * 2.5, t.p.z + u.z * v * 2.5) + 70;
  want.normalize();
  if (t.p.y < g) want.y = max(want.y, 0.35);
  if (d < 45) want.addScaledVector(r, -1.5 / max(d, 1));
  want.normalize();
  const an = Math.acos(clamp(u.dot(want), -1, 1)),
    mx = ((5.2 * 9.8) / v) * dt;
  if (an > 1e-3) u.lerp(want, min(1, mx / an)).normalize();
  const nv = v + clamp(sp - v, -6.5 * dt, 14 * dt);
  const tr = V3().crossVectors(V3().copy(t.v).normalize(), u).y / max(dt, 1e-3);
  t.bk = lerp(t.bk || 0, clamp((tr * v) / 14, -1.25, 1.25), 1 - exp(-dt * 3));
  t.v.copy(u).multiplyScalar(nv);
  t.p.addScaledVector(t.v, dt);
  near3(t.p, t.p.x, t.p.z);
  t.g.rotation.set(Math.asin(clamp(u.y, -1, 1)), Math.atan2(-u.x, -u.z), t.bk, 'YXZ');
}
const near3 = (o, x, z) => {
    o.x = S.p.x + wrap(x - S.p.x);
    o.z = S.p.z + wrap(z - S.p.z);
  },
  fwd = () => V3(0, 0, -1).applyQuaternion(S.q);
function blast(p, s) {
  const b = blasts[bli++ % 4];
  b.t = 0;
  b.s = s;
  b.m.position.copy(p);
  for (let k = 0; k < 26; k++)
    smk(
      p.x,
      p.y,
      p.z,
      (rnd() - 0.5) * s * 4,
      rnd() * s * 2.6,
      (rnd() - 0.5) * s * 4,
      2.5 + rnd() * 3,
      s * (0.7 + rnd() * 1.1),
      0.5,
    );
  for (let k = 0; k < 12; k++) {
    fP.set([p.x, p.y, p.z], state.flareNext * 3);
    fV[state.flareNext] = [(rnd() - 0.5) * 70, rnd() * 45, (rnd() - 0.5) * 70, 0.8 + rnd() * 1.2];
    state.flareNext = (state.flareNext + 1) % FN;
  }
  const d = p.distanceTo(cam.position);
  noiseHit(900, min(2.4, 500 / (d + 120)), 2.2, d / 340);
}
function damage(t, n) {
  if (t.dead) return;
  t.hp -= n;
  if (t.hp > 0) return;
  t.dead = 45;
  WP.hits++;
  blast(t.p, t.air ? 6 : 8);
  ping();
  say(t.name + ' destroyed. ' + WP.hits + (WP.hits == 1 ? ' target' : ' targets') + ' in total');
  if (WP.tgt == t) WP.tgt = null;
}
export const nextTgt = () => {
  const L = targets
    .filter((t) => !t.dead && !t.off && t.ang < 0.9 && t.d < 9000)
    .sort((a, b) => a.ang - b.ang);
  if (!L.length) return say('No target ahead');
  WP.tgt = L[(L.indexOf(WP.tgt) + 1) % L.length];
  WP.lock = 0;
  WP.hold = 6;
};
/* A gun that turns: it points at the target and leads it. Without a target it points ahead */
let gside = -1;
const aim = V3(0, 0, -1),
  muz = [0, 0, -1];
function aimGun(A, dt) {
  let az = 0,
    el = -0.05;
  const t = WP.tgt;
  if (t && !t.dead && t.d < 3500 && !S.landed) {
    const T = (t.d / A.mv) * (1 + (0.14 * t.d) / A.mv),
      p = t.p.clone().addScaledVector(t.v, T).addScaledVector(S.v, -T).sub(S.p);
    p.y += 4.9 * T * T;
    p.applyQuaternion(S.q.clone().invert());
    az = Math.atan2(-p.x, -p.z);
    el = Math.atan2(p.y - A.turret[1], hypot(p.x, p.z));
  }
  RO.gun[0] += clamp(clamp(az, -1.5, 1.5) - RO.gun[0], -2 * dt, 2 * dt);
  RO.gun[1] += clamp(clamp(el, -1.05, 0.19) - RO.gun[1], -1.4 * dt, 1.4 * dt);
  if (A.sides && Math.abs(az) > 0.06) gside = az > 0 ? -1 : 1; // the gunner on the side of the target fires
  const [a, e] = RO.gun;
  aim.set(-sin(a) * cos(e), sin(e), -cos(a) * cos(e));
  muz[0] = aim.x;
  muz[1] = aim.y;
  muz[2] = aim.z;
  aim.applyQuaternion(S.q);
}
/* Where does a bomb fall, and which ground target can it reach by gliding? */
const fall = V3();
function impact() {
  const p = S.p.clone(),
    v = S.v.clone();
  for (let t = 0; t < 40; t += 0.25) {
    v.y -= 9.8 * 0.25;
    p.addScaledVector(v, 0.25);
    if (p.y < gAt(p.x, p.z)) break;
  }
  return fall.copy(p);
}
function bombTgt() {
  const f = impact(),
    r = S.p.distanceTo(f) * 0.45 + 200;
  let best = null,
    bd = r;
  for (const t of targets) {
    if (t.dead || t.air || t.off || state.sea) continue;
    const d = hypot(t.p.x - f.x, t.p.z - f.z);
    if (d < bd) ((bd = d), (best = t));
  }
  return best;
}
export function launch() {
  if (!state.playing || S.dead) return;
  if (S.landed) return say('Take off before you fire');
  if (!ARMS[kind].mis) return say('The ' + Q.name + ' carries no missiles. Use the guns');
  if (!WP.mis) return say((ARMS[kind].bomb ? 'No bombs' : 'No missiles') + ' left. Land at a base to rearm');
  if (ARMS[kind].bomb) {
    // a bomb falls with or without a target
    const m = missiles.find((m) => !m.on);
    if (WP.q || !m) return;
    WP.q = 1;
    WP.doorT = 2.2;
    WP.pend = { m, t: 0.7, tg: bombTgt() };
    return say(
      WP.pend.tg ? 'Bomb away: guided to ' + WP.pend.tg.name : 'Bomb away: no target, it falls ahead',
    );
  }
  if (WP.lock < 1 || !WP.tgt)
    return say(WP.tgt ? 'Hold the target in front until it locks' : 'No target ahead');
  if (WP.q) return;
  const m = missiles.find((m) => !m.on);
  if (!m) return;
  WP.q = 1;
  WP.doorT = Q.jet ? 1.5 : 0.1;
  WP.pend = { m, t: Q.jet ? 0.55 : 0.05, tg: WP.tgt };
}
export function weaponTick(dt) {
  if (!targets.length) initTargets();
  const A = ARMS[kind],
    F = fwd(),
    live = state.playing && !S.dead;
  if (WP.kind != kind) {
    WP.kind = kind;
    rearm();
    WP.tgt = null;
  }
  if (S.dead) rearm();
  if (S.landed && onPad() && (WP.gun < A.gun || WP.mis < A.mis) && state.playing) {
    rearm();
    ping();
    say(
      'Rearmed: ' +
        [A.gun && A.gun + ' rounds', A.mis && A.mis + (A.bomb ? ' bombs' : ' missiles')]
          .filter(Boolean)
          .join(' and '),
    );
  }
  for (const t of targets) {
    if (t.dead) {
      t.dead -= dt;
      if (t.dead <= 0) {
        t.dead = 0;
        t.hp = t.H;
      }
    }
    t.g.visible = !t.dead || !t.air;
    if (t.chase) {
      if (t.off || t.dead || S.dead) {
        t.off = true;
        t.dead = 0;
        t.g.visible = false;
        t.d = 1e9;
        t.ang = 9;
        continue;
      }
      if (live) flyBandit(t, dt);
    } else if (t.air) {
      t.a += (75 / t.r) * dt;
      const x = t.cx + cos(t.a) * t.r,
        z = t.cz + sin(t.a) * t.r;
      near3(t.p, x, z);
      const gy = max(gAt(x, z), gAt(x - sin(t.a) * 250, z + cos(t.a) * 250));
      t.y = t.y === undefined ? gy + t.h : lerp(t.y, gy + t.h, 1 - exp(-dt * 0.25));
      t.p.y = t.y;
      t.v.set(-sin(t.a) * 75, 0, cos(t.a) * 75);
      t.g.rotation.set(0, Math.atan2(-t.v.x, -t.v.z), 0);
      t.g.rotateZ(-0.9 * min(1, (75 * 75) / t.r / 9.8 / 1.1));
    } else if (state.sea) {
      t.g.visible = false; // the hulks stand in the desert
      t.p.set(0, -1e5, 0);
      t.d = 1e9;
      t.ang = 9;
      continue;
    } else {
      near3(t.p, t.cx, t.cz);
      t.p.y = t.h + 1.4;
    }
    t.g.position.copy(t.p);
    if (!t.air) t.g.position.y -= 1.5 + (t.dead ? 0.6 : 0);
    if (!t.air && t.dead && rnd() < dt * 9)
      smk(t.p.x, t.p.y + 1, t.p.z, WIND.x * 2, 5, WIND.z * 2, 5, 5, 0.5);
    tv.copy(t.p).sub(S.p);
    t.d = tv.length();
    t.ang = Math.acos(clamp(tv.dot(F) / t.d, -1, 1));
  }
  // seeker: picks the target nearest the nose, then needs 1.2 s to lock
  WP.hold = max(0, (WP.hold || 0) - dt);
  let c = WP.tgt;
  if (c && (c.dead || c.off || c.ang > (c.run > 0 ? 1.6 : 1) || c.d > 9500)) c = null;
  if (!WP.hold || !c)
    for (const t of targets) if (!t.dead && t.ang < 0.6 && t.d < 9000 && (!c || t.ang < c.ang - 0.09)) c = t;
  if (c != WP.tgt) {
    WP.tgt = c;
    WP.lock = 0;
  }
  const was = WP.lock;
  WP.lock =
    c && c.ang < 0.42 && c.d < 8000 && live && !S.landed
      ? min(1, WP.lock + dt / 1.2)
      : max(0, WP.lock - dt * 2);
  if (was < 1 && WP.lock == 1 && WP.mis) ping();
  // cannon
  if (A.turret) aimGun(A, dt);
  const D0 = A.turret ? aim : F,
    want = live && !S.landed && (K.KeyJ || WP.touch || WP.pad),
    fire = want && WP.gun > 0;
  if (want && A.gun && !WP.gun && !WP.dry) {
    WP.dry = 1;
    say('Cannon empty. Land at a base to rearm');
  }
  if (WP.gun) WP.dry = 0;
  if (fire) {
    WP.acc += dt * A.rps;
    while (WP.acc >= 1 && WP.gun > 0) {
      WP.acc--;
      WP.gun--;
      const b = bul[bi++ % BN],
        m = A.muz[WP.n++ % A.muz.length];
      if (A.turret)
        A.muz[0] = [0, 1, 2].map(
          (i) => A.turret[i] + muz[i] * A.turret[3] + (i || !A.sides ? 0 : A.sides * gside),
        );
      b.p
        .set(...m)
        .applyQuaternion(S.q)
        .add(S.p);
      b.v
        .copy(D0)
        .multiplyScalar(A.mv)
        .add(tv.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(5))
        .add(S.v);
      b.p.addScaledVector(b.v, rnd() * dt);
      b.t = 3;
      b.k = WP.n % 3 == 0;
      muzF.position
        .set(...m)
        .add(tv.set(0, 0, -0.5))
        .applyQuaternion(S.q)
        .add(S.p);
    }
    S.v.addScaledVector(F, -A.kick * dt);
  } else WP.acc = min(WP.acc, 0.99);
  if (WP.on != !!fire) {
    WP.on = !!fire;
    gunSound(fire);
  }
  A.turret ? muzF.quaternion.setFromUnitVectors(V3(0, 0, -1), aim) : muzF.quaternion.copy(S.q);
  muzF.material.opacity = fire && rnd() < 0.75 ? 0.9 : 0;
  muzF.scale.setScalar(0.7 + rnd() * 0.7);
  if (fire && rnd() < 0.4)
    smk(
      muzF.position.x,
      muzF.position.y,
      muzF.position.z,
      S.v.x * 0.8,
      S.v.y * 0.8,
      S.v.z * 0.8,
      0.5,
      1,
      0.25,
    );
  bul.forEach((b, i) => {
    const j = i * 6;
    if (b.t <= 0) {
      bC.fill(0, j, j + 6);
      return;
    }
    b.t -= dt;
    b.o.copy(b.p);
    b.v.multiplyScalar(exp(-0.28 * dt));
    b.v.y -= 9.8 * dt;
    b.p.addScaledVector(b.v, dt);
    for (const t of targets) {
      if (t.dead) continue;
      tv.copy(t.p).addScaledVector(t.v, 0).sub(b.o);
      const D = V3().subVectors(b.p, b.o),
        u = clamp(tv.dot(D) / D.lengthSq());
      if (D.multiplyScalar(u).sub(tv).length() < t.rad) {
        b.t = 0;
        damage(t, 1);
        smk(t.p.x, t.p.y, t.p.z, 0, 3, 0, 0.7, 2.5, 0.6);
        break;
      }
    }
    if (b.t > 0 && state.sea && hitRig(b.p.x, b.p.y, b.p.z, 0)) {
      b.t = 0;
      puff(b.o.x, b.o.y, b.o.z, 0, 3, 0, 0.9, 2.2);
    }
    if (b.t > 0 && b.p.y < gAt(b.p.x, b.p.z)) {
      let lo = b.o.clone(),
        hi = b.p.clone();
      for (let k = 0; k < 6; k++) {
        const m = lo.clone().add(hi).multiplyScalar(0.5);
        m.y < gAt(m.x, m.z) ? (hi = m) : (lo = m);
      }
      b.t = 0;
      for (let k = 0; k < 2; k++)
        puff(hi.x, hi.y + 0.4, hi.z, (rnd() - 0.5) * 3, 5 + rnd() * 7, (rnd() - 0.5) * 3, 1.1, 2.6);
    }
    const c = b.t > 0 ? (b.k ? 1 : 0.14) : 0;
    bP.set([b.p.x, b.p.y, b.p.z, b.p.x - b.v.x * 0.014, b.p.y - b.v.y * 0.014, b.p.z - b.v.z * 0.014], j);
    bC.set([7 * c, 3.6 * c, 1.1 * c, 1.5 * c, 0.4 * c, 0.05 * c], j);
  });
  bG.attributes.position.needsUpdate = bG.attributes.color.needsUpdate = true;
  // missiles: ejected, then motor, then proportional navigation
  WP.doorT -= dt;
  WP.door += ((WP.doorT > 0 && Q.jet ? 1 : 0) - WP.door) * (1 - exp(-dt * 9));
  if (WP.pend && (WP.pend.t -= dt) <= 0) {
    const { m, tg } = WP.pend,
      b = A.bay[WP.mis % 2];
    WP.pend = null;
    WP.q = 0;
    if (live) {
      WP.mis--;
      m.on = 1;
      m.bomb = A.bomb;
      m.t = 0;
      m.tg = tg;
      m.p
        .set(...b)
        .applyQuaternion(S.q)
        .add(S.p);
      m.v.copy(S.v).add(tv.set(0, Q.jet ? -8 : -2, 0).applyQuaternion(S.q));
      m.d.copy(F);
      m.g.visible = true;
      noiseHit(1800, 1.3, 2.4);
    }
  }
  for (const m of missiles) {
    if (!m.on) continue;
    m.t += dt;
    const burn = !m.bomb && m.t > 0.38 && m.t < 5,
      t = m.tg;
    let sp = m.v.length();
    if (burn) m.v.addScaledVector(m.d, (sp < 950 ? 260 : 20) * dt);
    else if (m.bomb) {
      m.v.y -= 9.8 * dt;
      if (m.tg && !m.tg.dead && m.t > 0.8) {
        // small wings steer it: aim the fall at the target
        const dy = m.p.y - m.tg.p.y,
          T = max(0.3, (m.v.y + sqrt(max(0, m.v.y ** 2 + 19.6 * dy))) / 9.8);
        tv.set(
          (2 * (m.tg.p.x - m.p.x - m.v.x * T)) / (T * T),
          0,
          (2 * (m.tg.p.z - m.p.z - m.v.z * T)) / (T * T),
        );
        m.v.addScaledVector(tv.clampLength(0, 14), dt);
      }
    } else if (m.t > 5) m.v.multiplyScalar(exp(-0.1 * dt));
    if (m.t <= 0.38 && !m.bomb) m.v.y -= 9.8 * dt;
    if (!m.bomb && m.t > 0.45 && t && !t.dead) {
      const r = V3().subVectors(t.p, m.p),
        V = V3().subVectors(t.v, m.v),
        R2 = r.lengthSq(),
        om = r.clone().cross(V).divideScalar(R2),
        a = V.clone().cross(om).multiplyScalar(4).negate();
      a.multiplyScalar(-1);
      const lim = 320,
        l = a.length();
      if (l > lim) a.multiplyScalar(lim / l);
      if (m.t < 1.4) {
        const w = r.clone().normalize().multiplyScalar(sp).sub(m.v).multiplyScalar(1.8);
        a.add(w).clampLength(0, lim);
      }
      m.v.addScaledVector(a, dt);
      const tt = clamp(-r.dot(V) / V.lengthSq(), 0, dt),
        miss = r.addScaledVector(V, tt).length();
      if (miss < t.rad + 3) {
        damage(t, 99);
        m.on = 0;
      }
    }
    sp = m.v.length();
    m.d.lerp(tv.copy(m.v).divideScalar(sp), m.t < 0.5 ? 0 : 1 - exp(-dt * 9)).normalize();
    const o = m.p.clone();
    m.p.addScaledVector(m.v, dt);
    if (burn)
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        smk(
          lerp(o.x, m.p.x, u) - m.d.x * 2,
          lerp(o.y, m.p.y, u) - m.d.y * 2,
          lerp(o.z, m.p.z, u) - m.d.z * 2,
          rnd() - 0.5,
          rnd() - 0.5,
          rnd() - 0.5,
          2.6,
          2.3,
          0.5,
        );
      }
    if (
      m.on &&
      (m.p.y < gAt(m.p.x, m.p.z) ||
        m.t > (m.bomb ? 60 : 16) ||
        (state.sea && m.t > 0.3 && hitRig(m.p.x, m.p.y, m.p.z, 0)))
    ) {
      m.on = 0;
      if (m.bomb) {
        m.p.y += 2;
        blast(m.p, 17);
        for (const t of targets) if (!t.air && !t.off && t.p.distanceTo(m.p) < 45) damage(t, 99);
      } else if (m.t <= 16) {
        m.p.y += 1;
        blast(m.p, 6);
      }
    }
    m.g.visible = !!m.on;
    m.g.position.copy(m.p);
    m.g.quaternion.setFromUnitVectors(V3(0, 0, -1), m.d);
    m.f.visible = burn;
    m.f.scale.setScalar(0.8 + rnd() * 0.5);
  }
  for (const b of blasts) {
    b.t += dt;
    const u = b.t / 0.75;
    b.m.visible = u < 1;
    b.m.scale.setScalar(b.s * (1.6 + 3.6 * sqrt(min(u, 1))));
    b.m.material.opacity = max(0, 1 - u) ** 1.5;
  }
  for (let i = 0; i < SMN; i++) {
    const v = smV[i];
    if (v[3] <= 0) {
      smA[i * 2] = 0;
      continue;
    }
    v[3] -= dt;
    const u = 1 - v[3] / v[4],
      d = exp(-dt * 1.2);
    v[0] *= d;
    v[1] = v[1] * d;
    v[2] *= d;
    smP[i * 3] += (v[0] + WIND.x * 0.3 * u) * dt;
    smP[i * 3 + 1] += v[1] * dt;
    smP[i * 3 + 2] += (v[2] + WIND.z * 0.3 * u) * dt;
    smA[i * 2] = v[6] * (1 - u) * min(1, u * 12 + 0.3);
    smA[i * 2 + 1] = v[5] * (0.6 + 2.4 * sqrt(u));
  }
  smG.attributes.position.needsUpdate = smG.attributes.aA.needsUpdate = true;
}
export function armsHud(g, w, h, pr) {
  const A = ARMS[kind],
    t = WP.tgt;
  g.textAlign = 'center';
  g.font = '600 16px "Saira Semi Condensed",sans-serif';
  g.fillStyle = WP.gun ? '#fff6ea' : '#ffb08a';
  if (A.gun) g.fillText((A.sides ? 'Guns ' : 'Cannon ') + WP.gun, w / 2 - 62, h - 24);
  g.fillStyle = WP.mis ? '#fff6ea' : '#ffb08a';
  if (A.mis) g.fillText((A.bomb ? 'Bombs ' : 'Missiles ') + WP.mis, w / 2 + (A.gun ? 62 : 0), h - 24);
  if (A.bomb && !S.landed) {
    // where the next bomb falls
    const T = bombTgt(),
      q = pr(T ? T.p : fall);
    if (q.f) {
      g.strokeStyle = g.fillStyle = T ? '#ff8a5c' : '#b9f7a8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(q.x, q.y, 16, 0, 7);
      g.moveTo(q.x - 26, q.y);
      g.lineTo(q.x + 26, q.y);
      g.stroke();
      g.fillText(T ? T.name : 'Bomb', q.x, q.y + 32);
    }
    g.strokeStyle = g.fillStyle = '#fff6ea';
    return;
  }
  if (S.landed || !t) return;
  const q = pr(t.p);
  if (!q.f) return;
  const lk = WP.lock == 1,
    c = lk ? '#ff8a5c' : '#b9f7a8',
    s = clamp(9000 / t.d, 13, 60);
  g.strokeStyle = g.fillStyle = c;
  g.lineWidth = 2;
  g.beginPath();
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    g.moveTo(q.x + a * s, q.y + b * s * 0.55);
    g.lineTo(q.x + a * s, q.y + b * s);
    g.lineTo(q.x + a * s * 0.55, q.y + b * s);
  }
  g.stroke();
  if (WP.lock > 0) {
    g.beginPath();
    g.arc(q.x, q.y, s * 1.55, -PI / 2, -PI / 2 + WP.lock * 2 * PI);
    g.stroke();
  }
  g.font = '500 14px "Saira Semi Condensed",sans-serif';
  g.fillText(t.name + '  ' + (t.d / 1000).toFixed(1) + ' km', q.x, q.y + s * 1.55 + 15);
  if (lk) g.fillText(!A.mis ? 'Target' : WP.mis ? 'Locked' : 'Locked, no missiles', q.x, q.y - s * 1.55 - 12);
  if (t.d < 2200) {
    const T = (t.d / A.mv) * (1 + (0.14 * t.d) / A.mv),
      P = S.p
        .clone()
        .addScaledVector(A.turret ? aim : fwd(), t.d)
        .addScaledVector(S.v, T)
        .addScaledVector(t.v, -T);
    P.y -= 4.9 * T * T;
    const u = pr(P);
    if (u.f) {
      const hot = hypot(u.x - q.x, u.y - q.y) < 16;
      g.strokeStyle = g.fillStyle = hot ? '#ff8a5c' : '#b9f7a8';
      g.beginPath();
      g.arc(u.x, u.y, 15, 0, 7);
      g.stroke();
      g.beginPath();
      g.arc(u.x, u.y, 2.2, 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = g.fillStyle = '#fff6ea';
}
