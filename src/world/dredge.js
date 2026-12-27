/* The fulgur dredges: drawing, movement of the parts, shadows, sand and dust */
import * as THREE from 'three';
import { PI, V3, abs, calm, clamp, cos, floor, hypot, lerp, max, min, sin, ss } from '../core/util.js';
import { S, ST, WIND, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { city, fields, hAt, oreAt, solids, windAt, wrap } from './terrain.js';
import { COMMON, R, U, cam } from '../core/renderer.js';
import { CN, cP, cV } from '../effects/sand.js';
import { Q } from '../aircraft/data.js';
import { BIG, bigA, bigU } from './waves.js';
import { strip } from './runway.js';
import { COL, many, yard } from './dredge/kit.js';
import * as G from './dredge/model.js';
import { initMarks, taken, upload, weather } from './dredge/marks.js';
import { CUT, FULL, NAMES, callLift, history, local, makeDredge, order, stepDredge } from './dredge/sim.js';
import { STAGES, makeLift, stepLift } from './dredge/lifter.js';

export const dredges = [];
export { upload as uploadMarks };
const P = {}; // the instanced parts
let flow, dzRT;
const dzCam = new THREE.OrthographicCamera(-125, 125, 125, -125, 1, 900),
  dzMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
export function buildDredge() {
  initMarks();
  fields.forEach((f, i) => i < 2 && dredges.push(makeDredge(i)));
  const n = dredges.length;
  if (!n) return;
  for (const d of dredges) history(d, 1500);
  P.hull = many(G.hullGeo(), n);
  P.detail = many(G.detailGeo(), n);
  P.belts = many(G.beltGeo(), n);
  P.frame = many(G.frameGeo(), n * 4);
  P.crawler = many(G.crawlerGeo(), n * 8);
  P.wheel = many(G.wheelGeo(0), n * 8 * G.CR.wheels);
  P.sprocket = many(G.wheelGeo(1), n * 16);
  P.shoe = many(G.shoeGeo(), n * 8 * G.SHOES);
  P.drum = many(G.drumGeo(), n * G.DRUMS);
  P.hood = many(G.hoodGeo(), n * G.DRUMS);
  P.arm = many(G.linkGeo('arm'), n * G.DRUMS);
  P.feed = many(G.linkGeo('belt'), n * G.DRUMS);
  P.ram = many(G.linkGeo('ram'), n * G.DRUMS * 2);
  P.fan = many(G.fanGeo(2.8, 7, COL.steel), n * G.FANS.length);
  P.heap = many(G.heapGeo(), n * G.BINS.length);
  P.lift = many(G.liftGeo(), n);
  P.rotor = many(G.fanGeo(G.LIFT.r, 9, COL.dark), n * 6);
  P.cable = many(G.linkGeo('cable'), n * 4);
  P.clamp = many(G.clampGeo(), n * 4);
  // falling sand: at the three chutes, the four drums and off the tracks
  const fg = new THREE.PlaneGeometry(1, 1, 10, 14);
  fg.translate(0, -0.5, 0);
  flow = many(fg, n * 7, flowMat, yard);
  flow.renderOrder = 9;
  for (const d of dredges) {
    d.s = [];
    const add = (x, z, r, b, t, m = 'You hit the dredge') => {
      const o = { x: 0, z: 0, r, y: 0, m, L: [x, z, b, t] };
      d.s.push(o);
      solids.push(o);
    };
    for (let i = 0; i < 6; i++) for (const x of [-18, 0, 18]) add(x, -31 + i * 15, 10.5, 8, i == 5 ? 29 : 27);
    for (const z of [-14, 0]) add(16, z, 8, 20, 37);
    for (const [x, z] of G.FRAMES) for (const t of [-7, 7]) add(x, z + t, 9.5, -3, 10);
    for (const x of [-20, -7, 7, 20]) add(x, -55, 7.5, -4, 11);
    add(0, 47, 6, 28, 37);
    d.ls = Array.from({ length: 7 }, (_, i) => {
      const o = { x: 0, z: 0, r: i ? 13 : 14, y: -1e4, b: 0, m: 'You hit the lift frame', i };
      solids.push(o);
      return o;
    });
  }
  const t = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType);
  dzRT = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: t, depthBuffer: true });
  U.uDz.value = t;
}
const flowMat = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aI;varying vec3 vW;varying vec2 q;varying vec4 vI;void main(){vI=aI;q=vec2(position.x+.5,-position.y);vec3 p=position;p.x*=1.+.5*q.y;p.z+=.5*q.y*q.y*(1.-aI.z)+.25*(.25-p.x*p.x);vec4 w=instanceMatrix*vec4(p,1.);w.xz+=vec2(${WIND.x.toFixed(3)},${WIND.z.toFixed(3)})*q.y*q.y*2.2;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  // aI: amount, seed, curtain (1) or stream (0), length in metres
  fragmentShader:
    COMMON +
    `varying vec3 vW;varying vec2 q;varying vec4 vI;void main(){float y=q.y*vI.w,t=uTime;vec2 u=vec2(q.x*5.+vI.y*7.,y*.16-t*1.1*(1.+q.y));float a=texture2D(uNoise,u*vec2(.09,.11)).r*.6+texture2D(uNoise,u*vec2(.31,.2)).g*.6;
 float e=smoothstep(0.,.2+.2*q.y,q.x)*smoothstep(1.,.8-.2*q.y,q.x);float al=smoothstep(.72-.42*vI.x,.92-.3*vI.x,a)*e*(1.-.45*q.y)*smoothstep(0.,.03,q.y)*min(vI.x*2.,1.);if(al<.01)discard;
 float lit=stormSh(vW)*dzSh(vW,.003);vec3 c=mix(vec3(.50,.35,.23),vec3(.62,.47,.33),a)*(uSunE*lit*.42+amb(vec3(0.,1.,0.))*2.2)/3.14;gl_FragColor=vec4(fogIt(c,vW),al*.95);}`,
});
const m0 = new THREE.Matrix4(),
  m1 = new THREE.Matrix4(),
  m2 = new THREE.Matrix4(),
  e0 = new THREE.Euler(0, 0, 0, 'YXZ'),
  q0 = new THREE.Quaternion(),
  s1 = V3(1, 1, 1),
  Zed = V3(0, 0, 1),
  a0 = V3(),
  b0 = V3();
const pose = (m, x, y, z, rx, ry, rz) => m.compose(a0.set(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), s1);
/* Stretches a unit part from a to b */
const link = (o, i, a, b, I) => {
  const d = b.clone().sub(a),
    l = max(d.length(), 0.01);
  m2.compose(
    a.clone().add(b).multiplyScalar(0.5),
    q0.setFromUnitVectors(Zed, d.divideScalar(l)),
    V3(1, 1, l),
  );
  if (abs(d.y) < 0.97 && o != P.cable) {
    // keep the part upright: turn it only about its side axis
    const yaw = Math.atan2(-d.x, -d.z),
      up = Math.asin(d.y);
    m2.compose(a.clone().add(b).multiplyScalar(0.5), q0.setFromEuler(e0.set(up, yaw, 0)), V3(1, 1, l));
  }
  o.setMatrixAt(i, m2);
  o.setInfo(i, ...I);
};
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const sand = (x, y, z, vx, vy, vz, l, size) => {
  const n = state.sandNext++ % CN;
  cP.set([x, y, z], n * 3);
  cV[n] = [vx, vy, vz, l, l, size];
};
export let nearest = null,
  nearD = 1e9;
export function dredgeTick(dt) {
  nearest = null;
  nearD = 1e9;
  dredges.forEach((d, i) => {
    if (dt && state.playing) {
      if (d.wants == 2 && !d.lifter) {
        d.lifter = makeLift(d);
        d.wants = 3;
        if (hypot(wrap(S.p.x - d.x), wrap(S.p.z - d.z)) < 4000)
          say('A lift frame is on its way to the dredge');
      }
      if (d.lifter) stepLift(d, dt);
      stepDredge(d, dt);
    }
    draw(d, i, dt);
  });
  if (!P.hull) return;
  for (const k in P) P[k].flush();
  flow.flush();
  const w = windAt(S.p.x, S.p.z, 0) * (1 + 3 * ST.i);
  if (dt && state.playing) weather(dt, min(w, 3));
  upload(dt || 0.3);
  const d = nearest;
  if (d && !d.seen && d.st != 'gone' && state.playing && !S.dead && nearD < 1100) {
    d.seen = true;
    say('Fulgur dredge. Y: stop or start it. O: call the lift frame');
  }
}
function draw(d, i, dt) {
  const cx = cam.position.x,
    cz = cam.position.z,
    X = cx + wrap(d.x - cx),
    Z = cz + wrap(d.z - cz),
    D = hypot(X - cx, Z - cz, d.y - cam.position.y),
    L = d.lifter,
    close = D < 2600,
    lamps = d.pow * lerp(1, 0.25, ss(0, 0.25, U.uDay.value.y)),
    I = [0, lamps, d.warn, d.heat];
  if (D < nearD) {
    nearD = D;
    nearest = d;
  }
  d.vx = X;
  d.vz = Z;
  // the hull shakes a little while it digs
  const sh = calm ? 0 : (0.012 + 0.03 * d.warn) * d.drum * d.feed,
    T = U.uTime.value,
    y = d.y + d.air + sh * sin(T * 31),
    sw = L ? L.sw : 0;
  pose(
    m0,
    X,
    y,
    Z,
    d.pi * (1 - clamp(d.air / 6)) + sw + sh * 0.02 * sin(T * 23),
    d.yaw,
    d.ro * (1 - clamp(d.air / 6)) + sw * 0.6,
  );
  P.hull.setMatrixAt(i, m0);
  P.hull.setInfo(i, ...I);
  P.detail.setMatrixAt(i, D < 1100 ? m0 : HIDE);
  P.detail.setInfo(i, ...I);
  P.belts.setMatrixAt(i, m0);
  P.belts.setInfo(i, d.ba, d.waste, 0, 0);
  G.FANS.forEach(([x, yy, z], k) => {
    P.fan.setMatrixAt(i * 4 + k, pose(m1, x, yy, z, 0, d.fa * (k % 2 ? 2.6 : -2.4) + k, 0).premultiply(m0));
    P.fan.setInfo(i * 4 + k, ...I);
  });
  G.BINS.forEach(([x, z], k) => {
    const f = clamp((d.store / FULL) * 4 - k);
    pose(m1, x, 23.7 + 3.1 * f, z, 0, k * PI, 0).scale(V3(1, 0.25 + 0.75 * f, 1));
    P.heap.setMatrixAt(i * 4 + k, f > 0.02 ? m1.premultiply(m0) : HIDE);
  });
  // supports: they stay on the ground while the hull moves above them, and hang down when it is lifted
  const cy = cos(d.yaw),
    sy = sin(d.yaw);
  G.FRAMES.forEach(([x, z], k) => {
    const f = d.fr[k],
      c = i * 4 + k,
      hang = ss(0, 1.6, d.air),
      wx = X + cy * x + sy * z,
      wz = Z - sy * x + cy * z,
      hy = a0.set(x, 0, z).applyMatrix4(m0).y,
      fy = lerp(f.y, hy - 0.75, hang);
    pose(m1, wx, fy, wz, f.a * (1 - hang), d.yaw, f.b * (1 - hang));
    P.frame.setMatrixAt(c, m1);
    P.frame.setInfo(c, ...I);
    for (const q of [0, 1]) {
      const n = c * 2 + q,
        s = q ? 1 : -1,
        side = x + s * G.CR.gap;
      // the outer track moves farther in a turn
      f.s[q] += (d.air > 0.05 ? 0 : d.v + d.w * side) * dt * (state.playing ? 1 : 0);
      const mc = pose(new THREE.Matrix4(), s * G.CR.gap, -0.25 * hang, 0, 0, 0, 0).premultiply(m1);
      P.crawler.setMatrixAt(n, mc);
      P.crawler.setInfo(n, ...I);
      if (!close) continue;
      const W = G.CR.wheels,
        h = G.CR.len / 2 - G.CR.r;
      for (let w = 0; w < W; w++) {
        const b = 0.13 * sin(f.s[q] * 0.9 + w * 2.1 + n) * (1 - hang);
        P.wheel.setMatrixAt(
          n * W + w,
          pose(m2, 0, 1.75 + b, lerp(-h + 1.9, h - 1.9, w / (W - 1)), f.s[q] / 1.28, 0, 0).premultiply(mc),
        );
        P.wheel.setInfo(n * W + w, ...I);
      }
      for (const e of [0, 1]) {
        P.sprocket.setMatrixAt(
          n * 2 + e,
          pose(m2, 0, G.CR.r + 0.35, e ? h : -h, f.s[q] / 2.5, 0, 0).premultiply(mc),
        );
        P.sprocket.setInfo(n * 2 + e, ...I);
      }
      const Y = G.SHOES;
      for (let w = 0; w < Y; w++) {
        // the lower run lies still on the ground, so its shoes move back relative to the machine
        const [pz, py, a] = G.onLoop((w / Y) * G.LOOP + f.s[q]);
        P.shoe.setMatrixAt(n * Y + w, pose(m2, 0, py + 0.1, pz, a, 0, 0).premultiply(mc));
        P.shoe.setInfo(n * Y + w, ...I);
      }
    }
  });
  const nW = 8 * G.CR.wheels,
    nS = 8 * G.SHOES;
  if (!close && d.shown !== false) {
    for (let k = 0; k < nW; k++) P.wheel.setMatrixAt(i * nW + k, HIDE);
    for (let k = 0; k < nS; k++) P.shoe.setMatrixAt(i * nS + k, HIDE);
    for (let k = 0; k < 16; k++) P.sprocket.setMatrixAt(i * 16 + k, HIDE);
  }
  d.shown = close;
  // intake: four drums, each at the height of its own ground
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * G.DRUM.w * 1.01,
      n = i * 4 + k,
      up = (1 - d.intake) * 8.6,
      wx = X + cy * x + sy * G.DRUM.z,
      wz = Z - sy * x + cy * G.DRUM.z,
      hy = a0.set(x, 0, G.DRUM.z).applyMatrix4(m0).y,
      gy = lerp(d.seg[k].y, hy, clamp(d.air)),
      jit = calm ? 0 : 0.07 * d.feed * sin(T * (17 + k * 2.3) + k),
      yy = gy + 1.5 + up + jit + d.air * 0;
    d.seg[k].h = yy;
    const mh = pose(new THREE.Matrix4(), wx, yy, wz, 0.06 * jit, d.yaw, 0);
    P.hood.setMatrixAt(n, mh);
    P.hood.setInfo(n, ...I);
    P.drum.setMatrixAt(n, pose(m2, 0, 0, 0, -d.da * 1.6 + k * 0.7, 0, 0).premultiply(mh));
    P.drum.setInfo(n, ...I);
    const at = (lx, ly, lz) => V3(lx, ly, lz).applyMatrix4(m0),
      hx = [-22, -8, 8, 22][k];
    link(P.arm, n, V3(0, 1.6, 4.4).applyMatrix4(mh), at(hx, 13.6, -39.5), I);
    link(P.feed, n, V3(0, -1.4, 4.6).applyMatrix4(mh), at(hx * 0.8, 15.6, -36), [-d.ba, d.feed, 0, 0]);
    for (const s of [0, 1])
      link(
        P.ram,
        n * 2 + s,
        at(hx + (s ? 3 : -3), 18.6, -38.6),
        V3(s ? 3 : -3, 3.6, 1.4).applyMatrix4(mh),
        I,
      );
  }
  // falling sand
  const fl = (k, m, w, h, amount, c) => {
    if (amount < 0.02 || D > 3000) return flow.setMatrixAt(i * 7 + k, HIDE);
    flow.setMatrixAt(i * 7 + k, m.scale(V3(w, h, c ? 1.5 : 3)));
    flow.setInfo(i * 7 + k, amount, k + i * 0.37, c, h);
  };
  G.CHUTES.forEach(([x, yy, z, w], k) => {
    a0.set(x, yy, z).applyMatrix4(m0);
    const p = a0.clone(),
      h = max(1, p.y - hAt(p.x, p.z));
    fl(k, pose(m1, p.x, p.y, p.z, 0, d.yaw, 0), w, h, d.waste * clamp(1 - d.air), 0);
  });
  for (let k = 0; k < 4; k++)
    fl(
      3 + k,
      pose(m1, 0, 3.4, 4.6, 0, 0, 0).premultiply(P.hood.getMatrixAt(i * 4 + k, m2) || m2),
      9,
      5.2,
      d.feed * 0.8,
      1,
    );
  if (L) lift(d, i, L, X, Z, m0);
  else {
    P.lift.setMatrixAt(i, HIDE);
    for (let k = 0; k < 6; k++) P.rotor.setMatrixAt(i * 6 + k, HIDE);
    for (let k = 0; k < 4; k++) (P.cable.setMatrixAt(i * 4 + k, HIDE), P.clamp.setMatrixAt(i * 4 + k, HIDE));
    for (const o of d.ls) o.y = -1e4;
  }
  for (const o of d.s) {
    const [lx, lz, b, t] = o.L;
    o.x = d.x + cy * lx + sy * lz;
    o.z = d.z - sy * lx + cy * lz;
    o.b = y + b;
    o.y = y + t;
  }
  U.uGlow.value[i]?.set(
    d.x,
    d.z,
    0,
    state.sea
      ? 0
      : (d.st == 'gone' ? 0 : 0.55) *
          lamps *
          lamps *
          (1 - ss(-0.05, 0.12, U.uDay.value.y)) *
          clamp(1 - d.air / 60),
  );
  if (dt && D < 3200) dust(d, X, Z, y, dt, L);
}
function lift(d, i, L, X, Z, hull) {
  const cx = cam.position.x,
    cz = cam.position.z,
    lx = cx + wrap(L.x - cx),
    lz = cz + wrap(L.z - cz),
    m = pose(
      new THREE.Matrix4(),
      lx,
      L.y,
      lz,
      clamp(L.q == 0 ? -0.1 * (1 - L.t / 46) : -L.v * 0.006, -0.12, 0.1),
      L.yaw,
      0.012 * sin(U.uTime.value * 0.7),
    );
  const I = [0, 1, 0.6, 0.6 + 0.4 * L.ten];
  P.lift.setMatrixAt(i, m);
  P.lift.setInfo(i, ...I);
  G.ROTORS.forEach(([x, y, z], k) => {
    P.rotor.setMatrixAt(i * 6 + k, pose(m1, x, y + 0.6, z, 0, L.ra * (k % 2 ? 1 : -1) + k, 0).premultiply(m));
    P.rotor.setInfo(i * 6 + k, ...I);
  });
  G.LUGS.forEach(([x, z], k) => {
    const a = V3(x, -2.6, z - 7).applyMatrix4(m),
      t = V3(x, G.LUGY + 1, z).applyMatrix4(hull),
      free = a.clone().setY(a.y - 2 - 32 * L.n),
      j = L.q < 2 ? 0 : L.q < 7 ? (L.q == 2 ? ss(0, 5, L.t) : 1) : 1 - ss(0, 3, L.t),
      b = free.lerp(t, j);
    if (L.q < 3 || L.q > 6) b.x += sin(U.uTime.value * 0.8 + k) * 0.5 * L.n * (1 - j);
    link(P.cable, i * 4 + k, a, b, I);
    P.clamp.setMatrixAt(i * 4 + k, pose(m1, b.x, b.y - 0.4, b.z, 0, d.yaw, 0));
    P.clamp.setInfo(i * 4 + k, ...I);
  });
  for (const o of d.ls) {
    const [x, , z] = o.i ? G.ROTORS[o.i - 1] : [0, 0, 0],
      c = cos(L.yaw),
      s = sin(L.yaw);
    o.x = L.x + c * x + s * z;
    o.z = L.z - s * x + c * z;
    o.b = L.y - 6;
    o.y = L.y + 7;
  }
}
/* Dust from the drums, tracks and chutes; exhaust; and the wash of the lift frame */
function dust(d, X, Z, y, dt, L) {
  const w = windAt(d.x, d.z, 10) * (1 + ST.near),
    at = (lx, lz) => [X + cos(d.yaw) * lx + sin(d.yaw) * lz, Z - sin(d.yaw) * lx + cos(d.yaw) * lz],
    r = Math.random,
    emit = (k, rate, f) => {
      d['e' + k] = (d['e' + k] || 0) + rate * dt;
      while (d['e' + k] > 1) {
        d['e' + k]--;
        f();
      }
    };
  if (d.st == 'gone') return;
  if (d.air < 0.5) {
    emit('a', 26 * d.feed, () => {
      const [x, z] = at((r() - 0.5) * 54, -60 + r() * 7);
      sand(
        x,
        d.y + 1.5,
        z,
        WIND.x * 5 * w + (r() - 0.5) * 5,
        2 + r() * 4,
        WIND.z * 5 * w + (r() - 0.5) * 5,
        4 + r() * 3,
        9 + r() * 9,
      );
    });
    emit('b', 15 * d.waste, () => {
      const [cx, , cz] = G.CHUTES[floor(r() * 3)],
        [x, z] = at(cx + (r() - 0.5) * 4, cz + 2);
      sand(
        x,
        d.y + 2,
        z,
        WIND.x * 5 * w + (r() - 0.5) * 6,
        2.5 + r() * 3,
        WIND.z * 5 * w + (r() - 0.5) * 6,
        5 + r() * 3,
        9 + r() * 9,
      );
    });
    emit('c', 9 * clamp(d.v), () => {
      const [fx, fz] = G.FRAMES[floor(r() * 4)],
        [x, z] = at(fx + (r() - 0.5) * 18, fz + 13);
      sand(x, d.y + 0.8, z, WIND.x * 4 * w, 1 + r() * 1.5, WIND.z * 4 * w, 3 + r() * 2, 5 + r() * 5);
    });
  }
  emit('d', 5 * d.wash * (1 + d.warn), () => {
    const [sx, sz] = G.STACKS[floor(r() * 3)],
      [x, z] = at(sx, sz);
    sand(x, y + 36, z, WIND.x * 8 * w, 4 + r() * 3, WIND.z * 8 * w, 5 + r() * 2, 4 + r() * 3);
  });
  if (L) {
    const h = L.y - hAt(d.x, d.z),
      k = ss(170, 45, h) * (0.4 + 0.6 * L.ten);
    emit('l', 95 * k, () => {
      const a = r() * 6.283,
        R = 26 + r() * 34,
        x = cam.position.x + wrap(L.x - cam.position.x) + cos(a) * R,
        z = cam.position.z + wrap(L.z - cam.position.z) + sin(a) * R,
        v = 11 + r() * 13;
      sand(
        x,
        hAt(x, z) + 1.5,
        z,
        cos(a) * v + WIND.x * 3,
        1.4 + r() * 3.5,
        sin(a) * v + WIND.z * 3,
        4.5 + r() * 3,
        11 + r() * 13,
      );
    });
  }
}
/* Draws the nearest dredge from the sun: its shadow falls on itself, on the sand and on the lift frame's load */
const dv = V3();
export function dredgeShadow(scene) {
  const d = nearest;
  U.uDzOn.value = 0;
  if (!d || state.sea || nearD > 6000 || !dzRT) return;
  const s = U.uSun.value,
    up = d.air / 2 + (d.lifter ? 26 : 0);
  dv.set(d.vx, d.y + 12 + up, d.vz);
  dzCam.position.copy(dv).addScaledVector(s, 450);
  dzCam.up.set(0, abs(s.y) > 0.98 ? 0 : 1, abs(s.y) > 0.98 ? 1 : 0);
  dzCam.lookAt(dv);
  dzCam.updateMatrixWorld();
  U.uDzM.value.multiplyMatrices(dzCam.projectionMatrix, dzCam.matrixWorldInverse);
  const v = flow.visible;
  flow.visible = false;
  yard.overrideMaterial = dzMat;
  R.setRenderTarget(dzRT);
  R.clear();
  R.render(yard, dzCam);
  yard.overrideMaterial = null;
  flow.visible = v;
  U.uDzOn.value = 1;
}
export const orderNear = () => say(nearest && nearD < 3000 ? order(nearest) : 'No dredge is near');
export const liftNear = () => say(nearest && nearD < 6000 ? callLift(nearest) : 'No dredge is near');
/* Survey display: the state of the machine and of the ground ahead of it */
export function surveyHud(g, w, h) {
  const d = nearest;
  if (!d || state.sea || nearD > 1500 || w < 760) return;
  const x = 24,
    y = max(190, h * 0.3),
    [ax, az] = local(d, 0, -75),
    left = oreAt(ax, az) * (1 - taken(d.i, ax, az));
  let rest = 0;
  d.rest = d.rest ?? { t: 0, v: 0 };
  if ((d.rest.t -= 1) < 0) {
    d.rest.t = 240;
    for (let i = 0; i < 400; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 400) * 400,
        px = d.f.x + cos(a) * r,
        pz = d.f.z + sin(a) * r;
      rest += oreAt(px, pz) * (1 - taken(d.i, px, pz));
    }
    d.rest.v = (rest / 400) * PI * 160000 * CUT * 0.09;
  }
  g.save();
  g.shadowBlur = 0;
  g.globalAlpha = ss(1500, 1200, nearD) * 0.92;
  g.fillStyle = '#17120fe0';
  g.beginPath();
  g.roundRect(x, y, 254, 196, 5);
  g.fill();
  g.textAlign = 'left';
  g.fillStyle = '#fff6ea';
  g.font = '600 15px "Saira Semi Condensed",sans-serif';
  g.fillText('Dredge ' + (d.i + 1), x + 14, y + 20);
  g.textAlign = 'right';
  g.fillStyle = d.st == 'overload' ? '#ff9b7a' : '#ffcf8f';
  g.fillText(d.lifter && d.lifter.q < 8 ? STAGES[d.lifter.q] : NAMES[d.st], x + 240, y + 20);
  const rows = [
    ['Glass in the sand', Math.round(left * 34) + ' kg/t', left],
    ['Depth of deposit', (0.4 + left * CUT * 1.6).toFixed(1) + ' m', left],
    ['Load', Math.round(d.load * 100) + ' %', d.load],
    ['Output', d.rate.toFixed(1) + ' t/s', d.rate / 6],
    ['Bins', Math.round(d.store) + ' of ' + FULL + ' t', d.store / FULL],
    ['Left in this field', Math.round(d.rest.v / 100) / 10 + ' kt', null],
  ];
  g.font = '500 13px "Saira Semi Condensed",sans-serif';
  rows.forEach(([n, v, k], i) => {
    const Y = y + 46 + i * 25;
    g.fillStyle = '#e8dccd';
    g.textAlign = 'left';
    g.fillText(n, x + 14, Y);
    g.textAlign = 'right';
    g.fillStyle = '#fff6ea';
    g.fillText(v, x + 240, Y);
    if (k === null) return;
    g.fillStyle = '#ffffff2b';
    g.fillRect(x + 14, Y + 10, 226, 2.5);
    g.fillStyle = k > 0.93 && n == 'Load' ? '#ff9b7a' : '#e2a24a';
    g.fillRect(x + 14, Y + 10, 226 * clamp(k), 2.5);
  });
  g.restore();
}
export function placesHud(g, w, h, pr) {
  const D0 = strip(),
    L = [];
  if (Q.ctol || state.sea) L.push({ x: D0.x, y: D0.y + 30, z: D0.z, n: D0.n, m: 900 });
  if (state.sea) {
    const u = bigU(S.p.x, S.p.z);
    if (u > 0 && u < 9000)
      L.push({
        x: S.p.x - u,
        y: bigA(S.p.z) + 40,
        z: S.p.z,
        n: 'Great wave, ' + Math.round(u / BIG.v) + ' s away',
        m: 250,
        w: 1,
      });
  } else L.push({ x: city.x, y: city.y + 345, z: city.z, n: 'Meridane', m: 900 });
  let b = null,
    bd = 1e9;
  for (const d of dredges) {
    const D = hypot(wrap(d.x - S.p.x), wrap(d.z - S.p.z));
    if (D < bd && d.st != 'gone') {
      bd = D;
      b = d;
    }
  }
  if (b && !state.sea) L.push({ x: b.x, y: b.y + b.air + 75, z: b.z, n: 'Dredge', m: 500 });
  for (const p of L) {
    const x = S.p.x + wrap(p.x - S.p.x),
      z = S.p.z + wrap(p.z - S.p.z),
      D = hypot(x - S.p.x, z - S.p.z);
    if (D < p.m) continue;
    const q = pr(V3(x, p.y, z)),
      e = 46;
    let X = q.f ? q.x : w - q.x,
      off = !q.f || X < e || X > w - e;
    if (!q.f) X = X < w / 2 ? e : w - e;
    X = clamp(X, e, w - e);
    const y = clamp(q.f ? q.y : h * 0.52, 100, h - 150);
    g.fillStyle = g.strokeStyle = p.w ? '#ff9b7a' : '#ffcf8f';
    g.beginPath();
    g.rect(X - 5, y - 5, 10, 10);
    off ? g.fill() : g.stroke();
    g.textAlign = X > w - 120 ? 'right' : X < 120 ? 'left' : 'center';
    g.fillText(p.n + '  ' + (D / 1000).toFixed(1) + ' km', X, y - 18);
  }
  g.fillStyle = g.strokeStyle = '#fff6ea';
  g.textAlign = 'center';
  surveyHud(g, w, h);
}
