/* Landing gear: four heavy jointed legs with rams and wide desert pads. The knee bends as the suspension takes the load */
import * as THREE from 'three';
import { PI, V3, cos, lerp, max, min, sin } from '../../core/util.js';
import { Kit } from '../sirocco/kit.js';
import { MK } from './kit.js';
import { KHAMSIN } from './config.js';

const L1 = 1.75,
  L2 = 2.35,
  Y = V3(),
  Z = V3(),
  X = V3(),
  D = V3(),
  K = V3(),
  F = V3(),
  B = new THREE.Matrix4();
const build = (k) => {
  const g = new THREE.Group();
  k.build(g);
  return g;
};
const thigh = new Kit(),
  shin = new Kit(),
  foot = new Kit();
for (const q of [-0.2, 0.2]) thigh.bar(V3(q, 0, 0), V3(q, L1, 0), V3(1, 0, 0), 0.36, 0.08, MK.ti);
thigh.rod(V3(-0.32, 0, 0), V3(0.32, 0, 0), 0.27, MK.soot, 0.27, 20);
thigh.rod(V3(-0.31, L1, 0), V3(0.31, L1, 0), 0.24, MK.brz, 0.24, 20);
thigh.rod(V3(-0.36, L1, 0), V3(0.36, L1, 0), 0.1, MK.steel, 0.1, 8);
for (const q of [-0.09, 0.09]) {
  thigh.rod(V3(q, 0.1, 0.04), V3(q, L1 * 0.6, 0.08), 0.075, MK.dark);
  thigh.rod(V3(q, L1 * 0.55, 0.08), V3(q, L1, 0.18), 0.04, MK.steel);
}
thigh.box(0.6, L1 * 0.78, 0.1, MK.umber, 0, L1 * 0.5, 0.27, 0.07);
thigh.box(0.44, L1 * 0.3, 0.08, MK.bone, 0, L1 * 0.66, 0.34, 0.07);
shin.rod(V3(0, 0, 0), V3(0, L2 * 0.6, 0), 0.19, MK.soot, 0.16, 18);
shin.rod(V3(0, L2 * 0.52, 0), V3(0, L2, 0), 0.105, MK.steel, 0.105, 16);
shin.rod(V3(0, L2 * 0.56, 0), V3(0, L2 * 0.62, 0), 0.2, MK.brz, 0.2, 18);
shin.box(0.42, L2 * 0.5, 0.09, MK.umber, 0, L2 * 0.3, 0.21, 0.04);
for (const q of [-0.2, 0.2]) {
  shin.rod(V3(q, 0.12, -0.12), V3(q * 0.7, L2 * 0.5, -0.12), 0.06, MK.dark);
  shin.rod(V3(q * 0.7, L2 * 0.45, -0.12), V3(q * 0.5, L2 * 0.93, -0.04), 0.032, MK.steel);
}
// the pad: a wide dish in three parts, with ribs, so that it does not sink into the sand
foot.add(new THREE.SphereGeometry(0.21, 18, 12), MK.steel, 0, 0.2, 0);
foot.rod(V3(0, 0.02, 0), V3(0, 0.2, 0), 0.46, MK.ti, 0.24, 14);
for (let i = 0; i < 3; i++) {
  const t = (i * 2 * PI) / 3 + PI,
    p = V3(sin(t) * 0.5, 0.07, cos(t) * 0.5);
  foot.rod(V3(p.x, -0.04, p.z), V3(p.x, 0.06, p.z), 0.44, MK.soot, 0.38, 12);
  foot.rod(V3(p.x, -0.06, p.z), V3(p.x, -0.02, p.z), 0.46, MK.rub, 0.46, 12);
  foot.bar(V3(0, 0.16, 0), V3(sin(t) * 0.82, 0.08, cos(t) * 0.82), V3(0, 1, 0), 0.12, 0.1, MK.ti);
}
const G = [thigh, shin, foot].map(build);

/* comp: how far each leg is pressed in, m */
export function makeGear(comp) {
  const group = new THREE.Group();
  const legs = KHAMSIN.feet.map(([x, z]) => {
    const s = Math.sign(x),
      fr = z < 0,
      [th, sh, ft] = G.map((g) => g.clone());
    group.add(th, sh, ft);
    return {
      s,
      fr,
      x,
      z,
      hip: V3(s * (fr ? 1.55 : 1.75), -1.25, fr ? -3.5 : 2.3),
      th,
      sh,
      ft,
      c: 0,
      tuck: V3(s * (fr ? 1.25 : 1.3), fr ? -2.05 : -1.86, fr ? -0.35 : 5.1),
    };
  });
  const aim = (g, p, q, n) => {
    Y.copy(q).sub(p).normalize();
    X.crossVectors(Y, n).normalize();
    Z.crossVectors(X, Y);
    g.position.copy(p);
    g.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z));
  };
  function pose(down, h, dt) {
    legs.forEach((l, i) => {
      l.c = lerp(l.c, comp[i], 1 - Math.exp(-dt * 22));
      F.set(l.x, -h - 0.2 + min(l.c, 0.8) + 0.06, l.z);
      const swing = sin(PI * min(1, max(0, down))) * 0.5;
      F.lerp(l.tuck, 1 - down);
      F.x += l.s * swing;
      D.copy(F).sub(l.hip);
      const d = min(D.length(), L1 + L2 - 0.02),
        a = (L1 * L1 + d * d - L2 * L2) / (2 * d),
        r = Math.sqrt(max(0.001, L1 * L1 - a * a));
      D.normalize();
      K.set(l.s, lerp(0.15, 0.4, down), (l.fr ? -0.45 : 0.45) * down);
      K.addScaledVector(D, -K.dot(D)).normalize();
      const n = K.clone();
      K.multiplyScalar(r).addScaledVector(D, a).add(l.hip);
      aim(l.th, l.hip, K, n);
      aim(l.sh, K, F, n);
      l.ft.position.copy(F);
      l.ft.rotation.set((1 - down) * (l.fr ? 1.4 : -1.4), 0, 0);
    });
  }
  return { group, pose };
}
void cos;
