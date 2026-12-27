/* Landing gear: four jointed legs. Each foot follows the ground, and the knee bends as the suspension takes the load */
import * as THREE from 'three';
import { PI, V3, lerp, max, min, sin, cos } from '../../core/util.js';
import { FEET, O } from './tuning.js';
import { Kit, MT } from './kit.js';

export const gear = new THREE.Group();
const L1 = 1.2,
  L2 = 1.55,
  Y = V3(),
  Z = V3(),
  X = V3(),
  D = V3(),
  K = V3(),
  F = V3(),
  B = new THREE.Matrix4();
const legs = FEET.map(([x, z]) => {
  const s = Math.sign(x),
    fr = z < 0,
    hip = V3(s * (fr ? 1.0 : 1.3), -0.66, fr ? -2.35 : 1.25),
    th = new THREE.Group(),
    sh = new THREE.Group(),
    ft = new THREE.Group(),
    a = new Kit(),
    b = new Kit(),
    c = new Kit();
  // thigh: two plates, armour on the outside, a ram between them
  for (const q of [-0.12, 0.12]) a.bar(V3(q, 0, 0), V3(q, L1, 0), V3(1, 0, 0), 0.22, 0.05, MT.ti);
  a.rod(V3(-0.2, 0, 0), V3(0.2, 0, 0), 0.17, MT.dark, 0.17, 16);
  a.rod(V3(-0.19, L1, 0), V3(0.19, L1, 0), 0.15, MT.brz, 0.15, 16);
  a.rod(V3(0, 0.1, 0.02), V3(0, L1 * 0.6, 0.05), 0.07, MT.dark);
  a.rod(V3(0, L1 * 0.55, 0.05), V3(0, L1, 0.12), 0.035, MT.steel);
  a.box(0.4, L1 * 0.72, 0.07, MT.shell, 0, L1 * 0.52, 0.16, 0.08);
  a.box(0.26, L1 * 0.5, 0.06, MT.black, 0, L1 * 0.55, 0.21, 0.08);
  // shin: outer cylinder and bright inner tube
  b.rod(V3(0, 0, 0), V3(0, L2 * 0.62, 0), 0.115, MT.shell, 0.095);
  b.rod(V3(0, L2 * 0.55, 0), V3(0, L2, 0), 0.06, MT.steel);
  b.box(0.27, L2 * 0.5, 0.06, MT.black, 0, L2 * 0.3, 0.13, 0.05);
  b.rod(V3(-0.1, 0.12, -0.12), V3(-0.05, L2 * 0.8, -0.06), 0.025, MT.brz);
  b.rod(V3(-0.13, L2 * 0.63, 0), V3(0.13, L2 * 0.63, 0), 0.05, MT.steel);
  // foot: a wide pad with four claws
  c.add(new THREE.SphereGeometry(0.13, 14, 10), MT.dark, 0, 0.1, 0);
  c.rod(V3(0, 0, 0), V3(0, 0.1, 0), 0.3, MT.ti, 0.16, 10);
  c.rod(V3(0, -0.04, 0), V3(0, 0.01, 0), 0.34, MT.rub, 0.33, 10);
  for (let i = 0; i < 4; i++) {
    const t = i * PI * 0.5 + PI / 4,
      p = V3(sin(t) * 0.2, 0.06, cos(t) * 0.2),
      q = V3(sin(t) * 0.52, 0.07, cos(t) * 0.52);
    c.rod(p, q, 0.06, MT.shell, 0.045, 8);
    c.rod(q, V3(sin(t) * 0.68, -0.06, cos(t) * 0.68), 0.045, MT.steel, 0.008, 8);
  }
  a.build(th);
  b.build(sh);
  c.build(ft);
  gear.add(th, sh, ft);
  return {
    s,
    fr,
    x,
    z,
    hip,
    th,
    sh,
    ft,
    c: 0,
    tuck: V3(s * (fr ? 0.85 : 1.0), fr ? -1.2 : -0.95, fr ? -0.02 : 3.5),
  };
});
const aim = (g, p, q, n) => {
  Y.copy(q).sub(p).normalize();
  X.crossVectors(Y, n).normalize();
  Z.crossVectors(X, Y);
  g.position.copy(p);
  g.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z));
};
/* down: 0 retracted, 1 extended. foot: height of the feet below the centre at rest */
export function poseGear(down, foot, dt) {
  legs.forEach((l, i) => {
    l.c = lerp(l.c, O.comp[i], 1 - Math.exp(-dt * 30));
    F.set(l.x, -foot - 0.2 + min(l.c, 0.6) + 0.04, l.z);
    const lift = sin(PI * min(1, max(0, down))) * 0.25;
    F.lerp(l.tuck, 1 - down);
    F.x += l.s * lift;
    D.copy(F).sub(l.hip);
    const d = min(D.length(), L1 + L2 - 0.02),
      a = (L1 * L1 + d * d - L2 * L2) / (2 * d),
      h = Math.sqrt(max(0.001, L1 * L1 - a * a));
    D.normalize();
    // the knee points up and out when the leg is down, and lies along the belly when it is up
    K.set(l.s, lerp(0.35, 0.55, down), (l.fr ? -0.25 : 0.25) * down);
    K.addScaledVector(D, -K.dot(D)).normalize();
    const n = K.clone();
    K.multiplyScalar(h).addScaledVector(D, a).add(l.hip);
    aim(l.th, l.hip, K, n);
    aim(l.sh, K, F, n);
    l.ft.position.copy(F);
    l.ft.rotation.set((1 - down) * (l.fr ? 1.2 : -1.2), 0, 0);
  });
}
