/* Six long, rigid blades. Each root has a turntable (sweep), a trunnion (flap) and a sleeve (pitch).
   makeWings gives a new set, so that the pilot's aircraft and the escorts can fly at the same time.
   o: live values of the wing system. s: shape of the flight (fold, tuck, flare, gld, g, ias, agl). k: settings */
import * as THREE from 'three';
import { PI, V3, abs, clamp, cos, lerp, max, min, sin, ss } from '../../core/util.js';
import { Kit, rand } from '../sirocco/kit.js';
import { MK } from './kit.js';
import { PARK_UP, SHAPES, WING } from './config.js';

const { x: RX, y: RY, z: RZ, len: LEN, root: R0 } = WING,
  GHOST = 9, // blades across the shutter time
  NT = 18, // steps of the swept surface
  NS = 9;
const tab = (T, t) => {
  let i = 0;
  while (i < T.length - 2 && t > T[i + 1][0]) i++;
  return lerp(T[i][1], T[i + 1][1], clamp((t - T[i][0]) / (T[i + 1][0] - T[i][0])));
};
export const chord = (t) => tab(WING.chord, t);
export const trail = (t) => WING.trail * t * t;
function bladeGeo(side) {
  const pos = [],
    col = [],
    ix = [],
    n = 64,
    m = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = R0 + t * (LEN - R0),
      ch = chord(t) * (t > 0.985 ? Math.sqrt(max(0.02, 1 - ((t - 0.985) / 0.015) ** 2)) : 1),
      tw = lerp(0.13, -0.05, t),
      rib = abs(((t * 11) % 1) - 0.5) > 0.46 ? 1 : 0,
      band = t > 0.8 && t < 0.835;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 2 * PI,
        u = (1 - cos(a)) / 2,
        spar = Math.exp(-(((u - 0.25) / 0.11) ** 2)),
        half = 0.5 * lerp(...WING.thick, min(1, t * 1.25)),
        y = Math.sign(sin(a)) * abs(sin(a)) ** 0.7 * half * ((1 - u) ** 0.6 * 0.55 + spar * 0.5 + rib * 0.07),
        // the trailing edge is slightly curved
        z = (u - 0.27) * ch * (1 + 0.05 * u * sin(t * PI * 3)),
        w = 0.8 + rand() * 0.4;
      pos.push(side * x, y * cos(tw) - z * sin(tw), trail(t) + z * cos(tw) + y * sin(tw));
      col.push(
        ...(u < 0.06
          ? [0.27, 0.23, 0.17] // worn bronze leading edge
          : band
            ? [0.34, 0.29, 0.21]
            : spar > 0.6
              ? [0.12, 0.108, 0.092]
              : rib
                ? [0.1, 0.09, 0.08]
                : [0.05 * w, 0.045 * w, 0.04 * w]),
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
const GEO = [-1, 1].map(bladeGeo);
const bladeMat = (ghost) => {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.4,
    side: THREE.DoubleSide,
    transparent: ghost,
    depthWrite: !ghost,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = ('attribute vec2 aBend;\n' + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\nfloat bx=max(0.,abs(position.x)-${R0.toFixed(2)})/${(LEN - R0).toFixed(2)};transformed.y+=aBend.x*bx*bx*(1.35-.35*bx)-aBend.y*bx*position.z;`,
    );
  };
  return m;
};
/* The parts of one root, built once and shared by all aircraft */
const cyl = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
const B = WING.bearing;
function rootParts(s) {
  const a = new Kit(),
    b = new Kit(),
    c = new Kit(),
    d = new Kit(),
    out = (K) => {
      const g = new THREE.Group();
      K.build(g);
      return g;
    };
  // sweep axis: a turntable with a heavy fork
  a.add(cyl(B * 0.92, 0.14, 32), MK.steel, 0, -0.42, 0);
  a.add(cyl(B * 0.66, 0.2, 28), MK.soot, 0, -0.3, 0);
  for (const z of [-0.42, 0.42]) {
    a.box(0.62, 0.56, 0.13, MK.ti, 0, -0.08, z);
    a.add(cyl(0.3, 0.17, 24), MK.ti, 0, 0.08, z, PI / 2);
    a.add(cyl(0.19, 0.22, 20), MK.brz, 0, 0.08, z, PI / 2);
    a.add(cyl(0.07, 0.27, 6), MK.steel, 0, 0.08, z, PI / 2);
    for (let j = 0; j < 6; j++)
      a.add(
        cyl(0.025, 0.21, 6),
        MK.steel,
        cos((j * PI) / 3) * 0.245,
        0.08 + sin((j * PI) / 3) * 0.245,
        z,
        PI / 2,
      );
  }
  a.box(0.16, 0.2, 0.22, MK.ti, -s * 0.36, -0.28, 0.54);
  // flap axis: a round housing, a double bell crank and a ribbed cover of rubber
  b.add(cyl(0.2, 0.72, 20), MK.steel, 0, 0.08, 0, PI / 2);
  b.add(new THREE.SphereGeometry(0.36, 24, 16), MK.soot, s * 0.06, 0.08, 0);
  for (const z of [-0.17, 0.17]) {
    b.bar(V3(s * 0.05, 0.2, z), V3(-s * 0.22, 0.74, z), V3(0, 0, 1), 0.2, 0.08, MK.ti);
    b.bar(V3(s * 0.05, 0.26, z), V3(s * 0.62, 0.22, z), V3(0, 0, 1), 0.12, 0.07, MK.steel);
  }
  b.add(cyl(0.07, 0.52, 12), MK.steel, -s * 0.22, 0.72, 0, PI / 2);
  for (let j = 0; j < 6; j++)
    b.rod(
      V3(s * (0.3 + j * 0.085), 0.08, 0),
      V3(s * (0.36 + j * 0.085), 0.08, 0),
      0.33 - j * 0.012,
      MK.rub,
      0.27 - j * 0.012,
      20,
    );
  b.rod(V3(s * 0.8, 0.08, 0), V3(s * 0.96, 0.08, 0), 0.31, MK.brz, 0.31, 24);
  // pitch axis: turning sleeve with a horn, and the clamp that holds the spar
  c.rod(V3(s * 0.94, 0, 0), V3(s * 1.14, 0, 0), 0.33, MK.steel, 0.33, 24);
  for (let j = 0; j < 10; j++)
    c.rod(
      V3(s * 1.12, cos((j * PI) / 5) * 0.27, sin((j * PI) / 5) * 0.27),
      V3(s * 1.19, cos((j * PI) / 5) * 0.27, sin((j * PI) / 5) * 0.27),
      0.03,
      MK.steel,
      0.03,
      6,
    );
  c.rod(V3(s * 1.1, 0, 0), V3(s * 1.75, 0, 0), 0.24, MK.ti, 0.17, 20);
  c.bar(V3(s * 1.05, 0, 0.12), V3(s * 1.05, 0.08, 0.58), V3(1, 0, 0), 0.15, 0.12, MK.ti);
  c.box(0.95, 0.26, 0.62, MK.umber, s * 1.86, 0, 0.12);
  c.box(0.7, 0.31, 0.18, MK.ti, s * 1.86, 0, 0.0);
  c.rod(V3(s * 1.6, 0, 0), V3(s * 4.4, 0, 0.06), 0.105, MK.dark, 0.05, 12);
  for (let j = 0; j < 5; j++)
    for (const z of [-0.12, 0.34]) c.add(cyl(0.032, 0.31, 6), MK.steel, s * (1.5 + j * 0.17), 0, z);
  // eccentric disc that drives the flap
  d.add(cyl(0.36, 0.1, 30), MK.steel, 0, 0, 0, PI / 2);
  for (let j = 0; j < 26; j++)
    d.box(
      0.055,
      0.05,
      0.1,
      MK.steel,
      cos((j * PI) / 13) * 0.38,
      sin((j * PI) / 13) * 0.38,
      0,
      0,
      0,
      (j * PI) / 13,
    );
  d.add(cyl(0.2, 0.17, 20), MK.brz, 0.13, 0, 0.09, PI / 2);
  d.box(0.3, 0.2, 0.12, MK.soot, -0.18, 0, 0.09);
  return [a, b, c, d].map(out);
}
const PARTS = [-1, 1].map(rootParts);
/* What does not move: beds, gearboxes, shafts, hoses. Drawn with the hull */
export const beds = new THREE.Group();
{
  const f = new Kit();
  for (const s of [-1, 1]) {
    const cx = s * (RX - 0.98);
    RZ.forEach((z, k) => {
      const y = RY[k];
      f.add(cyl(B, 0.2, 36), MK.ti, s * RX, y - 0.56, z);
      f.add(cyl(B * 0.8, 0.36, 28), MK.dark, s * RX, y - 0.78, z);
      for (let j = 0; j < 16; j++)
        f.add(
          cyl(0.032, 0.07, 6),
          MK.steel,
          s * RX + cos((j * PI) / 8) * (B - 0.06),
          y - 0.45,
          z + sin((j * PI) / 8) * (B - 0.06),
        );
      for (const q of [-0.4, 0.4])
        f.bar(
          V3(s * (RX - 0.95), y - 1.15, z + q),
          V3(s * (RX + 0.32), y - 0.7, z + q),
          V3(0, 1, 0),
          0.17,
          0.24,
          MK.ti,
        );
      f.rod(V3(cx, y + 0.5, z - 0.5), V3(cx, y + 0.5, z - 0.16), 0.44, MK.soot, 0.48, 28);
      f.rod(V3(cx, y + 0.5, z - 0.22), V3(cx, y + 0.5, z - 0.14), 0.5, MK.brz, 0.5, 28);
      // hoses to the rams
      for (let j = 0; j < 3; j++) {
        const L = [
          V3(cx + s * 0.1, y - 0.05, z + 0.5 + j * 0.09),
          V3(cx + s * 0.45, y - 0.28 - j * 0.04, z + 0.62 + j * 0.09),
          V3(s * (RX - 0.1), y - 0.62, z + 0.66 + j * 0.06),
        ];
        for (let i = 0; i < 2; i++) f.rod(L[i], L[i + 1], 0.03, j % 2 ? MK.brz : MK.rub, 0.03, 8);
      }
    });
    f.rod(V3(cx, RY[0] + 0.5, RZ[0] - 0.9), V3(cx, RY[2] + 0.5, RZ[2] + 0.8), 0.11, MK.steel);
    for (const z of [-1.95, -1.62, 0.1, 0.42])
      f.rod(
        V3(cx, lerp(RY[0], RY[2], (z - RZ[0]) / 4.16) + 0.5, z),
        V3(cx, lerp(RY[0], RY[2], (z + 0.13 - RZ[0]) / 4.16) + 0.5, z + 0.13),
        0.17,
        MK.brz,
        0.17,
        16,
      );
  }
  f.build(beds);
}
const rodGeo = [0.085, 0.048].map((r) => {
  const g = cyl(r, 1, 12);
  g.translate(0, 0.5, 0);
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
  );
  return g;
});
const M = new THREE.Matrix4(),
  T = new THREE.Matrix4(),
  X = new THREE.Matrix4(),
  F = new THREE.Matrix4(),
  P = new THREE.Matrix4(),
  Qn = new THREE.Quaternion(),
  UP = V3(0, 1, 0),
  q1 = V3(),
  q2 = V3(),
  dir = V3(),
  one = V3(1, 1, 1),
  tmp = [0, 0, 0, 0, 0];

export function makeWings(o, s, k) {
  const group = new THREE.Group(),
    cur = { sw: [0, 0, 0], up: 0.1, fa: 0, lift: 0 },
    state = { cur, angles: o.w.map(() => [0, 0, 0, 0, 0]) };
  const solidM = bladeMat(false),
    ghostM = bladeMat(true);
  const sets = [0, 1].map((i) => {
    const make = (n, m, ghost) => {
      const g = GEO[i].clone(),
        b = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2),
        h = new THREE.InstancedMesh(g, m, n);
      g.setAttribute('aBend', b);
      h.frustumCulled = false;
      h.castShadow = !ghost;
      h.renderOrder = ghost ? 6 : 5;
      group.add(h);
      return { m: h, b };
    };
    return { solid: make(3, solidM, false), ghost: make(3 * GHOST, ghostM, true) };
  });
  // swept surface: the area that the blade passes while the shutter is open, for its front and its rear edge
  const vn = 6 * 2 * NT * NS,
    vp = new Float32Array(vn * 3),
    va = new Float32Array(vn),
    vi = [];
  for (let w = 0; w < 12; w++)
    for (let i = 0; i < NT - 1; i++)
      for (let j = 0; j < NS - 1; j++) {
        const a = (w * NT + i) * NS + j;
        vi.push(a, a + 1, a + NS, a + 1, a + NS + 1, a + NS);
      }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(vp, 3).setUsage(THREE.DynamicDrawUsage));
  fg.setAttribute('aA', new THREE.BufferAttribute(va, 1).setUsage(THREE.DynamicDrawUsage));
  fg.setIndex(vi);
  const fan = new THREE.Mesh(
    fg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uL: { value: 0.12 } },
      vertexShader:
        'attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float uL;varying float vA;void main(){gl_FragColor=vec4(vec3(.16,.135,.105)*uL,vA);}',
    }),
  );
  fan.frustumCulled = false;
  fan.layers.set(1); // not in the ground shadow
  fan.renderOrder = 7;
  group.add(fan);

  const roots = o.w.map((w) => {
    const side = w.s < 0 ? 0 : 1,
      [a, b, c, d] = PARTS[side].map((g) => g.clone()),
      z = RZ[w.k];
    a.position.set(w.s * RX, RY[w.k], z);
    c.position.y = 0.08;
    b.add(c);
    a.add(b);
    d.position.set(w.s * (RX - 0.98), RY[w.k] + 0.5, z);
    group.add(a, d);
    return { s: w.s, k: w.k, sweep: a, flap: b, pitch: c, crank: d };
  });
  const LINKS = [];
  for (const r of roots)
    LINKS.push(
      // two connecting rods carry the force from the eccentric disc to the bell crank
      ...[-0.02, 0.2].map((z) => ({
        r,
        a: () => q1.set(0.13, 0, z).applyMatrix4(r.crank.matrix),
        b: (v) => v.set(-r.s * 0.22, 0.72, z).applyMatrix4(F),
        w: 1.05,
      })),
      // sweep ram
      {
        r,
        a: () => q1.set(r.s * (RX - 0.85), RY[r.k] - 0.5, RZ[r.k] + 0.98),
        b: (v) => v.set(-r.s * 0.36, -0.28, 0.6).applyMatrix4(r.sweep.matrix),
        w: 1.15,
      },
      // pitch ram
      {
        r,
        a: () => q1.set(r.s * 0.2, 0.3, 0.3).applyMatrix4(F),
        b: (v) => v.set(r.s * 1.05, 0.08, 0.56).applyMatrix4(P),
        w: 0.75,
      },
    );
  const [sleeve, inner] = rodGeo.map((g, i) => {
    const h = new THREE.InstancedMesh(g, i ? MK.steel : MK.soot, LINKS.length);
    h.frustumCulled = false;
    h.castShadow = true;
    group.add(h);
    return h;
  });
  const near = [...roots.flatMap((r) => [r.sweep, r.crank]), sleeve, inner];

  /* Flap, sweep, pitch, tip bend and tip twist of wing w at phase p */
  function angles(w, p, out) {
    const amp = o.A * w.A * cur.gain,
      q = p - w.k * k.phase - (w.s < 0 ? 0.05 : 0),
      fold = s.fold;
    out[0] = cur.up + fold * PARK_UP[w.k] + (w.lift * 0.16 + cur.lift) * (1 - fold) + amp * sin(q);
    out[1] = cur.sw[w.k] + w.sw * 0.6 + cur.fa * cos(q);
    out[2] = clamp((cur.al + w.tilt * 0.9 + amp * 0.8 * cos(q - 0.2)) * (1 - fold) + 0.06 * fold, -1, 1.1);
    // stiff blades: the tip is a little late, and bends up under load
    out[3] = (-amp * 0.95 * sin(q - 1.05) * 0.8 + cur.ld) * k.flex - fold * 0.25;
    out[4] = amp * 0.25 * cos(q) * k.flex;
    return out;
  }
  const matrix = (w, a) =>
    M.makeRotationY(-w.s * a[1])
      .setPosition(w.s * RX, RY[w.k], RZ[w.k])
      .multiply(T.makeRotationZ(w.s * a[0]))
      .multiply(X.makeRotationX(a[2]).setPosition(0, 0.08, 0));
  const place = (h, n, w, a) => {
    h.m.setMatrixAt(n, matrix(w, a));
    h.b.array[n * 2] = a[3];
    h.b.array[n * 2 + 1] = a[4];
  };
  const pv = V3();
  function sweepFan(w, i, span, bl) {
    let x0 = null;
    for (let t = 0; t < NT; t++) {
      const a = angles(w, o.phase - (span * t) / (NT - 1), tmp),
        m = matrix(w, a);
      for (let e = 0; e < 2; e++)
        for (let j = 0; j < NS; j++) {
          const u = 0.06 + (0.93 * j) / (NS - 1),
            c = chord(u),
            z = trail(u) + (e ? 0.55 : -0.2) * c,
            n = ((i * 2 + e) * NT + t) * NS + j;
          pv.set(
            w.s * (R0 + u * (LEN - R0)),
            a[3] * u * u * (1.35 - 0.35 * u) - a[4] * u * z,
            z,
          ).applyMatrix4(m);
          vp.set([pv.x, pv.y, pv.z], n * 3);
          va[n] = 0;
        }
    }
    void x0;
    // each point is covered for as long as the blade needs to pass it: dense at the ends of the stroke
    for (let e = 0; e < 2; e++)
      for (let t = 0; t < NT; t++)
        for (let j = 0; j < NS; j++) {
          const u = 0.06 + (0.93 * j) / (NS - 1),
            n = ((i * 2 + e) * NT + t) * NS + j,
            p = ((i * 2 + e) * NT + max(t - 1, 0)) * NS + j,
            q = ((i * 2 + e) * NT + min(t + 1, NT - 1)) * NS + j,
            gap =
              Math.hypot(
                vp[n * 3] - vp[p * 3],
                vp[n * 3 + 1] - vp[p * 3 + 1],
                vp[n * 3 + 2] - vp[p * 3 + 2],
              ) +
              Math.hypot(vp[n * 3] - vp[q * 3], vp[n * 3 + 1] - vp[q * 3 + 1], vp[n * 3 + 2] - vp[q * 3 + 2]),
            wide = 0.1 + 0.3 * chord(u) * abs(sin(state.angles[w.i][2]));
          va[n] =
            bl *
            clamp((wide * 2.4) / max(gap * (NT / 4), 0.3), 0.05, 0.4) *
            ss(0, 0.12, t / (NT - 1)) ** 0.5 *
            ss(1.02, 0.7, t / (NT - 1));
        }
  }
  function pose(dt, detail = true) {
    const f = clamp(o.fast),
      top = f * ss(58, 82, s.ias || 0),
      mix = (g) => {
        let v = lerp(lerp(g(SHAPES.hover), g(SHAPES.cruise), f), g(SHAPES.fast), top);
        v = lerp(v, g(SHAPES.brake), s.flare || 0);
        v = lerp(v, g(SHAPES.glide), s.gld || 0);
        v = lerp(v, g(SHAPES.dive), s.tuck || 0);
        return lerp(v, g(SHAPES.park), s.fold);
      },
      g = 1 - Math.exp(-dt * 4.5),
      live = 1 - s.fold;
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
    cur.fa = lerp(cur.fa, mix((m) => m.fa) * min(1, o.A / k.amp), g);
    cur.gain = mix((m) => m.A);
    // near the ground the stroke moves up, so that the tips stay clear
    cur.lift = lerp(cur.lift, max(0, o.A * cur.gain - 0.13 - cur.up) * ss(9, 2, s.agl ?? 99), g);
    cur.ld = clamp(((s.g || 1) - 0.4) * 0.26, -0.3, 0.7) * live;
    cur.al = lerp(clamp(o.inc, -0.3, 0.6), 0.7, s.flare || 0) * 0.8;
    const span = 2 * PI * o.f * clamp(dt, 0.008, 0.034) * 0.9,
      bl = ss(0.1, 0.5, span * o.A * cur.gain);
    ghostM.opacity = (0.17 * bl) / (1 + 0.5 * bl);
    fan.visible = bl > 0.03;
    for (const w of o.w) {
      const r = roots[w.i],
        a = angles(w, o.phase, state.angles[w.i]),
        set = sets[w.s < 0 ? 0 : 1];
      if (detail) {
        r.sweep.rotation.y = -w.s * a[1];
        r.flap.rotation.z = w.s * a[0];
        r.pitch.rotation.x = a[2];
        r.crank.rotation.z = -w.s * (o.phase - w.k * k.phase);
      }
      place(set.solid, w.k, w, a);
      set.ghost.m.visible = bl > 0.03;
      if (bl > 0.03) {
        for (let j = 0; j < GHOST; j++)
          place(set.ghost, w.k * GHOST + j, w, angles(w, o.phase - (span * (j + 0.5)) / GHOST, tmp));
        sweepFan(w, w.i, span, bl);
      }
    }
    if (fan.visible) fg.attributes.position.needsUpdate = fg.attributes.aA.needsUpdate = true;
    for (const b of sets)
      for (const h of [b.solid, b.ghost]) h.m.instanceMatrix.needsUpdate = h.b.needsUpdate = true;
    for (const n of near) n.visible = detail;
    if (!detail) return;
    let last = null;
    LINKS.forEach((l, i) => {
      const r = l.r;
      if (r !== last) {
        last = r;
        for (const n of [r.sweep, r.flap, r.pitch, r.crank]) n.updateMatrix();
        F.multiplyMatrices(r.sweep.matrix, r.flap.matrix);
        P.multiplyMatrices(F, r.pitch.matrix);
      }
      const a = l.a(),
        b = l.b(q2);
      dir.copy(b).sub(a);
      const L = dir.length();
      Qn.setFromUnitVectors(UP, dir.divideScalar(L));
      sleeve.setMatrixAt(i, M.compose(a, Qn, one.set(l.w, L * 0.55, l.w)));
      inner.setMatrixAt(i, M.compose(a, Qn, one.set(l.w, L, l.w)));
    });
    sleeve.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true;
  }
  return { group, pose, state, fan, angles, matrix };
}
