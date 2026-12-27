/* Shapes for lifting: the Drover, its paddle drums, clamps, sockets, a lark, the sled and its crew. Front is -z */
import * as THREE from 'three';
import { PI, V3, cos, sin } from '../../core/util.js';
import { COL as C, Kit, M } from '../dredge/kit.js';
import { LUGS, LUGY } from '../dredge/model.js';
import { DRUM, WINCH } from './config.js';

const BONE = [0.46, 0.43, 0.36],
  NAVY = [0.075, 0.115, 0.17],
  CLAY = [0.42, 0.17, 0.08];
const arch = (x) => 9 + 21 * (1 - (x / 62) ** 2); // height of the vault above the keels
export function droverGeo() {
  const k = new Kit(),
    N = 12;
  // two keels, like the girders of a bridge
  for (const s of [-1, 1]) {
    const x = s * 25;
    for (const y of [-1.5, 8]) k.box(3.4, 2.2, 150, x, y, 0, NAVY, M.paint, 0.5);
    for (let i = 0; i < 15; i++) {
      const z = -70 + i * 10;
      k.bar(V3(x, -1, z), V3(x, 8, z + (i % 2 ? -10 : 10) * (i == 14 ? 0 : 1)), 0.6, 0.6, BONE, M.paint, 6);
      k.box(2.2, 8, 0.9, x, 3.3, z, NAVY, M.paint, 0.2);
    }
    // outer rail that carries the drums
    k.box(2.6, 3, 156, s * 45.5, 5, 0, NAVY, M.paint, 0.6);
    for (let i = 0; i < 9; i++) {
      const z = -76 + i * 19;
      k.bar(V3(x, 7, z), V3(s * 45.5, 5, z), 1, 0.8, BONE, M.paint, 8);
      k.bar(V3(x, -1.5, z), V3(s * 45.5, 4, z), 0.7, 0.6, BONE, M.paint, 6);
      k.bar(V3(x, 4, z), V3(s * 45.5, 5, z + (i < 8 ? 19 : -19)), 0.4, 0.4, C.steel, M.steel, 5);
    }
  }
  // five ribs join both sides over the middle: the weight goes from the winches up into these arches
  for (const z of [-60, -28, 7 - 7, 28, 60]) {
    let p = null;
    for (let i = 0; i <= N; i++) {
      const x = -45.5 + (91 * i) / N,
        q = V3(x, arch(x), z);
      if (p) {
        k.bar(p, q, 1.9, 1.9, BONE, M.paint, 8);
        k.bar(p.clone().setY(p.y - 5), q.clone().setY(q.y - 5), 0.9, 0.9, NAVY, M.paint, 6);
        k.bar(p.clone().setY(p.y - 5), q, 0.45, 0.45, C.steel, M.steel, 5);
      }
      p = q;
    }
    for (const s of [-1, 1]) {
      k.bar(V3(s * 45.5, arch(45.5), z), V3(s * 45.5, 6, z), 1.9, 2.2, BONE, M.paint, 8);
      k.bar(V3(s * 25, arch(25) - 3, z), V3(s * 25, 8, z), 1.3, 1.5, NAVY, M.paint, 8);
    }
  }
  // the spine on top: engine rooms with a row of tall cooling fins, like the back of a fish
  k.box(24, 7, 150, 0, 30, 0, NAVY, M.paint, 2.4);
  k.box(17, 4, 128, 0, 35, 4, BONE, M.paint, 1.6);
  for (let i = 0; i < 9; i++) {
    const h = 5 + 7 * sin(((i + 1.2) / 10.4) * PI),
      z = -48 + i * 13;
    k.side(
      [
        [z - 4.6, 36.5],
        [z + 5, 36.5],
        [z + 6.4, 36.5 + h],
        [z + 2, 36.5 + h],
      ],
      0,
      1.1,
      CLAY,
      M.paint,
    );
    for (const s of [-1, 1]) k.box(4.6, 0.5, 7.5, s * 5.4, 37.2, z, C.dark, i % 3 ? M.steel : M.heat, 0.1);
  }
  for (let i = 0; i < 12; i++)
    for (const s of [-1, 1]) k.box(0.5, 4.4, 1, s * 12.1, 30, -66 + i * 12, BONE, M.paint, 0.1);
  // cross bridges below, where the winches stand
  for (const z of [WINCH[0][2], WINCH[2][2]]) {
    for (const o of [-3.4, 3.4]) k.box(53, 3, 1.8, 0, -2.4, z + o, NAVY, M.paint, 0.4);
    for (const s of [-1, 1]) {
      const x = s * 17;
      k.box(8.4, 4.6, 8.6, x, -4.6, z, BONE, M.paint, 0.9);
      for (const o of [-1, 1]) {
        k.box(1, 5, 6, x + o * 4.7, -5, z, CLAY, M.paint, 0.4);
        k.bar(V3(x + o * 3, -2, z), V3(s * 25 + o, 7, z + o * 9), 0.7, 0.7, C.steel, M.steel, 6);
      }
      k.cyl(1.5, 2, 2.2, x, -7.6, z, C.dark, M.grease, 'y', 18);
      k.cyl(0.5, 0.5, 0.6, x + 3.4, -7.2, z - 3.4, C.dark, M.beacon, 'y', 8);
      k.box(1.1, 0.5, 1.1, x - 3.2, -7.2, z + 3.2, BONE, M.lamp, 0.1);
      // pipes from the engine rooms down to the winch
      for (const o of [-0.8, 0.8]) {
        k.bar(V3(s * 11, 28, z + o * 6), V3(s * 25 - s * 2.4, 9, z + o * 6), 0.4, 0.4, C.dark, M.grease, 6);
        k.bar(
          V3(s * 25 - s * 2.4, 9, z + o * 6),
          V3(x + s * 2, -2.5, z + o * 3),
          0.4,
          0.4,
          C.dark,
          M.grease,
          6,
        );
      }
    }
    k.box(27, 0.25, 2, 0, -0.7, z, C.steel, M.steel, 0.05); // gangway between the winches
  }
  // the control cabin: small, low and far forward, with windows in its floor
  k.box(8.4, 3.4, 7.6, 0, -4.6, -63, BONE, M.paint, 1);
  k.box(7.4, 1.5, 0.4, 0, -4.2, -66.9, C.dark, M.glass, 0.15, [-0.22, 0, 0]);
  k.box(5.4, 0.3, 3.2, 0, -6.35, -64, C.dark, M.glass, 0.05);
  for (const s of [-1, 1]) {
    k.box(0.3, 1.3, 4.4, s * 4.2, -4.1, -63.6, C.dark, M.glass, 0.1);
    k.bar(V3(s * 3, -3, -61), V3(s * 24, -1.5, -58), 0.8, 0.8, NAVY, M.paint, 8);
    k.bar(V3(s * 2, -3, -65), V3(s * 24, -1.5, -70), 0.6, 0.6, NAVY, M.paint, 8);
    k.cyl(0.7, 0.7, 1.4, s * 3.4, -6.8, -60.4, C.dark, M.glass, 'y', 10); // cameras
    // four guards for the drums at the front and the back, with navigation lights
    for (const z of [-74, 74]) {
      k.bar(V3(s * 45.5, 5, z), V3(s * 58, 6, z * 1.16), 1.1, 0.7, BONE, M.paint, 8);
      k.cyl(0.6, 0.6, 0.9, s * 58, 6.6, z * 1.16, C.dark, M.beacon, 'y', 8);
    }
  }
  k.box(20, 2.2, 5, 0, 29, -78, BONE, M.paint, 0.8);
  k.box(14, 1.2, 16, 0, 31.5, 79, CLAY, M.paint, 0.4, [-0.2, 0, 0]);
  // drum shafts and half covers. The lower half is open, so the air goes down
  for (const s of [-1, 1])
    for (const z of DRUM.z) {
      for (const e of [-1, 1]) {
        const Z = z + e * (DRUM.len / 2 + 1.1);
        k.box(2, 2.6, 1.8, s * 47, DRUM.y, Z, CLAY, M.paint, 0.4);
        k.bar(V3(s * 46, DRUM.y + 1, Z), V3(s * DRUM.x, DRUM.y, Z), 1.1, 1.1, C.steel, M.steel, 8);
        k.bar(V3(s * 46, 9, Z), V3(s * DRUM.x, DRUM.y + 0.6, Z), 0.6, 0.6, BONE, M.paint, 6);
      }
      const g = new THREE.CylinderGeometry(
        DRUM.r + 1.3,
        DRUM.r + 1.3,
        DRUM.len * 0.94,
        20,
        1,
        true,
        0,
        PI * 0.62,
      );
      g.rotateX(PI / 2);
      g.rotateZ(s > 0 ? PI * 0.38 : 0);
      g.translate(s * DRUM.x, DRUM.y, z);
      k.add(g, z == -19 || z == 57 ? CLAY : BONE, M.paint);
    }
  return k.build();
}
/* Doors, rails and ladders at the size of people: only near */
export function droverDetail() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    k.rail([
      [s * 25 - 1.6, 9.1, -74],
      [s * 25 - 1.6, 9.1, 74],
    ]);
    k.rail([
      [s * 45.5 - s * 1.2, 6.5, -77],
      [s * 45.5 - s * 1.2, 6.5, 77],
    ]);
    k.rail([
      [s * 11.4, 33.6, -74],
      [s * 11.4, 33.6, 74],
    ]);
    for (const z of [-60, 0, 60]) {
      k.ladder(s * 25 - s * 2, 9, 27, z + 2.4);
      k.box(0.14, 2.1, 1, s * 12.15, 31.2, z + 6, CLAY, M.paint, 0.05); // doors
      k.box(0.3, 0.2, 0.5, s * 12.2, 32.6, z + 6, BONE, M.lamp, 0.03);
    }
    k.box(0.12, 2.1, 1, s * 4.26, -4.5, -60.3, CLAY, M.paint, 0.05);
    for (let i = 0; i < 4; i++) k.box(0.1, 3, 0.7, s * 12.2, 30, -40 + i * 1.6, BONE, M.paint, 0.02); // faded tally marks
  }
  for (const z of [WINCH[0][2], WINCH[2][2]])
    for (const o of [-1, 1])
      k.rail([
        [-12.6, -0.55, z + o],
        [12.6, -0.55, z + o],
      ]);
  k.rail([
    [-4, -2.8, -66.4],
    [4, -2.8, -66.4],
    [4, -2.8, -59.6],
    [-4, -2.8, -59.6],
    [-4, -2.8, -66.4],
  ]);
  return k.build();
}
/* A paddle drum: two wheels, a shaft and six paddles. Its axis is z */
export function paddleGeo() {
  const k = new Kit(),
    r = DRUM.r,
    h = DRUM.len / 2;
  k.cyl(0.9, 0.9, DRUM.len + 1.6, 0, 0, 0, C.steel, M.steel, 'z', 12);
  for (const z of [-h, 0, h]) {
    const g = new THREE.TorusGeometry(r - 1.6, 0.42, 6, 30);
    g.translate(0, 0, z);
    k.add(g, C.steel, M.steel);
    k.cyl(2.1, 2.1, 1, 0, 0, z, C.dark, M.grease, 'z', 14);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      k.bar(V3(0, 0, z), V3(cos(a) * (r - 1.2), sin(a) * (r - 1.2), z), 0.42, 0.3, C.steel, M.steel, 5);
    }
  }
  return k.build();
}
/* One paddle: it turns about its own long axis while the drum turns */
export function bladeGeo() {
  const s = new THREE.Shape();
  s.moveTo(-2.7, 0);
  s.quadraticCurveTo(-2.2, 0.5, -0.6, 0.46);
  s.quadraticCurveTo(1.6, 0.3, 2.9, 0);
  s.quadraticCurveTo(1.4, -0.16, -0.6, -0.3);
  s.quadraticCurveTo(-2.3, -0.4, -2.7, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: DRUM.len - 1, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -(DRUM.len - 1) / 2);
  const k = new Kit();
  k.add(g, [0.3, 0.3, 0.29], M.steel);
  for (const z of [-DRUM.len / 2 + 2, DRUM.len / 2 - 2])
    k.box(5.2, 0.96, 1.6, 0, 0.02, z, CLAY, M.paint, 0.1);
  return k.build();
}
export function winchGeo() {
  const k = new Kit();
  k.cyl(1.5, 1.5, 5.6, 0, 0, 0, C.dark, M.grease, 'x', 18);
  for (const s of [-1, 1]) k.cyl(2.3, 2.3, 0.4, s * 2.9, 0, 0, C.band, M.paint, 'x', 18);
  for (let i = 0; i < 6; i++) k.box(0.3, 0.5, 3.6, 3.2, 0, 0, C.steel, M.steel, 0.05, [(i * PI) / 6, 0, 0]);
  return k.build();
}
/* A clamp: a heavy bell with a swivel, guide arms and lamps. The two jaws are separate parts */
export function clampGeo() {
  const k = new Kit();
  k.cyl(0.8, 1.1, 1.6, 0, 6.6, 0, C.steel, M.grease, 'y', 14); // swivel
  k.cyl(1.7, 2.3, 1.8, 0, 5, 0, CLAY, M.paint, 'y', 8);
  k.cyl(2.4, 2.4, 1.2, 0, 3.6, 0, C.dark, M.paint, 'y', 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4,
      p = V3(cos(a) * 2.3, 3.6, sin(a) * 2.3);
    k.bar(p, V3(cos(a) * 3.1, -0.4, sin(a) * 3.1), 0.28, 0.2, C.band, M.paint, 6); // guide horns
    k.bar(p.clone().setY(5), V3(cos(a) * 1.4, 1.8, sin(a) * 1.4), 0.24, 0.24, C.steel, M.steel, 6);
  }
  for (const s of [-1, 1]) {
    k.box(0.5, 0.5, 0.5, s * 2.5, 4.2, 0, C.dark, M.beacon, 0.05);
    k.box(0.5, 0.4, 0.5, 0, 4.2, s * 2.5, BONE, M.lamp, 0.05);
  }
  return k.build();
}
export function jawGeo() {
  const k = new Kit();
  // the hinge is at the origin
  k.side(
    [
      [-0.9, 0.3],
      [0.9, 0.3],
      [1.1, -1.6],
      [0.7, -3.5],
      [-0.7, -3.5],
      [-1.1, -1.6],
    ],
    0,
    0.8,
    C.steel,
    M.steel,
  );
  k.box(1.5, 0.7, 1.5, 0.7, -3.3, 0, C.steel, M.grease, 0.15);
  k.cyl(0.4, 0.4, 2.4, 0, 0, 0, C.dark, M.grease, 'z', 10);
  return k.build();
}
/* Socket collars and braces that join the hull of the dredge */
export function socketGeo() {
  const k = new Kit();
  for (const [x, z] of LUGS) {
    for (const s of [-1, 1]) {
      k.box(0.7, 2.2, 6.4, x + s * 3.2, LUGY - 3.2, z, C.hull2, M.paint, 0.2);
      k.box(6.4, 2.2, 0.7, x, LUGY - 3.2, z + s * 3.2, C.hull2, M.paint, 0.2);
      k.bar(V3(x + s * 2.6, LUGY - 3.6, z), V3(x + s * 6.4, 19.6, z), 0.5, 0.6, C.steel, M.steel, 7);
      k.bar(V3(x, LUGY - 3.6, z + s * 2.6), V3(x, 19.6, z + s * 7), 0.5, 0.6, C.steel, M.steel, 7);
      k.box(0.5, 0.12, 4.6, x + s * 3.2, LUGY - 2.05, z, BONE, M.paint, 0.02); // alignment marks
      k.box(4.6, 0.12, 0.5, x, LUGY - 2.05, z + s * 3.2, BONE, M.paint, 0.02);
    }
    k.box(0.6, 0.6, 0.6, x + 3.6, LUGY - 1.7, z + 3.6, C.dark, M.beacon, 0.05);
    k.box(0.6, 0.6, 0.6, x - 3.6, LUGY - 1.7, z - 3.6, BONE, M.lamp, 0.05);
  }
  return k.build();
}
/* Half a socket cover, hinged at the origin */
export function coverGeo() {
  const k = new Kit();
  k.box(3.1, 0.35, 6.2, 1.55, 0.2, 0, C.hull, M.paint, 0.1);
  for (const z of [-2, 0, 2]) k.box(2.6, 0.3, 0.4, 1.55, 0.5, z, C.band, M.paint, 0.05);
  k.cyl(0.22, 0.22, 6.2, 0, 0.1, 0, C.steel, M.grease, 'z', 8);
  return k.build();
}
/* A lark: a thin body with a round glass eye below, and a fan tail */
export function larkGeo() {
  const k = new Kit();
  for (const [z, r, l] of [
    [-2.6, 0.62, 1.7],
    [-0.9, 0.7, 1.7],
  ])
    k.cyl(r, z < -2 ? 0.7 : 0.72, l, 0, 0, z, BONE, M.paint, 'z', 12);
  k.cyl(0.22, 0.66, 5.4, 0, 0.05, 2.6, NAVY, M.paint, 'z', 10);
  const n = new THREE.SphereGeometry(0.62, 12, 8);
  n.scale(1, 1, 1.5);
  n.translate(0, 0, -3.4);
  k.add(n, CLAY, M.paint);
  const e = new THREE.SphereGeometry(0.42, 12, 8);
  e.translate(0, -0.66, -2.2);
  k.add(e, C.dark, M.glass);
  for (const a of [-0.55, 0, 0.55])
    k.box(0.9, 0.06, 2.6, sin(a) * 1.5, 0.1, 5.4 + cos(a) * 0.9, BONE, M.paint, 0.01, [0, a, 0]);
  k.cyl(0.08, 0.08, 0.3, 0, -0.5, 1.6, C.dark, M.beacon, 'y', 6);
  return k.build();
}
/* Wing for the right side: the root is at the origin */
export function wingGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.7);
  s.lineTo(4, -1.15);
  s.lineTo(9.2, -0.3);
  s.lineTo(9, 0.1);
  s.lineTo(4, 0.5);
  s.lineTo(0, 0.95);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false });
  g.rotateX(PI / 2);
  const k = new Kit();
  k.add(g, BONE, M.paint);
  k.bar(V3(0, 0, -0.55), V3(9, 0, -0.25), 0.13, 0.05, C.steel, M.steel, 5);
  k.box(1.8, 0.14, 0.8, 7.4, -0.05, -0.2, CLAY, M.paint, 0.02);
  return k.build();
}
/* The sled: a closed cabin between two wide tracks */
export function sledGeo() {
  const k = new Kit();
  k.side(
    [
      [-4.4, 1],
      [-3.4, 2.7],
      [-2.4, 3.1],
      [3.6, 3.1],
      [4.2, 2.6],
      [4.2, 0.8],
    ],
    0,
    2.9,
    CLAY,
    M.paint,
  );
  k.box(2.5, 0.8, 0.2, 0, 2.2, -3.75, C.dark, M.glass, 0.05, [-0.52, 0, 0]);
  for (const s of [-1, 1]) {
    k.side(
      [
        [-4.6, 0.9],
        [-3.6, 0.05],
        [3.6, 0.05],
        [4.5, 0.9],
        [3.8, 1.5],
        [-3.8, 1.5],
      ],
      s * 1.95,
      0.95,
      C.dark,
      M.rust,
    );
    for (let i = 0; i < 5; i++)
      k.cyl(0.48, 0.48, 0.2, s * 2.46, 0.62, -3 + i * 1.5, C.steel, M.steel, 'x', 12);
    for (let i = 0; i < 3; i++) k.box(0.1, 0.5, 1.1, s * 1.47, 2.4, -1.2 + i * 1.7, C.dark, M.glass, 0.05);
    k.box(0.35, 0.3, 0.2, s * 1, 1.4, -4.4, BONE, M.lamp, 0.03);
  }
  k.box(1.3, 1.9, 0.1, 0, 1.9, 4.24, BONE, M.paint, 0.05);
  k.box(1.5, 0.12, 0.9, 0, 0.7, 4.7, C.steel, M.steel, 0.02);
  k.cyl(0.25, 0.25, 0.4, 0.8, 3.3, 2, C.dark, M.beacon, 'y', 8);
  k.bar(V3(-0.9, 3.1, 3), V3(-1, 5.4, 3.3), 0.03, 0.03, C.dark, M.paint, 3);
  return k.build();
}
/* A worker, 1.8 m: body with a round hood and a pack; one leg and one arm that are used twice */
export function manGeo() {
  const k = new Kit();
  k.cyl(0.24, 0.2, 0.62, 0, 1.16, 0, BONE, M.paint, 'y', 9);
  k.cyl(0.21, 0.23, 0.2, 0, 0.8, 0, NAVY, M.paint, 'y', 9);
  const h = new THREE.SphereGeometry(0.17, 10, 8);
  h.translate(0, 1.66, 0);
  k.add(h, CLAY, M.paint);
  k.box(0.22, 0.12, 0.06, 0, 1.67, -0.15, C.dark, M.glass, 0.02);
  k.box(0.32, 0.42, 0.16, 0, 1.22, 0.26, NAVY, M.paint, 0.04);
  return k.build();
}
export function limbGeo() {
  const k = new Kit();
  k.cyl(0.085, 0.07, 0.42, 0, -0.2, 0, NAVY, M.paint, 'y', 7);
  k.cyl(0.07, 0.08, 0.4, 0, -0.6, 0, BONE, M.paint, 'y', 7);
  k.box(0.13, 0.1, 0.27, 0, -0.8, -0.05, C.dark, M.rust, 0.03);
  return k.build();
}
/* The boarding step of the Sirocco: hinge at the origin, it folds out to the left */
export function stepGeo() {
  const k = new Kit();
  k.box(2.6, 0.12, 1.2, -1.3, 0, 0, C.dark, M.paint, 0.03);
  for (let i = 0; i < 5; i++) k.box(0.12, 0.1, 1.1, -0.4 - i * 0.48, 0.1, 0, C.steel, M.steel, 0.02);
  for (const s of [-1, 1]) k.box(2.4, 0.06, 0.06, -1.3, 0.12, s * 0.56, BONE, M.lamp, 0.01);
  return k.build();
}
