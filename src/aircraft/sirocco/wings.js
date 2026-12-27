/* Six independent wings. Each root has three axes: a turntable (sweep), a trunnion (flap) and a sleeve (pitch).
   A crank on the gearbox drives each flap axis. The motion comes from the same numbers that the physics uses. */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, lerp, max, min, sin, ss } from '../../core/util.js';
import { S } from '../../core/state.js';
import { O, TU } from './tuning.js';
import { Kit, MT, rand } from './kit.js';

export const wings = new THREE.Group();
const LEN = 11.7,
  R0 = 1.75, // where the blade starts
  GHOST = 11, // copies across the shutter time: motion blur
  RX = 1.74,
  RY = 0.74,
  RZ = [-1.62, -0.2, 1.22],
  SPAN = [0.97, 1, 0.93];
/* Blade: broad near the root, narrow at the tip, thin skin over ribs and one strong spar */
function bladeGeo(side) {
  const pos = [],
    col = [],
    ix = [],
    n = 60,
    m = 16;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = R0 + t * (LEN - R0),
      ch =
        lerp(0.5, 1.28, ss(0, 0.17, t)) *
        (1 - 0.72 * max(0, (t - 0.12) / 0.88) ** 1.15) *
        (1 - 0.55 * ss(0.955, 1, t)),
      z0 = 0.62 * t * t, // the tip trails
      tw = lerp(0.16, -0.05, t),
      rib = abs(((t * 15) % 1) - 0.5) > 0.44 ? 1 : 0;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 2 * PI,
        u = (1 - cos(a)) / 2,
        spar = Math.exp(-(((u - 0.27) / 0.1) ** 2)),
        th = lerp(0.085, 0.022, t) * (1 - u) ** 0.5 + spar * lerp(0.075, 0.014, t) + rib * 0.008,
        y = Math.sign(sin(a)) * abs(sin(a)) ** 0.7 * th * 0.9,
        z = (u - 0.27) * ch;
      pos.push(side * x, y * cos(tw) - z * sin(tw), z0 + z * cos(tw) + y * sin(tw));
      const w = 0.8 + rand() * 0.4;
      col.push(
        ...(u < 0.05
          ? [0.2, 0.195, 0.18] // worn titanium leading edge
          : spar > 0.55
            ? [0.105, 0.105, 0.108]
            : rib
              ? [0.085, 0.085, 0.088]
              : t > 0.93
                ? [0.13, 0.128, 0.12]
                : [0.034 * w, 0.035 * w, 0.038 * w]),
      );
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m);
      side > 0 ? ix.push(a, b, a + m, b, b + m, a + m) : ix.push(a, a + m, b, b, a + m, b + m);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const bladeMat = (ghost) => {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.25,
    side: THREE.DoubleSide,
    transparent: ghost,
    depthWrite: !ghost,
  });
  // the blade bends and twists more toward the tip
  m.onBeforeCompile = (s) => {
    s.vertexShader = ('attribute vec2 aBend;\n' + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\nfloat bx=max(0.,abs(position.x)-${R0.toFixed(2)})/${(LEN - R0).toFixed(2)};transformed.y+=aBend.x*bx*bx*(1.35-.35*bx)-aBend.y*bx*position.z;`,
    );
  };
  return m;
};
export const blades = [-1, 1].map((side) => {
  const make = (n, ghost) => {
    const g = bladeGeo(side),
      b = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2),
      m = new THREE.InstancedMesh(g, bladeMat(ghost), n);
    g.setAttribute('aBend', b);
    m.frustumCulled = false;
    m.castShadow = !ghost;
    m.renderOrder = ghost ? 6 : 5;
    wings.add(m);
    return { m, b };
  };
  return { side, solid: make(3, false), ghost: make(3 * GHOST, true) };
});

/* Root assemblies */
const cyl = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
const fix = new Kit();
const roots = O.w.map(({ s, k }, i) => {
  const rz = RZ[k],
    base = V3(s * RX, RY, rz),
    sweep = new THREE.Group(),
    flap = new THREE.Group(),
    pitch = new THREE.Group(),
    crank = new THREE.Group();
  // turntable, bolted to two brackets
  fix.add(cyl(0.46, 0.12, 30), MT.ti, base.x, RY - 0.4, rz);
  fix.add(cyl(0.38, 0.2, 24), MT.dark, base.x, RY - 0.52, rz);
  for (let j = 0; j < 12; j++)
    fix.add(
      cyl(0.028, 0.05, 6),
      MT.steel,
      base.x + cos((j * PI) / 6) * 0.41,
      RY - 0.33,
      rz + sin((j * PI) / 6) * 0.41,
    );
  for (const z of [-0.3, 0.3])
    fix.bar(
      V3(s * 1.15, RY - 0.75, rz + z),
      V3(s * (RX + 0.3), RY - 0.48, rz + z),
      V3(0, 1, 0),
      0.12,
      0.16,
      MT.ti,
    );
  // gearbox housing with a bronze ring, on the shoulder
  const c0 = V3(s * 1.12, RY + 0.36, rz);
  fix.rod(c0.clone().add(V3(0, 0, -0.3)), c0.clone().add(V3(0, 0, -0.16)), 0.33, MT.dark, 0.36, 24);
  fix.rod(c0.clone().add(V3(0, 0, -0.18)), c0.clone().add(V3(0, 0, -0.13)), 0.37, MT.brz, 0.37, 24);
  const a = new Kit(),
    b = new Kit(),
    c = new Kit(),
    d = new Kit();
  // sweep axis: yoke with two fork plates
  a.add(cyl(0.36, 0.1, 24), MT.steel, 0, -0.3, 0);
  for (const z of [-0.31, 0.31]) {
    a.box(0.44, 0.44, 0.09, MT.ti, s * 0.02, -0.06, z);
    a.add(cyl(0.2, 0.13, 20), MT.ti, 0, 0.04, z, PI / 2);
    a.add(cyl(0.12, 0.17, 16), MT.brz, 0, 0.04, z, PI / 2);
    a.add(cyl(0.05, 0.2, 6), MT.steel, 0, 0.04, z, PI / 2);
  }
  a.box(0.1, 0.16, 0.12, MT.ti, -s * 0.24, -0.2, 0.36);
  // flap axis: trunnion block, bell crank and sleeve
  b.add(cyl(0.13, 0.54, 18), MT.steel, 0, 0, 0, PI / 2);
  b.box(0.52, 0.32, 0.42, MT.dark, s * 0.16, 0, 0);
  for (const z of [-0.12, 0.12]) {
    b.bar(V3(s * 0.1, 0.1, z), V3(-s * 0.02, 0.5, z), V3(0, 0, 1), 0.15, 0.05, MT.ti);
    b.box(0.42, 0.05, 0.05, MT.steel, s * 0.32, 0.18, z);
  }
  b.add(cyl(0.05, 0.36, 10), MT.steel, -s * 0.02, 0.48, 0, PI / 2);
  b.rod(V3(s * 0.38, 0, 0), V3(s * 1.0, 0, 0), 0.2, MT.shell, 0.185, 20);
  b.rod(V3(s * 0.5, 0, 0), V3(s * 0.56, 0, 0), 0.25, MT.ti, 0.25, 20);
  b.rod(V3(s * 0.9, 0, 0), V3(s * 1.0, 0, 0), 0.24, MT.brz, 0.24, 20);
  // pitch axis: turning sleeve, horn, spar clamp
  c.rod(V3(s * 1.02, 0, 0), V3(s * 1.16, 0, 0), 0.25, MT.steel, 0.25, 20);
  c.rod(V3(s * 1.1, 0, 0), V3(s * 1.62, 0, 0), 0.17, MT.ti, 0.15, 18);
  c.bar(V3(s * 1.1, 0.0, 0.1), V3(s * 1.1, 0.06, 0.42), V3(1, 0, 0), 0.1, 0.09, MT.ti);
  c.box(0.62, 0.23, 0.36, MT.shell, s * 1.72, 0, 0.0);
  c.box(0.5, 0.27, 0.12, MT.ti, s * 1.74, 0, 0.02);
  c.rod(V3(s * 1.5, 0, 0), V3(s * 3.3, 0.0, 0.05), 0.095, MT.dark, 0.045, 12); // the spar runs on into the blade
  for (let j = 0; j < 4; j++)
    for (const z of [-0.12, 0.13]) c.add(cyl(0.028, 0.27, 6), MT.steel, s * (1.5 + j * 0.13), 0, z);
  // crank disc with teeth and a pin
  d.add(cyl(0.27, 0.07, 26), MT.steel, 0, 0, 0, PI / 2);
  for (let j = 0; j < 20; j++)
    d.box(
      0.05,
      0.045,
      0.07,
      MT.steel,
      cos((j * PI) / 10) * 0.29,
      sin((j * PI) / 10) * 0.29,
      0,
      0,
      0,
      (j * PI) / 10,
    );
  d.box(0.36, 0.11, 0.1, MT.dark, 0.06, 0, 0.05);
  d.add(cyl(0.05, 0.2, 10), MT.brz, 0.15, 0, 0.09, PI / 2);
  a.build(sweep);
  b.build(flap);
  c.build(pitch);
  d.build(crank);
  sweep.position.copy(base);
  flap.position.y = 0.04;
  crank.position.copy(c0);
  flap.add(pitch);
  sweep.add(flap);
  wings.add(sweep, crank);
  return { s, k, i, sweep, flap, pitch, crank, base };
});
// drive shafts that join the gearboxes
for (const s of [-1, 1]) {
  fix.rod(V3(s * 1.12, RY + 0.36, -2.2), V3(s * 1.12, RY + 0.36, 1.9), 0.075, MT.steel);
  for (const z of [-1.1, -0.7, 0.35, 0.7])
    fix.rod(V3(s * 1.12, RY + 0.36, z), V3(s * 1.12, RY + 0.36, z + 0.09), 0.12, MT.brz, 0.12, 14);
}
fix.build(wings);

/* Rods and hydraulic rams: outer sleeve and bright inner rod, stretched between two joints in every frame */
const LINKS = [];
for (const r of roots) {
  LINKS.push(
    // crank to flap axis: the rod that carries the force
    {
      r,
      a: () => q1.set(0.15, 0, 0.11).applyMatrix4(r.crank.matrix),
      b: (v) => v.set(-r.s * 0.02, 0.48, 0.1).applyMatrix4(F),
      w: 1.3,
    },
    // sweep ram
    {
      r,
      a: () => q1.set(r.s * 1.2, RY - 0.42, RZ[r.k] + 0.66),
      b: (v) => v.set(-r.s * 0.24, -0.2, 0.42).applyMatrix4(r.sweep.matrix),
      w: 1.1,
    },
    // pitch ram, from the flap block to the horn
    {
      r,
      a: () => q1.set(r.s * 0.3, 0.12, 0.3).applyMatrix4(F),
      b: (v) => v.set(r.s * 1.1, 0.06, 0.42).applyMatrix4(P),
      w: 0.8,
    },
  );
}
const inst = (r, m) => {
  const g = cyl(r, 1, 12);
  g.translate(0, 0.5, 0);
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
  );
  const o = new THREE.InstancedMesh(g, m, LINKS.length);
  o.frustumCulled = false;
  o.castShadow = true;
  wings.add(o);
  return o;
};
const sleeve = inst(0.062, MT.dark),
  inner = inst(0.034, MT.steel),
  q1 = V3(),
  q2 = V3(),
  F = new THREE.Matrix4(),
  P = new THREE.Matrix4(),
  M = new THREE.Matrix4(),
  T = new THREE.Matrix4(),
  X = new THREE.Matrix4(),
  one = V3(1, 1, 1),
  dir = V3(),
  UP = V3(0, 1, 0),
  Qn = new THREE.Quaternion();

/* Neutral shape for each kind of flight: sweep of the three wings (back is positive), height, and share of the full stroke */
const HOVER = { sw: [-0.3, 0, 0.3], up: 0.14, A: 1, fa: 0.13 },
  CRUISE = { sw: [0.02, 0.24, 0.46], up: 0.1, A: 0.8, fa: 0.05 },
  GLIDE = { sw: [-0.12, 0.08, 0.3], up: 0.13, A: 0, fa: 0 },
  DIVE = { sw: [0.86, 1.02, 1.16], up: 0.16, A: 0.35, fa: 0 },
  BRAKE = { sw: [-0.66, -0.06, 0.5], up: 0.34, A: 0.9, fa: 0.1 },
  PARK = { sw: [1.27, 1.37, 1.45], up: 0.02, A: 0, fa: 0 };
const cur = { sw: [0, 0, 0], up: 0.1, fa: 0 };
export const wingState = { cur, angles: O.w.map(() => [0, 0, 0]) };
/* Angles of wing w at phase p: flap, sweep, pitch, tip bend, tip twist */
function angles(w, p, out) {
  const amp = O.A * w.A * w.gain,
    q = p - w.k * TU.phase - (w.s < 0 ? 0.06 : 0),
    fold = S.fold;
  out[0] = cur.up + fold * [0.13, 0.065, 0][w.k] + w.up + amp * sin(q);
  out[1] = cur.sw[w.k] + w.sw + cur.fa * cos(q);
  // the blade turns over at the end of each stroke
  out[2] = clamp((w.al + amp * 0.85 * cos(q - 0.25)) * (1 - fold) + 0.12 * fold, -1.1, 1.2);
  // the tip arrives late and bends up under load
  out[3] = (-amp * 1.15 * sin(q - 1.05) * 0.8 + w.ld) * TU.flex - fold * 0.35;
  out[4] = amp * 0.35 * cos(q) * TU.flex;
  return out;
}
const tmp = [0, 0, 0, 0, 0];
function place(o, n, w, a) {
  M.makeRotationY(-w.s * a[1]);
  M.setPosition(w.s * RX, RY, RZ[w.k]);
  M.multiply(T.makeRotationZ(w.s * a[0]).setPosition(0, 0.04, 0)).multiply(X.makeRotationX(a[2]));
  M.scale(dir.set(SPAN[w.k], 1, 1));
  o.m.setMatrixAt(n, M);
  o.b.array[n * 2] = a[3];
  o.b.array[n * 2 + 1] = a[4];
}
export function poseWings(dt) {
  const f = clamp(O.fast),
    dv = S.tuck,
    mix = (g) => {
      let v = lerp(g(HOVER), g(CRUISE), f);
      v = lerp(v, g(BRAKE), S.flare || 0);
      v = lerp(v, g(GLIDE), S.gld || 0);
      v = lerp(v, g(DIVE), dv);
      return lerp(v, g(PARK), S.fold);
    },
    g = 1 - Math.exp(-dt * 7);
  for (let i = 0; i < 3; i++)
    cur.sw[i] = lerp(
      cur.sw[i],
      mix((m) => m.sw[i]),
      g,
    );
  cur.up = lerp(
    cur.up,
    mix((m) => m.up),
    g,
  );
  cur.fa = lerp(cur.fa, mix((m) => m.fa) * min(1, O.A / TU.amp), g);
  const gain = mix((m) => m.A),
    live = 1 - S.fold,
    span = 2 * PI * O.f * clamp(dt, 0.008, 0.034) * 0.85,
    bl = ss(0.1, 0.55, span * O.A * gain),
    ld = clamp(((S.g || 1) - 0.4) * 0.26, -0.3, 0.75) * live;
  for (const w of O.w) {
    w.gain = gain;
    w.up = w.lift * 0.22 * live;
    w.ld = ld;
    // blade pitch: incidence for lift, stroke tilt, and the braking angle
    w.al = lerp(clamp(O.inc, -0.3, 0.6), 0.75, S.flare || 0) * 0.8 + w.tilt * 0.9;
    const r = roots[w.s < 0 ? w.k : w.k + 3],
      a = angles(w, O.phase, wingState.angles[w.i]);
    r.sweep.rotation.y = -w.s * a[1];
    r.flap.rotation.z = w.s * a[0];
    r.pitch.rotation.x = a[2];
    r.crank.rotation.z = -w.s * (O.phase - w.k * TU.phase);
    const { solid, ghost } = blades[w.s < 0 ? 0 : 1];
    place(solid, w.k, w, a);
    ghost.m.visible = bl > 0.03;
    // a thin layer for each moment of the exposure; the solid blade stays in front of them
    ghost.m.material.opacity = (0.19 * bl) / (1 + 0.7 * bl);
    if (ghost.m.visible)
      for (let j = 0; j < GHOST; j++)
        place(ghost, w.k * GHOST + j, w, angles(w, O.phase - (span * (j + 0.5)) / GHOST, tmp));
  }
  for (const b of blades)
    for (const o of [b.solid, b.ghost]) o.m.instanceMatrix.needsUpdate = o.b.needsUpdate = true;
  let last = null;
  LINKS.forEach((l, i) => {
    const r = l.r;
    if (r !== last) {
      last = r;
      r.sweep.updateMatrix();
      r.flap.updateMatrix();
      r.pitch.updateMatrix();
      r.crank.updateMatrix();
      F.multiplyMatrices(r.sweep.matrix, r.flap.matrix);
      P.multiplyMatrices(F, r.pitch.matrix);
    }
    const a = l.a(),
      b = l.b(q2);
    dir.copy(b).sub(a);
    const L = dir.length();
    Qn.setFromUnitVectors(UP, dir.divideScalar(L));
    sleeve.setMatrixAt(i, M.compose(a, Qn, one.set(l.w, L * 0.56, l.w)));
    inner.setMatrixAt(i, M.compose(a, Qn, one.set(l.w, L, l.w)));
  });
  sleeve.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true;
}
O.w.forEach((w, i) => Object.assign(w, { i, gain: 1, up: 0, ld: 0, lift: 0, tilt: 0 }));
