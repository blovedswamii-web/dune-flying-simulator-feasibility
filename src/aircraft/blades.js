/* The Sirocco's wings: four jointed blades on each side. A steel arm carries each blade; the elbow bends with the load.
   Each blade beats, sweeps, turns about its length and bends. The mix depends on what the aircraft does. */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, lerp, max, min, sin, ss } from '../core/util.js';
import { S } from '../core/state.js';
import { add, mDark, mSteel, mat } from './parts.js';
import { body2 } from './sirocco.js';

const LEN = 9.6,
  ELBOW = 2.3,
  GHOST = 9, // copies across the shutter time: motion blur
  ROOT = [-1.6, -1.0, -0.4, 0.2], // along the body: a tight row
  RX = 1.42,
  SPAN = [0.96, 1, 1, 0.94],
  HIGH = [0.98, 0.9, 0.98, 0.9];
function bladeGeo(side) {
  // a rotor blade: thin aerofoil, twisted, swept tip with a notch in the trailing edge
  const pos = [],
    col = [],
    ix = [],
    n = 34,
    m = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = ELBOW - 0.1 + t * (LEN - ELBOW + 0.1),
      ch = lerp(0.24, 0.44, ss(0, 0.12, t)) * (1 - 0.3 * t) * (1 - 0.6 * ss(0.93, 1, t)),
      z0 = 0.5 * max(0, t - 0.8) ** 1.5 * 4,
      tw = lerp(0.2, -0.05, t),
      th = lerp(0.2, 0.06, t);
    const c = abs(((t * 9) % 1) - 0.5) > 0.45 ? [0.1, 0.105, 0.11] : [0.022, 0.024, 0.026];
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 2 * PI,
        u = (1 - cos(a)) / 2,
        y = sin(a) * th * ch * 1.5 * (1 - u) ** 0.6,
        z = (u - 0.3) * ch;
      pos.push(side * x, y * cos(tw) - z * sin(tw), z0 + z * cos(tw) + y * sin(tw));
      // worn steel on the leading edge, an oxide-red band near the tip
      col.push(...(u < 0.1 ? [0.2, 0.2, 0.195] : t > 0.9 && t < 0.94 ? [0.17, 0.035, 0.018] : c));
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m);
      side > 0 ? ix.push(a, b, a + m, b, b + m, a + m) : ix.push(a, a + m, b, b, a + m, b + m);
    }
  // grip: sleeve, collar and bearing
  const part = (g, c) => {
    const o = pos.length / 3,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      col.push(...c);
    }
    for (const k of g.index.array) ix.push(k + o);
  };
  const cyl = (r, l, x, c) => {
    const g = new THREE.CylinderGeometry(r, r, l, 16);
    g.rotateZ(PI / 2);
    g.translate(side * x, 0, 0);
    part(g, c);
  };
  // inner arm: two steel rods with cross braces, from the hub bearing to the elbow
  const S1 = [0.17, 0.175, 0.18],
    rod = (a, b, r, c) => {
      const d = b.clone().sub(a),
        g = new THREE.CylinderGeometry(r, r, d.length(), 8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
      g.translate(...a.clone().add(b).multiplyScalar(0.5));
      part(g, c);
    };
  for (const z of [-0.13, 0.13]) rod(V3(side * 0.2, 0, z), V3(side * ELBOW, 0, z * 0.8), 0.045, S1);
  for (let k = 0; k < 5; k++)
    rod(
      V3(side * (0.4 + k * 0.36), 0, k % 2 ? 0.13 : -0.13),
      V3(side * (0.76 + k * 0.36), 0, k % 2 ? -0.13 : 0.13),
      0.024,
      [0.1, 0.1, 0.105],
    );
  rod(V3(side * 0.5, 0.13, 0), V3(side * (ELBOW - 0.35), 0.13, 0), 0.05, [0.06, 0.063, 0.068]); // actuator that drives the elbow
  rod(V3(side * (ELBOW - 0.4), 0.13, 0), V3(side * (ELBOW + 0.1), 0.1, 0), 0.025, [0.35, 0.35, 0.34]);
  cyl(0.14, 0.16, 0.3, S1);
  rod(V3(side * ELBOW, 0, -0.24), V3(side * ELBOW, 0, 0.24), 0.105, [0.2, 0.15, 0.09]); // elbow bearing
  for (const z of [-0.25, 0.25]) rod(V3(side * ELBOW, 0, z - 0.03), V3(side * ELBOW, 0, z + 0.03), 0.14, S1);
  const g = new THREE.BoxGeometry(0.6, 0.09, 0.3);
  g.translate(side * (ELBOW + 0.32), 0, 0);
  part(g, [0.07, 0.072, 0.075]);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(ix);
  out.computeVertexNormals();
  return out;
}
const bladeMat = (ghost) => {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.6,
    side: THREE.DoubleSide,
    transparent: ghost,
    depthWrite: !ghost,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = ('attribute float aBend;\n' + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\nfloat bx=max(0.,abs(position.x)-${ELBOW.toFixed(1)})/${(LEN - ELBOW).toFixed(2)};transformed.y+=aBend*bx*(.65+.35*bx);`,
    );
  };
  return m;
};
export const blades = [-1, 1].map((side) => {
  const make = (n, ghost) => {
    const g = bladeGeo(side),
      b = new THREE.InstancedBufferAttribute(new Float32Array(n), 1),
      m = new THREE.InstancedMesh(g, bladeMat(ghost), n);
    g.setAttribute('aBend', b);
    m.frustumCulled = false;
    m.castShadow = !ghost;
    m.renderOrder = ghost ? 6 : 5;
    body2.add(m);
    return { m, b };
  };
  return { side, solid: make(4, false), ghost: make(4 * GHOST, true) };
});
// hub: a dark beam with a toothed ring at each root, and a ram from the hull to each grip
const mBlk = mat(0x17191c, 0.42, 0.75),
  rams = [],
  rings = [];
for (const q of [-1, 1]) {
  // gearbox: an open steel rail with a drive shaft, and a housing at each end
  add(body2, new THREE.BoxGeometry(0.3, 0.16, 2.5), mBlk, q * (RX - 0.3), 0.72, -0.7);
  for (const z of [-2.0, 0.6])
    add(body2, new THREE.BoxGeometry(0.5, 0.46, 0.34), mBlk, q * (RX - 0.24), 0.82, z);
  const sh = add(
    body2,
    new THREE.CylinderGeometry(0.065, 0.065, 2.4, 12),
    mSteel,
    q * (RX - 0.16),
    0.94,
    -0.7,
  );
  sh.rotation.x = PI / 2;
  ROOT.forEach((z, i) => {
    const g = new THREE.Group();
    g.position.set(q * RX, HIGH[i], z);
    body2.add(g);
    const r = new THREE.TorusGeometry(0.23, 0.05, 8, 28);
    r.rotateY(PI / 2);
    add(g, r, mSteel);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 2 * PI;
      add(g, new THREE.BoxGeometry(0.1, 0.06, 0.06), mSteel, 0, sin(a) * 0.29, cos(a) * 0.29);
    }
    add(g, new THREE.SphereGeometry(0.17, 18, 14), mBlk);
    rings.push({ g, i, q });
    const cyl = (rad, m) => {
      const c = new THREE.CylinderGeometry(rad, rad, 1, 10);
      c.translate(0, 0.5, 0);
      return add(body2, c, m);
    };
    rams.push({ q, i, a: V3(q * 1.5, 0.2, z + 0.1), sl: cyl(0.06, mBlk), rod: cyl(0.032, mSteel) });
  });
}
/* Wing shape for each kind of flight: sweep of the four blades (back is positive), stroke, height, pitch */
// Small steps in phase (ph) make the four blades beat as one wave that runs from front to back
const HOVER = { sw: [-0.27, -0.09, 0.09, 0.27], A: 0.5, fa: 0.13, up: 0.1, al: 0.16, ph: 0.5 },
  CRUISE = { sw: [0.16, 0.27, 0.38, 0.49], A: 0.26, fa: 0.05, up: 0.07, al: 0.08, ph: 0.42 },
  BRAKE = { sw: [-0.72, -0.24, 0.24, 0.72], A: 0.32, fa: 0.08, up: 0.4, al: 0.95, ph: 0.25 },
  CLIMB = { sw: [-0.18, -0.06, 0.06, 0.18], A: 0.68, fa: 0.08, up: 0.06, al: 0.22, ph: 0 },
  GLIDE = { sw: [-0.3, -0.06, 0.18, 0.42], A: 0, fa: 0, up: 0.12, al: 0.07, ph: 0 },
  DIVE = { sw: [1.55, 1.57, 1.59, 1.61], A: 0, fa: 0, up: 0.12, al: 0, ph: 0 },
  PARK = { sw: [1.49, 1.52, 1.55, 1.58], A: 0, fa: 0, up: 0.13, al: 0.02, ph: 0 };
const cur = { sw: [...HOVER.sw], A: 0, fa: 0, up: 0, al: 0, ph: 0.5 },
  act = { br: 0, cl: 0 },
  M = new THREE.Matrix4(),
  R = new THREE.Matrix4(),
  X = new THREE.Matrix4(),
  tip = V3(),
  dir = V3(),
  UP = V3(0, 1, 0);
export const wingState = { cur, act };
function place(o, n, side, i, p, k) {
  // k = how the pilot's commands change this blade
  const f = side * (cur.up + k.up + cur.A * k.A * sin(p) + (S.tuck > 0.02 ? (1.5 - i) * 0.035 * S.tuck : 0)),
    s = -side * (cur.sw[i] + k.sw + cur.fa * cos(p)),
    a = cur.al + k.al + cur.A * 0.75 * cos(p - 0.3);
  M.makeRotationY(s)
    .multiply(R.makeRotationZ(f))
    .multiply(X.makeRotationX(clamp(a, -1.2, 1.3)));
  M.scale(dir.set(SPAN[i], 1, 1));
  M.setPosition(side * RX, HIGH[i], ROOT[i]);
  o.m.setMatrixAt(n, M);
  // the tip lags behind the root and lifts under load
  o.b.array[n] = -cur.A * k.A * 1.5 * sin(p - 0.75) * 0.9 + k.ld - (S.landed && S.eff < 0.1 ? 0.35 : 0);
}
export function poseBlades(dt) {
  const k = 1 - Math.exp(-dt * 7),
    V = S.ias,
    hv = clamp(S.hov);
  act.br = lerp(act.br, S.landed ? 0 : S.flare || 0, k);
  act.cl = lerp(act.cl, S.landed ? 0 : ss(2, 9, S.v.y) * ss(0.45, 0.7, S.eff), k);
  const w = [
    [HOVER, hv],
    [CRUISE, 1 - hv],
  ];
  const mix = (f) => {
    let v = f(w[0][0]) * w[0][1] + f(w[1][0]) * w[1][1];
    v = lerp(v, f(CLIMB), act.cl * 0.8);
    v = lerp(v, f(GLIDE), S.gld || 0);
    v = lerp(v, f(BRAKE), act.br);
    v = lerp(v, f(DIVE), S.tuck);
    return lerp(v, f(PARK), S.fold);
  };
  const g = 1 - Math.exp(-dt * 9);
  for (let i = 0; i < 4; i++)
    cur.sw[i] = lerp(
      cur.sw[i],
      mix((m) => m.sw[i]),
      g,
    );
  for (const n of ['A', 'fa', 'up', 'al', 'ph'])
    cur[n] = lerp(cur[n], mix((m) => m[n]) * (n == 'A' || n == 'fa' ? min(1, S.amp * 1.25) : 1), g);
  const span = 2 * PI * S.hz * clamp(dt, 0.008, 0.034) * 0.8,
    bl = ss(0.12, 0.6, span * cur.A),
    c = S.ctl,
    live = (1 - S.tuck) * (1 - S.fold),
    ld = clamp((S.g - 1) * 0.22, -0.3, 0.75) * live;
  for (const { side, solid, ghost } of blades) {
    // roll: one side beats harder. Yaw: one side reaches forward, the other back. Pitch: front and rear pairs differ
    const roll = clamp(side * c.z * 0.22, -0.4, 0.4) * live,
      yaw = clamp(side * c.y * 0.3, -0.34, 0.34) * live * (0.35 + 0.65 * hv),
      bank = clamp(side * S.bankC * 0.22, -0.2, 0.2) * live * (1 - hv);
    ghost.m.visible = bl > 0.03;
    ghost.m.material.opacity = (0.2 * bl) / (1 + bl);
    for (let i = 0; i < 4; i++) {
      const fr = i < 2 ? 1 : -1,
        cmd = {
          A: 1 + roll,
          up: roll * 0.16 + fr * clamp(c.x * 0.1, -0.14, 0.14) * live,
          sw: yaw + bank,
          al: roll * 0.35 + fr * clamp(c.x * 0.2, -0.25, 0.25) * live,
          ld,
        },
        p = (S.phase || 0) - i * cur.ph;
      place(solid, i, side, i, p, cmd);
      if (ghost.m.visible)
        for (let j = 0; j < GHOST; j++)
          place(ghost, i * GHOST + j, side, i, p - (span * (j + 0.5)) / GHOST, cmd);
    }
    for (const o of [solid, ghost]) o.m.instanceMatrix.needsUpdate = o.b.needsUpdate = true;
  }
  for (const r of rings) r.g.rotation.x += dt * S.hz * 1.6 * (r.i % 2 ? -1 : 1) * min(1, S.amp * 2);
  for (const r of rams) {
    blades[r.q > 0 ? 1 : 0].solid.m.getMatrixAt(r.i, M);
    tip.set(r.q * 1.0, -0.04, 0).applyMatrix4(M);
    dir.copy(tip).sub(r.a);
    const l = dir.length();
    dir.divideScalar(l);
    r.sl.quaternion.setFromUnitVectors(UP, dir);
    r.rod.quaternion.copy(r.sl.quaternion);
    r.sl.position.copy(r.a);
    r.rod.position.copy(r.a);
    r.sl.scale.y = l * 0.58;
    r.rod.scale.y = l;
  }
  return V;
}
